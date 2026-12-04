import { createExportCamera } from "../camera"
import { STILL_FRAME } from "../frame"
import { buildJumpFrames, JUMP_DURATION_MS, resolveJumpFrameState } from "../jump-frames"
import type { JumpTable } from "../jump-table"
import { createLumi } from "../model/lumi"
import { LUMI_POSES, type LumiPoseName, type LumiPoseValues } from "../poses"
import { JUMP_TABLE_FILE } from "../targets"

import { startLanternPreview } from "./lantern-preview"
import { createStage } from "./stage"

const VIEW_PX = 360
const SPIN_PERIOD_MS = 6000

const startPreview = async () => {
  const canvas = document.querySelector<HTMLCanvasElement>("#model")
  const select = document.querySelector<HTMLSelectElement>("#pose")
  const spinToggle = document.querySelector<HTMLInputElement>("#spin")
  const jumpButton = document.querySelector<HTMLButtonElement>("#jump")
  const sprite = document.querySelector<HTMLDivElement>("#sprite")
  if (!canvas || !select || !spinToggle || !jumpButton || !sprite) throw new Error("preview の要素が足りない")
  const { renderer, scene } = createStage(canvas)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(VIEW_PX, VIEW_PX)
  const lumi = createLumi()
  scene.add(lumi.root)
  const camera = createExportCamera(STILL_FRAME)
  for (const name of Object.keys(LUMI_POSES)) select.add(new Option(name, name, false, name === "idle"))
  const table = await fetch(`/characters/lumi/${JUMP_TABLE_FILE}`).then(async (res) => res.json() as Promise<JumpTable>)
  sprite.style.backgroundImage = `url(/characters/lumi/motion/${table.sheet})`
  sprite.style.backgroundSize = `${table.frameCount * 100}% 100%`
  const frames = buildJumpFrames()
  let jumpStartedAt: number | null = null
  jumpButton.addEventListener("click", () => {
    jumpStartedAt = performance.now()
  })
  const resolveSpinningPose = (pose: LumiPoseValues, now: number): LumiPoseValues => (spinToggle.checked ? { ...pose, bodyYaw: ((now % SPIN_PERIOD_MS) / SPIN_PERIOD_MS) * Math.PI * 2 } : pose)
  const draw = (now: number) => {
    const elapsed = jumpStartedAt === null ? null : now - jumpStartedAt
    if (elapsed !== null && elapsed < JUMP_DURATION_MS) {
      const frame = [...frames].reverse().find((f) => f.startMs <= elapsed) ?? frames[0]
      const state = resolveJumpFrameState(frame)
      lumi.apply({ camera, pose: resolveSpinningPose(state.pose, now), squash: state.squash, wingFlap: state.wingFlap })
      sprite.style.backgroundPosition = `${(frame.index / (table.frameCount - 1)) * 100}% 0`
    } else {
      lumi.apply({ camera, pose: resolveSpinningPose(LUMI_POSES[select.value as LumiPoseName], now), squash: [1, 1], wingFlap: 0 })
      sprite.style.backgroundPosition = "0 0"
    }
    renderer.render(scene, camera)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}

startPreview().catch((error: unknown) => console.error(error))
startLanternPreview().catch((error: unknown) => console.error(error))
