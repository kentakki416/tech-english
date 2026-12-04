"use client"

import { describeRemaining } from "@/components/features/passage/resume-text"
import { useResumeProgress } from "@/components/features/passage/use-resume-progress"
import { summarizeExpiry } from "@/features/attempt/attempt-expiry"
import { defineClassNames } from "@/libs/class-names"

const NUMBER_CLASS = defineClassNames("font-semibold text-fg")

/**
 * 640px 未満で、張り付いた区画の中のボタンの上に出す再開の 1 行。375×667 のファーストビューでは、カードの中の再開の知らせが区画の裏に入るため。
 * 期限はサーバーの値だけで決まるので hydration の前から出す。残り時間と回答数は hydration の後に出すので、行の高さを最初から取る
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
  const { answeredCount, expiryRemainingMs, isClient, remainingSeconds } = useResumeProgress({ attemptId, expiresAt, serverNow, timeLimitSeconds })
  const remaining = describeRemaining(remainingSeconds)
  const expiry = summarizeExpiry(expiryRemainingMs)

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
      {expiry.isSoon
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
