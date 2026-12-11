import { readAttemptProgress } from "@/features/attempt/attempt-progress"
import { useIsClient } from "@/libs/use-is-client"

export type ResumeProgress = {
  answeredCount: number
  expiryRemainingMs: number
  isClient: boolean
  remainingSeconds: number
}

/**
 * 挑戦の再開の知らせに出す、残り秒数・回答数・期限までのミリ秒を返す。残り時間と回答数は端末に保存した途中経過から出し、
 * 保存が無いとき（別の端末で始めた挑戦）と hydration の前（`isClient` が false）は経過 0・回答 0 とする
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
  /**
   * localStorage はサーバーで読めないので、サーバーの HTML とずれないよう hydration の前は途中経過を読まない
   */
  const progress = isClient ? readAttemptProgress(attemptId) : null
  return {
    answeredCount: progress ? Object.keys(progress.answers).length : 0,
    /**
     * 端末の時計のずれを補正した現在時刻 `Date.now() + (server_now − 描画時の Date.now())` は描画時点では server_now そのものになるので、
     * `expires_at − server_now` で出す（端末の時計に依存しない）
     */
    expiryRemainingMs: Date.parse(expiresAt) - Date.parse(serverNow),
    isClient,
    remainingSeconds: timeLimitSeconds - (progress?.elapsedSeconds ?? 0),
  }
}
