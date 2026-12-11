/**
 * メニューで押したキーから、次にフォーカスを移す項目の番号を返す。Home は最初、End は最後、下（ArrowDown・Tab）と上（ArrowUp・Shift+Tab）は 1 つずつ移り、端では反対の端へ回る。
 * current が -1（メニューの外にフォーカスがある）なら、下へは最初・上へは最後に移る。項目が無いときと移さないキーは null を返す
 */
export const moveMenuFocusIndex = (current: number, length: number, key: string, isShiftKey: boolean): number | null => {
  if (length === 0) return null
  if (key === "Home") return 0
  if (key === "End") return length - 1
  /**
   * 開いている間はメニューの外へ出さないので、Tab / Shift+Tab も上下と同じに扱う
   */
  const isForward = key === "ArrowDown" || (key === "Tab" && !isShiftKey)
  const isBackward = key === "ArrowUp" || (key === "Tab" && isShiftKey)
  if (isForward) return current < 0 ? 0 : (current + 1) % length
  if (isBackward) return current < 0 ? length - 1 : (current - 1 + length) % length
  return null
}
