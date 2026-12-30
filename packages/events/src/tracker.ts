import type { TrackEventInput } from "./event"

/**
 * ユーザーの行動イベントを送る。送出の失敗は実装が catch してログに出す
 */
export interface EventTracker {
  /**
   * 送出中のイベントがすべて終わるまで待つ。送出に失敗しても reject しない
   */
  flush(): Promise<void>
  /**
   * イベントを 1 件送出する。送出の成否は返さない
   */
  track(input: TrackEventInput): void
  /**
   * イベントをまとめて送出する。送出の成否は返さず、空の配列なら何も送らない
   */
  trackAll(inputs: TrackEventInput[]): void
}
