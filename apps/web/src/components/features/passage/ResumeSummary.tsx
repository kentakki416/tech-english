"use client"

import { describeRemaining, summarizeExpiry } from "@/components/features/passage/resume-text"
import { readAttemptProgress } from "@/features/attempt/attempt-progress"
import { defineClassNames } from "@/libs/class-names"
import { useIsClient } from "@/libs/use-is-client"

const NUMBER_CLASS = defineClassNames("font-semibold text-fg")

/**
 * 640px 未満で、張り付いた区画の中のボタンの上に出す再開の 1 行。375×667 のファーストビューでは、カードの中の再開の知らせが区画の裏に入るため。
 * 期限はサーバーの値だけで決まるので最初から出し、残り時間と回答数は端末の途中経過から出すので hydration の後に出す（行の高さは最初から取る）
 */
export function ResumeSummary({
  attemptId,
  expiresAt,
  questionCount,
  serverNow,
  timeLimitSeconds,
}: {
  attemptId: number
  expiresAt: string
  questionCount: number
  serverNow: string
  timeLimitSeconds: number
}) {
  const isClient = useIsClient()
  const progress = isClient ? readAttemptProgress(attemptId) : null
  const remaining = describeRemaining(timeLimitSeconds - (progress?.elapsedSeconds ?? 0))
  const answeredCount = progress ? Object.keys(progress.answers).length : 0
  const expiry = summarizeExpiry(Date.parse(expiresAt) - Date.parse(serverNow))

  return (
    <p className="mb-2 flex flex-wrap justify-between gap-x-3 text-[13px] leading-normal whitespace-nowrap text-fg-muted tabular-nums sm:hidden">
      <span className="min-h-[1lh]">
        {isClient && (
          <>
            {remaining.label}
            {" "}
            <span className={NUMBER_CLASS}>{remaining.value}</span>
            、回答
            {" "}
            <span className={NUMBER_CLASS}>{`${answeredCount} / ${questionCount}`}</span>
          </>
        )}
      </span>
      {expiry.hours === null
        ? <span className="text-warning">期限まで 1 時間以内</span>
        : (
          <span>
            期限まで
            {" "}
            <span className={NUMBER_CLASS}>{expiry.hours}</span>
            {" "}
            時間
          </span>
        )}
    </p>
  )
}
