/**
 * フォーカスした要素の下端と、それを隠す線（張り付いた区画の上端・下のタブの上端）の間に空ける幅。
 * 主要ボタンと下のタブの間に最低限空ける 8px にそろえる
 */
const FOCUS_CLEARANCE = 8

/**
 * ずれが 1px 以下なら、小数の丸めのずれとみなして張り付いていない扱いにする
 */
export const isStuckToBottom = ({
  barBottom,
  isSticky,
  naturalBottom,
}: {
  barBottom: number
  isSticky: boolean
  naturalBottom: number
}): boolean => isSticky && naturalBottom - barBottom > 1

/**
 * フォーカスした要素を隠す線。区画が下のタブの上に重なっていれば、張り付いた位置での区画の上端（下のタブの上端 − 区画の高さ）、
 * そうでなければ下のタブの上端。区画の今の上端を使わないのは、低い画面では区画が親の要素の上端に押されて張り付く位置より下にあり、
 * 送ると区画も一緒に上がって、送った分が足りなくなるため
 */
export const resolveCoverTop = ({
  barBottom,
  barHeight,
  barTop,
  tabTop,
}: {
  barBottom: number
  barHeight: number
  barTop: number
  tabTop: number
}): number => (barTop < tabTop && barBottom >= tabTop - 1 ? tabTop - barHeight : tabTop)

/**
 * 小数は切り上げ、1px 足りずに線に触れないようにする
 */
export const calculateFocusScroll = ({ coverTop, targetBottom }: { coverTop: number, targetBottom: number }): number =>
  Math.max(0, Math.ceil(targetBottom + FOCUS_CLEARANCE - coverTop))

export const forTesting = { FOCUS_CLEARANCE }
