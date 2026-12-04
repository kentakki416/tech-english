import { SVG_FRAME_PX } from "../frame"
import type { LumiPoseValues } from "../poses"
import { LUMI_SYMBOLS } from "../symbols"

export const drawSymbols = (g: CanvasRenderingContext2D, pose: LumiPoseValues, sizePx: number) => {
  g.save()
  g.scale(sizePx / SVG_FRAME_PX, sizePx / SVG_FRAME_PX)
  g.lineCap = "round"
  g.lineJoin = "round"
  for (const prop of pose.props) {
    for (const symbol of LUMI_SYMBOLS[prop] ?? []) {
      const path = new Path2D(symbol.d)
      g.globalAlpha = symbol.opacity ?? 1
      if (symbol.fill) {
        g.fillStyle = symbol.fill
        g.fill(path)
      }
      if (symbol.stroke) {
        g.strokeStyle = symbol.stroke
        g.lineWidth = symbol.width ?? 1
        g.stroke(path)
      }
    }
  }
  g.restore()
}
