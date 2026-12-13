"use client"

import { useRouter } from "next/navigation"
import { Fragment, type ReactNode, useState, useTransition } from "react"

import type { GetPassageListResponse } from "@repo/api-schema"

import { AD_SLOT_CONTAINER_CLASS } from "@/components/features/ad/ad-slot-container-class-name"
import { Button } from "@/components/ui/Button"
import { EmptyStateLumi } from "@/components/ui/MotionSettingLumi"
import { shouldPlaceListInlineAdAfterRow } from "@/features/ad/ad-slot"
import {
  buildPassageListPath,
  buildPassageSearchParams,
  EMPTY_PASSAGE_FILTER,
  isPassageFilterActive,
  type PassageListCondition,
} from "@/features/passage/passage-query"

import { PASSAGE_TABLE_FRAME_CLASS, PASSAGE_TABLE_ROWS_CLASS, PassageListColumnHeader, PassageListRow } from "./PassageListRow"

/**
 * 問題の一覧を、1024px 未満はカード、1024px 以上は列の名前の付いた表で表示する。「さらに表示」で 2 ページ目以降を取得して後ろに足し、
 * 1 件も無いときは空の案内（絞り込み中なら解除のボタン）を表示する。inlineAd（広告の枠）は行の間に 1 つだけ置く
 */
export function PassageList({ condition, initialPage, inlineAd }: {
  condition: PassageListCondition
  initialPage: GetPassageListResponse
  inlineAd?: ReactNode
}) {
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
      const res = await fetch(`/api/passages?${buildPassageSearchParams({ ...condition, cursor: nextCursor })}`)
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
    const isFiltered = isPassageFilterActive(condition)
    return (
      <div className={`mt-3 rounded-xl border border-dashed border-line-strong px-6 pt-3 pb-8 text-center transition-opacity sm:mt-6 sm:py-12 ${isClearing ? "opacity-60" : ""}`}>
        <EmptyStateLumi className="mx-auto" pose={isFiltered ? "think" : "read"} />
        <p className="mt-2 text-base font-medium text-fg sm:mt-4">{isFiltered ? "条件に合う問題がありません" : "公開中の問題はまだありません"}</p>
        <p className="mt-2 text-sm text-fg-muted">
          {isFiltered ? "絞り込みの条件を減らすと、ほかの問題が表示されます。" : "問題が公開されると、ここに表示されます。"}
        </p>
        {isFiltered && (
          <Button
            className="mt-3 sm:mt-5"
            isBusy={isClearing}
            variant="secondary"
            onClick={() => startClearing(() => router.push(buildPassageListPath({ ...EMPTY_PASSAGE_FILTER, sort: condition.sort }), { scroll: false }))}
          >
            絞り込みを解除する
          </Button>
        )}
      </div>
    )
  }

  return (
    <>
      <div className={PASSAGE_TABLE_FRAME_CLASS}>
        <PassageListColumnHeader />
        <ul className={PASSAGE_TABLE_ROWS_CLASS}>
          {passages.map((passage, index) => (
            <Fragment key={passage.id}>
              <li><PassageListRow passage={passage} /></li>
              {inlineAd && shouldPlaceListInlineAdAfterRow({ rowCount: passages.length, rowIndex: index }) && <li className={AD_SLOT_CONTAINER_CLASS}>{inlineAd}</li>}
            </Fragment>
          ))}
        </ul>
      </div>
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
