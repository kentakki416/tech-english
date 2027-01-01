/**
 * 横に動く枠の中身の、左右の端にある字の無い空きの幅
 */
export type HorizontalBlankEdges = { left: number, right: number }

/**
 * 空きの無い（中身の端まで字があるものとして扱う）ときの左右の空き
 */
export const NO_HORIZONTAL_BLANK_EDGES: HorizontalBlankEdges = { left: 0, right: 0 }

/**
 * 中身の左端からいちばん左の字の箱まで、いちばん右の字の箱から中身の右端までの幅を、左右の空きとして返す。
 * 字が無いとき・字の箱が中身の外に出ている側は、空きを 0 にする
 */
export const resolveHorizontalBlankEdges = ({ contentRect, textBoxRects }: {
  contentRect: Pick<DOMRect, "left" | "right">
  textBoxRects: Pick<DOMRect, "left" | "right">[]
}): HorizontalBlankEdges => {
  if (textBoxRects.length === 0) return NO_HORIZONTAL_BLANK_EDGES
  const textLeft = Math.min(...textBoxRects.map(rect => rect.left))
  const textRight = Math.max(...textBoxRects.map(rect => rect.right))
  return { left: Math.max(0, textLeft - contentRect.left), right: Math.max(0, contentRect.right - textRight) }
}
