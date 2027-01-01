"use client"

import { useId, useState } from "react"

import type { GetVocabularyWordsResponse, VocabularyWordResponse } from "@repo/api-schema"

import { Button, ButtonLink } from "@/components/ui/Button"
import { EmptyStateLumi } from "@/components/ui/MotionSettingLumi"
import { describeCardSource } from "@/features/vocabulary/vocabulary-session"
import {
  buildVocabularyWordsSearchParams,
  describeEmptyVocabularyWordList,
  describeVocabularyWordStage,
  type VocabularyWordStatus,
} from "@/features/vocabulary/vocabulary-word-list"
import { defineClassNames } from "@/libs/class-names"
import { formatDayLabel } from "@/libs/format"

import { CardMeaning } from "./CardMeaning"
import { InkText } from "./InkText"
import { PaperSheet } from "./PaperCard"
import { SentenceText } from "./SentenceText"

/**
 * 行は一覧の枠の中で角を切られるので、フォーカスの輪は内側に出す
 */
const ROW_BUTTON_CLASS = defineClassNames(
  "relative grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-4 py-3 text-left transition-[background-color] duration-[160ms] before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primary before:opacity-0 before:transition-opacity hover:bg-raised hover:before:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:px-5",
)

/**
 * 段階を、高さの違う棒の並び（段階の数だけ塗る）と「段階 1/4」などの文字で出す。360px 未満は文字を読み上げだけに残す
 */
function StageMeter({ stage }: { stage: VocabularyWordResponse["stage"] }) {
  const { filledCount, label, totalCount } = describeVocabularyWordStage(stage)
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="flex h-4 items-end gap-[3px]">
        {Array.from({ length: totalCount }, (_, index) => (
          <span
            key={index}
            className={`w-1.5 rounded-full ${index < filledCount ? "bg-primary" : "bg-line-strong"}`}
            style={{ height: `${((index + 1) / totalCount) * 100}%` }}
          />
        ))}
      </span>
      {/* 文字の長さが行で違っても、棒の位置を行の間でそろえる。360px 未満で見た目から外すのは、見出し語を語の途中で折らずに収める幅を空けるため */}
      <span className="w-[4.5em] text-xs text-fg-muted tabular-nums max-[360px]:sr-only">{label}</span>
    </span>
  )
}

/**
 * 単語を押したときに出す紙のカード。出会った 1 文（単語の位置に印）とその出どころ、意味と補足、復習中なら次の復習の日を並べる
 */
function WordDetail({ word }: { word: VocabularyWordResponse }) {
  const source = describeCardSource(word)
  return (
    <PaperSheet className="relative" tone="back">
      <div className="flex flex-col px-5 pt-12 pb-5 sm:px-8">
        {word.sentence && <SentenceText className="text-[15px] text-ink-muted sm:text-base" sentence={word.sentence} />}
        {source && <p className="mt-2 font-reading text-xs text-ink-faint italic">— <InkText text={source} /></p>}
        <div className="my-4 border-t border-dashed border-ink-faint/50" />
        <CardMeaning word={word} />
        {word.due_date && <p className="mt-1 text-[11px] text-ink-muted">次の復習は {formatDayLabel(word.due_date)}</p>}
      </div>
    </PaperSheet>
  )
}

/**
 * 単語の一覧の 1 行。見出し語と品詞・短い意味・段階を出し、押すと下に意味と出会った 1 文のカードを開く（もう一度押すと閉じる）
 */
function WordRow({ word }: { word: VocabularyWordResponse }) {
  const [isOpen, setIsOpen] = useState(false)
  const detailId = useId()
  return (
    <li>
      <button aria-controls={detailId} aria-expanded={isOpen} className={ROW_BUTTON_CLASS} type="button" onClick={() => setIsOpen(current => !current)}>
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="min-w-0 font-reading text-[17px] font-semibold break-words text-fg">{word.lemma}</span>
            {word.part_of_speech && <span className="shrink-0 text-[11px] text-fg-faint">{word.part_of_speech}</span>}
          </span>
          <span className="mt-0.5 line-clamp-2 text-sm text-fg-muted">{word.short_meaning_ja}</span>
        </span>
        <StageMeter stage={word.stage} />
        <svg
          aria-hidden
          className={`size-4 text-fg-faint transition-transform duration-[160ms] motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          viewBox="0 0 24 24"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div className="px-3 pb-4 sm:px-5" hidden={!isOpen} id={detailId}>
        <WordDetail word={word} />
      </div>
    </li>
  )
}

/**
 * 区分 status（searchQuery があればその文字で始まる見出し語）の単語の一覧を、1 枚の枠の中に行を線で区切って出す。
 * 「さらに表示」で 2 ページ目以降を同じ条件で取得して後ろに足し、1 語も無いときは区分ごと（探しているときは探し方）の空の案内を出す
 */
export function VocabularyWordList({ initialPage, searchQuery = null, status }: {
  initialPage: GetVocabularyWordsResponse
  searchQuery?: string | null
  status: VocabularyWordStatus
}) {
  const [words, setWords] = useState(initialPage.words)
  const [nextCursor, setNextCursor] = useState(initialPage.next_cursor)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  /**
   * 次のページの単語を Route Handler（`/api/vocabulary/words`）から取得して一覧の後ろに足す。次のページが無ければ何もせず、失敗したら失敗の文を出す
   */
  const loadMore = async () => {
    if (nextCursor === null) return
    setIsLoadingMore(true)
    setLoadError(null)
    try {
      const res = await fetch(`/api/vocabulary/words?${buildVocabularyWordsSearchParams({ cursor: nextCursor, q: searchQuery ?? undefined, status })}`)
      if (!res.ok) throw new Error(`status ${res.status}`)
      const page = await res.json() as GetVocabularyWordsResponse
      setWords(current => [...current, ...page.words])
      setNextCursor(page.next_cursor)
    } catch {
      setLoadError("読み込めませんでした。時間をおいて再度お試しください。")
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (words.length === 0) {
    const emptyGuide = describeEmptyVocabularyWordList(status, searchQuery)
    return (
      <div className="mt-6 rounded-xl border border-dashed border-line-strong px-6 pt-3 pb-8 text-center sm:py-12">
        <EmptyStateLumi className="mx-auto" pose={status === "mastered" || searchQuery !== null ? "think" : "read"} />
        <p className="mt-2 text-base font-medium text-balance text-fg [word-break:auto-phrase] sm:mt-4">{emptyGuide.title}</p>
        <p className="mt-2 text-sm text-fg-muted [word-break:auto-phrase]">{emptyGuide.body}</p>
        <ButtonLink className="mt-3 sm:mt-5" href={emptyGuide.actionHref} variant="secondary">{emptyGuide.actionLabel}</ButtonLink>
      </div>
    )
  }

  return (
    <>
      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {words.map(word => <WordRow key={word.lemma} word={word} />)}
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
