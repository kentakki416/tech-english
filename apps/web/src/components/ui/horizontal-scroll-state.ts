import { type HorizontalBlankEdges, NO_HORIZONTAL_BLANK_EDGES } from "./horizontal-scroll-blank-edges"

/**
 * 横に動かせる区画の、今の位置での状態を返す。canScroll は中身が区画より広いか、hasMoreOnLeft・hasMoreOnRight は左・右に隠れた中身が残っているか。
 * blankEdges（中身の左右の端の字の無い空き）を渡すと、隠れているのがその空きの中だけの側は、残っていないとみなし、
 * canScroll は、左端に置いたときに右に字が隠れるかにする。端までの残りが 1px 以下なら、その側には残っていないとみなす
 */
export const resolveHorizontalScrollState = (
  { clientWidth, scrollLeft, scrollWidth }: Pick<HTMLElement, "clientWidth" | "scrollLeft" | "scrollWidth">,
  blankEdges: HorizontalBlankEdges = NO_HORIZONTAL_BLANK_EDGES,
): {
  canScroll: boolean
  hasMoreOnLeft: boolean
  hasMoreOnRight: boolean
} => ({
  canScroll: scrollWidth - clientWidth - blankEdges.right > 1,
  hasMoreOnLeft: scrollLeft - blankEdges.left > 1,
  // scrollLeft は小数になり、右端まで動かしても scrollWidth - clientWidth と 1px 未満ずれることがある
  hasMoreOnRight: scrollWidth - clientWidth - scrollLeft - blankEdges.right > 1,
})
