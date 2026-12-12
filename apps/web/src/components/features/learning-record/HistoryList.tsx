"use client"

import Link from "next/link"
import { useMemo, useState } from "react"

import type { GetUserAttemptsResponse, LearningRecordAttemptResponse } from "@repo/api-schema"

import { Button, ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { formatDateHeading, formatSeconds } from "@/libs/format"

/**
 * 挑戦を学習日（study_date）ごとにまとめ、日付とその日の挑戦の組の並びを返す。日付の並びと各日の挑戦の並びは、受け取った順（提出日時の新しい順）のまま
 */
const groupAttemptsByStudyDate = (attempts: LearningRecordAttemptResponse[]): { attempts: LearningRecordAttemptResponse[], date: string }[] => {
  const attemptsByStudyDate = new Map<string, LearningRecordAttemptResponse[]>()
  for (const attempt of attempts) {
    const sameDateAttempts = attemptsByStudyDate.get(attempt.study_date)
    if (sameDateAttempts) sameDateAttempts.push(attempt)
    else attemptsByStudyDate.set(attempt.study_date, [attempt])
  }
  return Array.from(attemptsByStudyDate, ([date, dateAttempts]) => ({ attempts: dateAttempts, date }))
}

/**
 * 提出した挑戦を学習日の見出しごとに、時刻・題名・正誤のマス・かかった時間・アシストの有無の行で並べ、行を押すとその挑戦の結果画面へ進む。
 * 「さらに表示」を押すと、Route Handler（`/api/user/attempts`）から続きを取得して後ろに足す。挑戦が 1 つも無ければ、問題一覧へのボタンだけを出す
 */
export function HistoryList({
  initialAttempts,
  initialNextCursor,
}: {
  initialAttempts: LearningRecordAttemptResponse[]
  initialNextCursor: number | null
}) {
  const [attempts, setAttempts] = useState(initialAttempts)
  const [nextCursor, setNextCursor] = useState(initialNextCursor)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const studyDateGroups = useMemo(() => groupAttemptsByStudyDate(attempts), [attempts])

  /**
   * nextCursor の続きの挑戦を `/api/user/attempts` から取得して attempts の後ろに足し、nextCursor を次の値にする。
   * 失敗したら loadError に文言を入れる。続きが無い（nextCursor が null）ときは何もしない
   */
  const loadMoreAttempts = async () => {
    if (nextCursor === null) return
    setIsLoadingMore(true)
    setLoadError(null)
    try {
      const res = await fetch(`/api/user/attempts?${new URLSearchParams({ cursor: String(nextCursor) })}`)
      if (!res.ok) throw new Error(`status ${res.status}`)
      const page = await res.json() as GetUserAttemptsResponse
      setAttempts(current => [...current, ...page.attempts])
      setNextCursor(page.next_cursor)
    } catch {
      setLoadError("読み込めませんでした。時間をおいて再度お試しください。")
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (attempts.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-dashed border-line-strong px-6 py-12 text-center">
        <p className="text-base font-medium text-fg">まだ提出した挑戦はありません。</p>
        <ButtonLink className="mt-5" href="/passages">問題一覧</ButtonLink>
      </div>
    )
  }

  return (
    <>
      <div className="mt-8 space-y-8">
        {studyDateGroups.map(group => (
          <section key={group.date}>
            <h2 className="text-sm text-fg-muted">{formatDateHeading(group.date)}</h2>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {group.attempts.map(attempt => (
                <li key={attempt.id}>
                  <Link
                    className={`group grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-1 py-3.5 hover:bg-surface sm:grid-cols-[3rem_minmax(0,1fr)_auto_4.5rem_4.5rem] ${FOCUS_RING_CLASS}`}
                    href={`/attempts/${attempt.id}/result`}
                  >
                    <span className="text-xs text-fg-faint tabular-nums">{attempt.submitted_time}</span>
                    <span className="truncate font-reading text-[16px] text-fg group-hover:text-primary-bright">{attempt.title}</span>
                    <span className="flex items-center gap-2 text-sm text-fg tabular-nums">
                      <ScoreSquares
                        results={Array.from({ length: attempt.question_count }, (_, index) => index < attempt.correct_count)}
                        size="sm"
                      />
                      {attempt.correct_count}/{attempt.question_count}
                    </span>
                    <span className={`col-start-2 text-xs tabular-nums sm:col-start-auto sm:text-right sm:text-sm ${attempt.is_overtime ? "text-wrong" : "text-fg-muted"}`}>
                      {formatSeconds(attempt.elapsed_seconds)}
                      {attempt.is_overtime && <span className="ml-1 text-[11px]">超過</span>}
                    </span>
                    <span className="text-xs text-fg-faint sm:text-right">{attempt.used_assist ? "アシストあり" : "アシストなし"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {nextCursor !== null && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button isBusy={isLoadingMore} variant="secondary" onClick={loadMoreAttempts}>
            {isLoadingMore ? "読み込み中…" : "さらに表示"}
          </Button>
          {loadError && <p className="text-sm text-wrong" role="alert">{loadError}</p>}
        </div>
      )}
    </>
  )
}
