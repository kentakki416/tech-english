"use client"

import { useRouter } from "next/navigation"
import { useOptimistic, useTransition } from "react"

import { FOCUS_RING_CLASS, PEER_FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { buildPassageListPath, type PassageFilterQuery } from "@/features/passage/passage-query"

import { DIFFICULTY_LABELS, DIFFICULTY_ORDER, type PassageDifficulty } from "./labels"

/**
 * 配列に item があれば除いた配列を、無ければ末尾に足した配列を返す
 */
const toggleItem = <T,>(items: T[], item: T): T[] =>
  items.includes(item) ? items.filter(value => value !== item) : [...items, item]

/**
 * 絞り込みの条件 1 つのチップ。選んでいる間は押した状態で表示し、押すと onClick を呼ぶ
 */
function FilterChip({ children, isActive, onClick }: { children: React.ReactNode, isActive: boolean, onClick: () => void }) {
  return (
    <button
      aria-pressed={isActive}
      className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors ${FOCUS_RING_CLASS} ${
        isActive ? "border-primary/60 bg-primary-wash text-primary" : "border-line text-fg-muted hover:border-line-strong hover:text-fg"
      }`}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  )
}

/**
 * 問題一覧の絞り込み（難易度・未挑戦のみ・技術タグ）のチップを表示する。押したらすぐ URL のクエリを書き換えて一覧を取り直し（適用ボタンは無い）、
 * 取り直している間は children（件数と一覧）を薄くする
 */
export function PassageFilters({
  children,
  filter,
  tags,
}: {
  children: React.ReactNode
  filter: PassageFilterQuery
  tags: string[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  /**
   * URL の反映を待たずにチップの状態を変える（続けて押しても前の選択を失わない）
   */
  const [optimisticFilter, setOptimisticFilter] = useOptimistic(filter)

  /**
   * URL で指定されたが一覧に無いタグも、外せるようにチップに出す
   */
  const tagOptions = Array.from(new Set([...tags, ...optimisticFilter.tag])).sort()

  /**
   * 絞り込みの条件を、URL の反映を待たずにチップへ映し、一覧の URL を書き換えて取り直す
   */
  const applyFilter = (next: PassageFilterQuery) => {
    startTransition(() => {
      setOptimisticFilter(next)
      router.replace(buildPassageListPath(next), { scroll: false })
    })
  }

  /**
   * 難易度の絞り込みに level を足す・から外す
   */
  const toggleDifficulty = (level: PassageDifficulty) =>
    applyFilter({ ...optimisticFilter, difficulty: toggleItem(optimisticFilter.difficulty, level) })
  /**
   * 技術タグの絞り込みに tag を足す・から外す
   */
  const toggleTag = (tag: string) =>
    applyFilter({ ...optimisticFilter, tag: toggleItem(optimisticFilter.tag, tag) })

  return (
    <>
      <div className="mt-6 space-y-3 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <div aria-label="難易度" className="flex gap-1.5" role="group">
            {DIFFICULTY_ORDER.map(level => (
              <FilterChip
                key={level}
                isActive={optimisticFilter.difficulty.includes(level)}
                onClick={() => toggleDifficulty(level)}
              >
                {DIFFICULTY_LABELS[level]}
              </FilterChip>
            ))}
          </div>
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-fg-muted">
            <input
              checked={optimisticFilter.unattemptedOnly}
              className="peer sr-only"
              onChange={event => applyFilter({ ...optimisticFilter, unattemptedOnly: event.target.checked })}
              type="checkbox"
            />
            <span
              aria-hidden
              className={`relative h-5 w-9 rounded-full bg-heat-0 ring-1 ring-line-control transition-colors peer-checked:bg-primary after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-fg after:transition-transform peer-checked:after:translate-x-4 peer-checked:after:bg-on-primary ${PEER_FOCUS_RING_CLASS}`}
            />
            未挑戦のみ
          </label>
        </div>
        {/**
          * 技術タグの並びは、チップのフォーカスの輪が横のスクロールの枠で切れないように上と左右を空ける
          */}
        {tagOptions.length > 0 && (
          <div aria-label="技術タグ" className="-mx-1 -mt-1 flex gap-1.5 overflow-x-auto px-1 pt-1 pb-1" role="group">
            {tagOptions.map(tag => (
              <FilterChip key={tag} isActive={optimisticFilter.tag.includes(tag)} onClick={() => toggleTag(tag)}>
                {tag}
              </FilterChip>
            ))}
          </div>
        )}
      </div>
      <div aria-busy={isPending} className={`transition-opacity ${isPending ? "opacity-60" : ""}`}>
        {children}
      </div>
    </>
  )
}
