/**
 * 横に動く枠の中でフォーカスを受けた要素を、輪（outline）まで含めて、枠の両端から edgeInset の内側に全部入れるのに要る、枠を横に送る量を返す（左へ送るときは負）。
 * 量は送る向きに整数へ切り上げる。全部入っていれば 0。要素が内側の幅より広いときは、左端をそろえる
 */
export const resolveFocusRevealScrollDelta = ({ edgeInset, frameRect, targetRect, targetStyle }: {
  edgeInset: number
  frameRect: Pick<DOMRect, "left" | "right">
  targetRect: Pick<DOMRect, "left" | "right">
  targetStyle: Pick<CSSStyleDeclaration, "outlineOffset" | "outlineStyle" | "outlineWidth">
}): number => {
  // 輪の太さと要素からの離れの合計。輪が無いとき・値を読めないとき（jsdom など）は 0
  const ringOutset = targetStyle.outlineStyle === "none"
    ? 0
    : Math.max(0, (Number.parseFloat(targetStyle.outlineWidth) || 0) + (Number.parseFloat(targetStyle.outlineOffset) || 0))
  const ringLeft = targetRect.left - ringOutset
  const ringRight = targetRect.right + ringOutset
  const visibleLeft = frameRect.left + edgeInset
  const visibleRight = frameRect.right - edgeInset
  // 枠の位置（scrollLeft）は画素の単位に丸められ、小数の量を送ると輪が端の幅に 1px 未満掛かったまま残ることがあるので、送る向きに整数へ切り上げる
  if (ringLeft < visibleLeft) return Math.floor(ringLeft - visibleLeft)
  if (ringRight > visibleRight) return Math.ceil(Math.min(ringRight - visibleRight, ringLeft - visibleLeft))
  return 0
}
