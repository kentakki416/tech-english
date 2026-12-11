"use client"

import { buildRemainingText } from "@/components/features/passage/resume-text"
import { useResumeProgress } from "@/components/features/passage/use-resume-progress"
import { describeAttemptExpiry } from "@/features/attempt/attempt-expiry"

const UNPUBLISHED_TEXT = "この問題は公開を終了しています。この挑戦は再開して提出できますが、新しく始めることはできません。"

/**
 * 挑戦中の問題の頁に出す再開の知らせ。640px 以上では残り時間・回答数・期限までの時間を（hydration の後に）、公開を終えた問題では新しく始められないことを表示する
 */
export function ResumeNotice({
  attemptId,
  canStart,
  expiresAt,
  questionCount,
  serverNow,
  timeLimitSeconds,
}: {
  attemptId: number
  canStart: boolean
  expiresAt: string
  questionCount: number
  serverNow: string
  timeLimitSeconds: number
}) {
  const { answeredCount, expiryRemainingMs, isClient, remainingSeconds } = useResumeProgress({ attemptId, expiresAt, serverNow, timeLimitSeconds })

  return (
    <div className="rounded-lg border border-primary/40 bg-primary-wash px-4 py-3 text-sm leading-relaxed">
      <p className="text-fg">前回の続きから再開できます。</p>
      {/**
        * 640px 未満では、張り付いた区画の中の 1 行（ResumeSummary）が同じ数字を出すので出さない（読み上げでも 1 回だけにする）
        */}
      <p className="mt-1 min-h-[1lh] text-fg-muted tabular-nums max-sm:hidden">
        {isClient
          ? `${buildRemainingText(remainingSeconds)}、回答 ${answeredCount} / ${questionCount}。${describeAttemptExpiry(expiryRemainingMs)}`
          : null}
      </p>
      {!canStart && <p className="mt-1 text-fg-muted">{UNPUBLISHED_TEXT}</p>}
    </div>
  )
}
