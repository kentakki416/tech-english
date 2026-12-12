"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import type { GetPassageListResponse, PassageListItemResponse } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { EmptyStateLumi } from "@/components/ui/Lumi"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { buildPassageSearchParams, isPassageFilterActive, type PassageFilterQuery } from "@/features/passage/passage-query"
import { formatSeconds } from "@/libs/format"

import { DifficultyMeter } from "./DifficultyMeter"
import { SourceMeta } from "./SourceMeta"

/**
 * 問題一覧の 1 行に、自分の挑戦の状態（挑戦中・未挑戦、挑戦したことがあれば最高の正解数のマスと数）を表示する
 */
function MyStatus({ passage }: { passage: PassageListItemResponse }) {
  const { attempt_count: attemptCount, best_correct_count: bestCorrectCount, in_progress_attempt_id: inProgressAttemptId } = passage.my_status
  if (inProgressAttemptId !== null) {
    return <span className="rounded border border-primary/50 px-1.5 py-px text-xs text-primary">挑戦中</span>
  }
  if (attemptCount === 0) {
    return <span className="text-xs text-fg-faint">未挑戦</span>
  }
  const bestCorrect = bestCorrectCount ?? 0
  return (
    <>
      <ScoreSquares
        results={Array.from({ length: passage.question_count }, (_, index) => index < bestCorrect)}
        size="sm"
      />
      <span className="text-xs text-fg">{bestCorrect}/{passage.question_count}</span>
    </>
  )
}

/**
 * 問題の一覧（題名・取得元・タグ・難しさ・語数・制限時間・自分の状態）を表示する。「さらに表示」で 2 ページ目以降を取得して後ろに足し、
 * 1 件も無いときは空の案内（絞り込み中なら解除のボタン）を表示する
 */
export function PassageList({ initialPage, query }: { initialPage: GetPassageListResponse, query: PassageFilterQuery }) {
  const router = useRouter()
  const [passages, setPassages] = useState(initialPage.passages)
  const [nextCursor, setNextCursor] = useState(initialPage.next_cursor)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isClearing, startClearing] = useTransition()

  /**
   * 次のページの問題を Route Handler（`/api/passages`）から取得して一覧の後ろに足す。次のページが無ければ何もせず、失敗したら失敗の文を出す
   */
  const loadMore = async () => {
    if (nextCursor === null) return
    setIsLoadingMore(true)
    setLoadError(null)
    try {
      const res = await fetch(`/api/passages?${buildPassageSearchParams({ ...query, cursor: nextCursor })}`)
      if (!res.ok) throw new Error(`status ${res.status}`)
      const page = await res.json() as GetPassageListResponse
      setPassages(current => [...current, ...page.passages])
      setNextCursor(page.next_cursor)
    } catch {
      setLoadError("読み込めませんでした。時間をおいて再度お試しください。")
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (passages.length === 0) {
    /**
     * 絞り込みが無いのに空なら、公開中の問題がまだ無い（絞り込みを解除しても変わらないので、解除のボタンは出さない）
     */
    const isFiltered = isPassageFilterActive(query)
    return (
      <div className={`mt-3 rounded-xl border border-dashed border-line-strong px-6 pt-3 pb-8 text-center transition-opacity sm:mt-6 sm:py-12 ${isClearing ? "opacity-60" : ""}`}>
        <EmptyStateLumi className="mx-auto" pose={isFiltered ? "think" : "read"} />
        <p className="mt-2 text-base font-medium text-fg sm:mt-4">{isFiltered ? "条件に合う問題がありません" : "公開中の問題はまだありません"}</p>
        <p className="mt-2 text-sm text-fg-muted">
          {isFiltered ? "絞り込みの条件を減らすと、ほかの問題が表示されます。" : "問題が公開されると、ここに表示されます。"}
        </p>
        {isFiltered && (
          <Button className="mt-3 sm:mt-5" isBusy={isClearing} variant="secondary" onClick={() => startClearing(() => router.replace("/passages", { scroll: false }))}>
            絞り込みを解除する
          </Button>
        )}
      </div>
    )
  }

  return (
    <>
      <ul className="mt-2 divide-y divide-line">
        {passages.map(passage => (
          <li key={passage.id}>
            <Link
              className={`group -mx-3 grid gap-x-6 gap-y-2 rounded-lg px-3 py-4 transition-colors hover:bg-surface md:grid-cols-[minmax(0,1fr)_auto] ${FOCUS_RING_CLASS}`}
              href={`/passages/${passage.id}`}
            >
              <div className="min-w-0">
                <p className="truncate font-reading text-[19px] leading-snug text-fg group-hover:text-primary-bright">{passage.title}</p>
                <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  <SourceMeta name={passage.source.name} />
                  <span className="flex gap-1.5">
                    {passage.source.tags.map(tag => <span key={tag} className="text-xs text-fg-faint">#{tag}</span>)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-5 text-sm text-fg-muted tabular-nums md:justify-end">
                <DifficultyMeter level={passage.difficulty} />
                <span className="w-14 text-right">{passage.word_count} 語</span>
                <span className="w-12 text-right">{formatSeconds(passage.time_limit_seconds)}</span>
                <span className="flex w-24 items-center justify-end gap-2">
                  <MyStatus passage={passage} />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {nextCursor !== null && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button isBusy={isLoadingMore} variant="secondary" onClick={loadMore}>
            {isLoadingMore ? "読み込み中…" : "さらに表示"}
          </Button>
          {loadError && <p className="text-sm text-wrong" role="alert">{loadError}</p>}
        </div>
      )}
    </>
  )
}
