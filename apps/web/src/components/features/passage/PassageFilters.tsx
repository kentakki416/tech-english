"use client"

import { useRouter } from "next/navigation"
import { useOptimistic, useTransition } from "react"

import { Chip } from "@/components/ui/Chip"
import { HORIZONTAL_SCROLL_CONTENT_CLASS } from "@/components/ui/horizontal-scroll-content-class-name"
import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { buildPassageListPath, type PassageListCondition, type PassageListSort } from "@/features/passage/passage-query"

import { DIFFICULTY_LABELS, DIFFICULTY_ORDER, PASSAGE_LIST_SORT_LABELS, PASSAGE_LIST_SORT_ORDER, type PassageDifficulty } from "./labels"

const SORT_OPTIONS = PASSAGE_LIST_SORT_ORDER.map(sort => ({ label: PASSAGE_LIST_SORT_LABELS[sort], value: sort }))

/**
 * 配列に item があれば除いた配列を、無ければ末尾に足した配列を返す
 */
const toggleItem = <T,>(items: T[], item: T): T[] =>
  items.includes(item) ? items.filter(value => value !== item) : [...items, item]

/**
 * 読解の一覧の絞り込み（難易度・未挑戦のみ・技術タグ）の札と、件数・並べ替えを表示する。押したらすぐ URL のクエリを書き換えて一覧を取り直し（適用ボタンは無い）、
 * 取り直している間は children（一覧）を薄くする
 */
export function PassageFilters({
  children,
  condition,
  tags,
  totalCount,
}: {
  children: React.ReactNode
  condition: PassageListCondition
  tags: string[]
  totalCount: number
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  /**
   * URL の反映を待たずに札の状態を変える（続けて押しても前の選択を失わない）
   */
  const [optimisticCondition, setOptimisticCondition] = useOptimistic(condition)

  /**
   * URL で指定されたが一覧に無いタグも、外せるように札に出す
   */
  const tagOptions = Array.from(new Set([...tags, ...optimisticCondition.tag])).sort()

  /**
   * 条件を、URL の反映を待たずに札へ映し、条件を付けた一覧の URL へ移って取り直す
   */
  const applyCondition = (next: PassageListCondition) => {
    startTransition(() => {
      setOptimisticCondition(next)
      /**
       * 戻るボタンで前の条件に戻れるよう、replace でなく履歴に積む
       */
      router.push(buildPassageListPath(next), { scroll: false })
    })
  }

  /**
   * 難易度の絞り込みに level を足す・から外す
   */
  const toggleDifficulty = (level: PassageDifficulty) =>
    applyCondition({ ...optimisticCondition, difficulty: toggleItem(optimisticCondition.difficulty, level) })
  /**
   * 技術タグの絞り込みに tag を足す・から外す
   */
  const toggleTag = (tag: string) =>
    applyCondition({ ...optimisticCondition, tag: toggleItem(optimisticCondition.tag, tag) })
  /**
   * 並べ替えを sort に替える。今と同じなら履歴を積まない
   */
  const changeSort = (sort: PassageListSort) => {
    if (sort === optimisticCondition.sort) return
    applyCondition({ ...optimisticCondition, sort })
  }

  return (
    <>
      {/**
        * 札の押せる範囲は上下に 7px ずつはみ出すので、行の間を 16px 空けて重ねない
        */}
      <div className="mt-6 space-y-4 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-4">
          <div aria-label="難易度" className="flex gap-2" role="group">
            {DIFFICULTY_ORDER.map(level => (
              <Chip key={level} isSelected={optimisticCondition.difficulty.includes(level)} onClick={() => toggleDifficulty(level)}>
                {DIFFICULTY_LABELS[level]}
              </Chip>
            ))}
          </div>
          <span aria-hidden className="h-5 w-px bg-line-strong" />
          <div aria-label="状態" className="flex" role="group">
            <Chip
              isSelected={optimisticCondition.unattemptedOnly}
              onClick={() => applyCondition({ ...optimisticCondition, unattemptedOnly: !optimisticCondition.unattemptedOnly })}
            >
              未挑戦のみ
            </Chip>
          </div>
        </div>
        {tagOptions.length > 0 && (
          /**
           * 横にスクロールする枠は縦にはみ出した分も切るので、札の押せる範囲の分だけ内側に余白を取り、同じだけ外へ戻す
           */
          <HorizontalScrollArea className="-mx-1 -my-2" ground="backdrop" label="技術タグ">
            <div aria-label="技術タグ" className={`flex gap-2 px-1 py-2 ${HORIZONTAL_SCROLL_CONTENT_CLASS}`} role="group">
              {tagOptions.map(tag => (
                <Chip key={tag} isSelected={optimisticCondition.tag.includes(tag)} onClick={() => toggleTag(tag)}>
                  {tag}
                </Chip>
              ))}
            </div>
          </HorizontalScrollArea>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p aria-live="polite" className="text-sm text-fg-muted tabular-nums">{totalCount} 問</p>
        <SegmentedControl label="並べ替え" options={SORT_OPTIONS} value={optimisticCondition.sort} onChange={changeSort} />
      </div>
      <div aria-busy={isPending} className={`transition-opacity ${isPending ? "opacity-60" : ""}`}>
        {children}
      </div>
    </>
  )
}
