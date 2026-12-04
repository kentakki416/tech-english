import { readAttemptProgress } from "@/features/attempt/attempt-progress"
import { useIsClient } from "@/libs/use-is-client"

export type ResumeProgress = {
  answeredCount: number
  expiryRemainingMs: number
  isClient: boolean
  remainingSeconds: number
}

/**
 * 再開の知らせ（カードの中）と区画の 1 行で、同じ数え方の数字を出す。
 * 残り時間と回答数は端末に保存した途中経過から出す（別の端末で始めた挑戦は保存が無いので経過 0・回答 0）。
 * localStorage はサーバーで読めないので、`isClient` が true になる hydration の後に出す（サーバーの HTML とのずれを防ぐ）。
 * 期限までの時間は、端末の時計のずれを補正した現在時刻 `Date.now() + (server_now − 描画時の Date.now())` が描画時点では
 * server_now そのものになるので、`expires_at − server_now` で出す（端末の時計に依存しない）
 */
export const useResumeProgress = ({
  attemptId,
  expiresAt,
  serverNow,
  timeLimitSeconds,
}: {
  attemptId: number
  expiresAt: string
  serverNow: string
  timeLimitSeconds: number
}): ResumeProgress => {
  const isClient = useIsClient()
  const progress = isClient ? readAttemptProgress(attemptId) : null
  return {
    answeredCount: progress ? Object.keys(progress.answers).length : 0,
    expiryRemainingMs: Date.parse(expiresAt) - Date.parse(serverNow),
    isClient,
    remainingSeconds: timeLimitSeconds - (progress?.elapsedSeconds ?? 0),
  }
}
