/**
 * 「もう一度読み込む」を押してから、この時間のうちにまたエラーの画面が出たら、続けて読み込めなかったとみなす
 */
const CONSECUTIVE_FAILURE_WINDOW_MS = 30_000

/**
 * 「もう一度読み込む」を押したときの記録。failureCount は押したときに画面に出ていた、続けて読み込めなかった回数（最初の読み込みを含む）
 */
export type LoadRetry = {
  failureCount: number
  path: string
  retriedAt: number
}

/**
 * 取り直しに失敗するとエラーの画面は作り直されて state が残らないので、モジュールの変数に置く（ページを開き直すと消える）
 */
let lastLoadRetry: LoadRetry | null = null

/**
 * 「もう一度読み込む」を押したことを覚える
 */
export const rememberLoadRetry = (loadRetry: LoadRetry): void => {
  lastLoadRetry = loadRetry
}

/**
 * 最後に覚えた「もう一度読み込む」の記録を返す。まだ押していなければ null
 */
export const readLastLoadRetry = (): LoadRetry | null => lastLoadRetry

/**
 * エラーの画面が出たときの、続けて読み込めなかった回数（最初の読み込みを含む）を返す。同じ path で CONSECUTIVE_FAILURE_WINDOW_MS 以内に「もう一度読み込む」を
 * 押していれば押したときの回数に 1 を足し、そうでなければ 1。同じ記録・時刻なら何度呼んでも同じ数を返す
 */
export const countConsecutiveLoadFailures = (lastRetry: LoadRetry | null, path: string, now: number): number =>
  lastRetry !== null && lastRetry.path === path && now - lastRetry.retriedAt <= CONSECUTIVE_FAILURE_WINDOW_MS
    ? lastRetry.failureCount + 1
    : 1

export const forTesting = {
  /**
   * 覚えた「もう一度読み込む」の記録を消し、まだ押していない状態に戻す
   */
  clearLastLoadRetry: (): void => {
    lastLoadRetry = null
  },
}
