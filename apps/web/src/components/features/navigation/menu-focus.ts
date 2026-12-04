/**
 * 移さないキーは null。端では反対の端へ回り、Tab / Shift+Tab も上下と同じに扱う（開いている間はメニューの外へ出さないため）。
 * current が -1（メニューの外にフォーカスがある）なら、下へは最初・上へは最後に移る
 */
export const moveMenuFocusIndex = (current: number, length: number, key: string, isShiftKey: boolean): number | null => {
  if (length === 0) return null
  if (key === "Home") return 0
  if (key === "End") return length - 1
  const isForward = key === "ArrowDown" || (key === "Tab" && !isShiftKey)
  const isBackward = key === "ArrowUp" || (key === "Tab" && isShiftKey)
  if (isForward) return current < 0 ? 0 : (current + 1) % length
  if (isBackward) return current < 0 ? length - 1 : (current - 1 + length) % length
  return null
}
