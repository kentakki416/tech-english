/**
 * フォーカスした要素の下端と、それを隠す線（張り付いた区画の上端・下のタブの上端）の間に空ける幅。
 * 主要ボタンと下のタブの間に最低限空ける 8px にそろえる
 */
const FOCUS_CLEARANCE = 8

/**
 * 下に張り付く区画が、今張り付いているかを返す。sticky で、本来の下端（naturalBottom）が今の下端（barBottom）より 1px を超えて下にあれば true。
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
 * フォーカスした要素を隠す線の上端の位置を返す。区画が下のタブの上に重なっていれば、張り付いた位置での区画の上端（下のタブの上端 − 区画の高さ）、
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
 * フォーカスした要素の下端（targetBottom）を、隠す線（coverTop）より FOCUS_CLEARANCE だけ上に出すために送る量（px）を返す。送らなくてよければ 0。
 * 小数は切り上げ、1px 足りずに線に触れないようにする
 */
export const calculateFocusScroll = ({ coverTop, targetBottom }: { coverTop: number, targetBottom: number }): number =>
  Math.max(0, Math.ceil(targetBottom + FOCUS_CLEARANCE - coverTop))

/**
 * 下に出てきた区画の下端（revealBottom）を、下を隠す線（coverTop）の上まで入れるために送る量（px）を返す。送らなくてよければ 0。
 * ただし、残したい要素の上端（keepTop）が上を隠す線（topEdge）の裏に入るほどは送らない。小数は、区画を入れる量は切り上げ、残す側の量は切り捨てる
 */
export const calculateRevealScroll = ({
  coverTop,
  keepTop,
  revealBottom,
  topEdge,
}: {
  coverTop: number
  keepTop: number
  revealBottom: number
  topEdge: number
}): number => Math.max(0, Math.min(Math.ceil(revealBottom - coverTop), Math.floor(keepTop - topEdge)))

export const forTesting = { FOCUS_CLEARANCE }
