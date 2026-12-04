import { createExportCamera } from "../camera"
import { buildLanternFrames, LANTERN_CLOSED, LANTERN_OPEN_DURATION_MS, resolveLanternState } from "../lantern/lantern-frames"
import { createLantern } from "../lantern/lantern-model"
import { LANTERN_SHEET_FRAME, LANTERN_TABLE_FILE, type LanternTable } from "../lantern/lantern-targets"

import { createStage } from "./stage"

const VIEW_PX = 240

export const startLanternPreview = async () => {
  const canvas = document.querySelector<HTMLCanvasElement>("#lantern")
  const sprite = document.querySelector<HTMLDivElement>("#lantern-sprite")
  const openButton = document.querySelector<HTMLButtonElement>("#open")
  if (!canvas || !sprite || !openButton) throw new Error("蛍籠の preview の要素が足りない")
  const { renderer, scene } = createStage(canvas)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(VIEW_PX, VIEW_PX)
  const lantern = createLantern()
  scene.add(lantern.root)
  const camera = createExportCamera(LANTERN_SHEET_FRAME)
  const table = await fetch(`/characters/firefly-cage/${LANTERN_TABLE_FILE}`).then(async (res) => res.json() as Promise<LanternTable>)
  sprite.style.backgroundImage = `url(/characters/firefly-cage/${table.sheet})`
  sprite.style.backgroundSize = `${table.frameCount * 100}% 100%`
  const frames = buildLanternFrames()
  let openedAt: number | null = null
  openButton.addEventListener("click", () => {
    openedAt = performance.now()
  })
  const draw = (now: number) => {
    const elapsed = openedAt === null ? null : now - openedAt
    lantern.apply(elapsed === null ? LANTERN_CLOSED : resolveLanternState(elapsed))
    const frame = elapsed === null ? frames[0] : ([...frames].reverse().find((f) => f.startMs <= elapsed) ?? frames[0])
    const index = elapsed !== null && elapsed >= LANTERN_OPEN_DURATION_MS ? frames.length - 1 : frame.index
    sprite.style.backgroundPosition = `${(index / (table.frameCount - 1)) * 100}% 0`
    renderer.render(scene, camera)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}
