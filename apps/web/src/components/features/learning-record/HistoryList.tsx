"use client"

import { useState } from "react"

import type { GetUserHistoryResponse } from "@repo/api-schema"

import { StudyHistoryEntryRow } from "@/components/features/learning-record/StudyHistoryEntryRow"
import { Button, ButtonLink } from "@/components/ui/Button"
import { getStudyHistoryEntryKey } from "@/features/learning-record/study-history"
import { formatDateHeading, formatStudyMinutes } from "@/libs/format"

/**
 * 学習履歴を、学習した日の見出し（日付と合計の学習時間）ごとに、読解・文法・単語帳の行を時刻の新しい順で並べる。行を押すとその学習の画面へ進む。
 * 「さらに表示」を押すと、Route Handler（`/api/user/history`）から前の日の続きを取得して後ろに足す。学習した日が 1 つも無ければ、問題一覧へのボタンだけを出す
 */
export function HistoryList({
  initialDays,
  initialNextCursor,
}: {
  initialDays: GetUserHistoryResponse["days"]
  initialNextCursor: string | null
}) {
  const [days, setDays] = useState(initialDays)
  const [nextCursor, setNextCursor] = useState(initialNextCursor)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  /**
   * nextCursor より前の日の学習履歴を `/api/user/history` から取得して days の後ろに足し、nextCursor を次の値にする。
   * 失敗したら loadError に文言を入れる。続きが無い（nextCursor が null）ときは何もしない
   */
  const loadMoreDays = async () => {
    if (nextCursor === null) return
    setIsLoadingMore(true)
    setLoadError(null)
    try {
      const res = await fetch(`/api/user/history?${new URLSearchParams({ before: nextCursor })}`)
      if (!res.ok) throw new Error(`status ${res.status}`)
      const page = await res.json() as GetUserHistoryResponse
      setDays(current => [...current, ...page.days])
      setNextCursor(page.next_cursor)
    } catch {
      setLoadError("読み込めませんでした。時間をおいて再度お試しください。")
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (days.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-dashed border-line-strong px-6 py-12 text-center">
        <p className="text-base font-medium text-fg">まだ学習の記録はありません。</p>
        <ButtonLink className="mt-5" href="/passages">問題一覧</ButtonLink>
      </div>
    )
  }

  return (
    <>
      <div className="mt-8 space-y-8">
        {days.map(day => (
          <section key={day.date}>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-sm text-fg-muted">{formatDateHeading(day.date)}</h2>
              <p className="text-xs text-fg-faint tabular-nums">合計 {formatStudyMinutes(day.study_seconds)}</p>
            </div>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {day.entries.map(entry => <StudyHistoryEntryRow key={getStudyHistoryEntryKey(entry)} entry={entry} />)}
            </ul>
          </section>
        ))}
      </div>
      {nextCursor !== null && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button isBusy={isLoadingMore} variant="secondary" onClick={loadMoreDays}>
            {isLoadingMore ? "読み込み中…" : "さらに表示"}
          </Button>
          {loadError && <p className="text-sm text-wrong" role="alert">{loadError}</p>}
        </div>
      )}
    </>
  )
}
