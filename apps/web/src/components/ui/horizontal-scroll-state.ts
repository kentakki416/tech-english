/**
 * 横に動かせる区画の、今の位置での状態を返す。canScroll は中身が区画より広いか、hasMoreOnLeft・hasMoreOnRight は左・右に隠れた中身が残っているか。
 * 端までの残りが 1px 以下なら、その側には残っていないとみなす
 */
export const resolveHorizontalScrollState = ({ clientWidth, scrollLeft, scrollWidth }: Pick<HTMLElement, "clientWidth" | "scrollLeft" | "scrollWidth">): {
  canScroll: boolean
  hasMoreOnLeft: boolean
  hasMoreOnRight: boolean
} => ({
  canScroll: scrollWidth - clientWidth > 1,
  hasMoreOnLeft: scrollLeft > 1,
  /**
   * scrollLeft は小数になり、右端まで動かしても scrollWidth - clientWidth と 1px 未満ずれることがある
   */
  hasMoreOnRight: scrollWidth - clientWidth - scrollLeft > 1,
})
