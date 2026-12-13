/**
 * 横に動かせる区画の、今の位置での状態を返す。canScroll は中身が区画より広いか、hasMoreOnRight は右に隠れた中身が残っているか。
 * 右端までの残りが 1px 以下なら、右に残っていないとみなす
 */
export const resolveHorizontalScrollState = ({ clientWidth, scrollLeft, scrollWidth }: Pick<HTMLElement, "clientWidth" | "scrollLeft" | "scrollWidth">): {
  canScroll: boolean
  hasMoreOnRight: boolean
} => ({
  canScroll: scrollWidth - clientWidth > 1,
  /**
   * scrollLeft は小数になり、右端まで動かしても scrollWidth - clientWidth と 1px 未満ずれることがある
   */
  hasMoreOnRight: scrollWidth - clientWidth - scrollLeft > 1,
})
