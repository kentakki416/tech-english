import type { GrammarRun } from "@repo/api-schema"

/**
 * 文法の表で、左の列を行の見出し（「形」「例」「意味」など）として読ませるかを返す。見出しの行が 2 列以上で、左上のセルが空のときに true
 */
export const hasRowHeaderColumn = (header: GrammarRun[][]): boolean =>
  header.length > 1 && header[0].every(run => run.text.trim() === "")

/**
 * 表を包む横に動かせる区画の、今の位置での状態を返す。canScroll は表が区画より広いか、hasMoreOnRight は右に隠れた列が残っているか。
 * 右端までの残りが 1px 以下なら、右に残っていないとみなす
 */
export const resolveTableScrollState = ({ clientWidth, scrollLeft, scrollWidth }: Pick<HTMLElement, "clientWidth" | "scrollLeft" | "scrollWidth">): {
  canScroll: boolean
  hasMoreOnRight: boolean
} => ({
  canScroll: scrollWidth - clientWidth > 1,
  /**
   * scrollLeft は小数になり、右端まで動かしても scrollWidth - clientWidth と 1px 未満ずれることがある
   */
  hasMoreOnRight: scrollWidth - clientWidth - scrollLeft > 1,
})
