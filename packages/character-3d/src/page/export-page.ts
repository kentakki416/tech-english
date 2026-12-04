import { createExportCamera } from "../camera"
import { SHEET_FRAME, STILL_FRAME } from "../frame"
import { buildJumpFrames, resolveJumpFrameState } from "../jump-frames"
import { createLumi } from "../model/lumi"
import { LUMI_POSES, type LumiPoseName } from "../poses"

import { drawSymbols } from "./draw-symbols"
import { createStage, readRendererName } from "./stage"

export type EncodedImage = {
  base64: string
  opaqueBottomPx: number
}

type LumiExporter = {
  exportJumpSheet: (framePx: number, quality: number) => Promise<EncodedImage>
  exportStill: (pose: LumiPoseName, sizePx: number, quality: number) => Promise<EncodedImage>
  readRendererName: () => string
}

declare global {
  interface Window {
    lumiExporter: LumiExporter
  }
}

const canvas = document.createElement("canvas")
const { renderer, scene } = createStage(canvas)
const lumi = createLumi()
scene.add(lumi.root)
const stillCamera = createExportCamera(STILL_FRAME)
const sheetCamera = createExportCamera(SHEET_FRAME)

const createCanvas2d = (width: number, height: number) => {
  const out = document.createElement("canvas")
  out.width = width
  out.height = height
  const g = out.getContext("2d", { willReadFrequently: true })
  if (!g) throw new Error("2d context is not available")
  return { g, out }
}

/**
 * アルファが半分を超える画素がある一番下の行の、下端の y（px）
 */
const measureOpaqueBottom = (g: CanvasRenderingContext2D, width: number, height: number) => {
  const data = g.getImageData(0, 0, width, height).data
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 128) return y + 1
    }
  }
  return 0
}

const encodeWebp = async (target: HTMLCanvasElement, quality: number) => {
  const blob = await new Promise<Blob | null>((resolve) => target.toBlob(resolve, "image/webp", quality))
  if (!blob) throw new Error("toBlob returned null")
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

const exportStill = async (poseName: LumiPoseName, sizePx: number, quality: number): Promise<EncodedImage> => {
  const pose = LUMI_POSES[poseName]
  renderer.setSize(sizePx, sizePx, false)
  lumi.apply({ camera: stillCamera, pose, squash: [1, 1], wingFlap: 0 })
  renderer.render(scene, stillCamera)
  const { g, out } = createCanvas2d(sizePx, sizePx)
  g.drawImage(canvas, 0, 0)
  drawSymbols(g, pose, sizePx)
  return { base64: await encodeWebp(out, quality), opaqueBottomPx: measureOpaqueBottom(g, sizePx, sizePx) }
}

const exportJumpSheet = async (framePx: number, quality: number): Promise<EncodedImage> => {
  const frames = buildJumpFrames()
  const { g, out } = createCanvas2d(framePx * frames.length, framePx)
  renderer.setSize(framePx, framePx, false)
  for (const frame of frames) {
    const state = resolveJumpFrameState(frame)
    lumi.apply({ camera: sheetCamera, pose: state.pose, squash: state.squash, wingFlap: state.wingFlap })
    renderer.render(scene, sheetCamera)
    g.drawImage(canvas, frame.index * framePx, 0)
  }
  return { base64: await encodeWebp(out, quality), opaqueBottomPx: measureOpaqueBottom(g, framePx, framePx) }
}

window.lumiExporter = {
  exportJumpSheet,
  exportStill,
  readRendererName: () => readRendererName(renderer),
}
