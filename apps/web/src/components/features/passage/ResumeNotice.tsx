"use client"

import { buildRemainingText } from "@/components/features/passage/resume-text"
import { useResumeProgress } from "@/components/features/passage/use-resume-progress"
import { describeAttemptExpiry, summarizeExpiry } from "@/features/attempt/attempt-expiry"

const UNPUBLISHED_TEXT = "この問題は公開を終了しています。この挑戦は再開して提出できますが、新しく始めることはできません。"

/**
 * 挑戦中の問題の頁に出す再開の知らせ。残り時間と回答数（hydration の後）・期限までの時間（1 時間を切ったら警告の色）と、公開を終えた問題では新しく始められないことを表示する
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
        * 狭い幅で期限の文の最後の 2〜3 字だけが次の行に残らないよう、文節の切れ目で折り返す
        */}
      <p className="mt-1 text-fg-muted tabular-nums [word-break:auto-phrase]">
        {/**
          * 残り時間と回答数は hydration の後に出すので、1 行の高さを最初から取る。期限の文とは行を分け、狭い幅で出した後に行の数が変わらないようにする
          */}
        <span className="block min-h-[1lh]">
          {isClient ? `${buildRemainingText(remainingSeconds)}、回答 ${answeredCount} / ${questionCount}。` : null}
        </span>
        {/**
          * 期限を過ぎると挑戦が消えるので、急ぎを色で知らせる
          */}
        <span className={summarizeExpiry(expiryRemainingMs).isSoon ? "text-warning" : undefined}>{describeAttemptExpiry(expiryRemainingMs)}</span>
      </p>
      {!canStart && <p className="mt-1 text-fg-muted">{UNPUBLISHED_TEXT}</p>}
    </div>
  )
}
