import type { LumiProp } from "./poses"

type SymbolPath = {
  d: string
  fill?: string
  opacity?: number
  stroke?: string
  width?: number
}

/**
 * 座標は SVG と同じ 240 四方。SVG を直したときに `d` をそのまま写せるよう、3D の形にせず SVG の線の形で持つ
 */
export const LUMI_SYMBOLS: Partial<Record<LumiProp, readonly SymbolPath[]>> = {
  "cheer-lines": [
    { d: "M34 124 l-9 -2", stroke: "#e3f887", width: 3 },
    { d: "M38 112 l-7 -7", stroke: "#e3f887", width: 3 },
    { d: "M48 104 l-2 -9", stroke: "#e3f887", width: 3 },
    { d: "M206 120 l9 -2", stroke: "#e3f887", width: 3 },
    { d: "M202 108 l7 -7", stroke: "#e3f887", width: 3 },
    { d: "M192 100 l2 -9", stroke: "#e3f887", width: 3 },
  ],
}
