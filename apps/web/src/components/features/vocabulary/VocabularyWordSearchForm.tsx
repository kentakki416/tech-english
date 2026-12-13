import Form from "next/form"
import Link from "next/link"

import { VOCABULARY_WORD_SEARCH_QUERY_MAX_LENGTH } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { buildVocabularyWordListPath, type VocabularyWordStatus } from "@/features/vocabulary/vocabulary-word-list"
import { defineClassNames } from "@/libs/class-names"

/**
 * iOS の Safari は 16px より小さい文字の欄に触れると頁を拡大するので、文字は 16px にする。
 * 探すのをやめるリンクと重ねないよう、ブラウザの消すボタンは出さない
 */
const SEARCH_INPUT_CLASS = defineClassNames(
  "h-11 w-full rounded-lg border-2 border-line-control bg-canvas pr-11 pl-9 text-base text-fg outline-none placeholder:text-fg-faint focus:border-focus focus:ring-4 focus:ring-focus/15 [&::-webkit-search-cancel-button]:appearance-none",
)

/**
 * 単語の一覧を見出し語の始まりで探す欄。送ると next/form で、今の区分（status）と探す文字（q）を付けた単語の一覧の頁へ移る。
 * 探している間は、欄の右に探すのをやめる（q を外した区分の一覧へ移る）リンクを出す
 */
export function VocabularyWordSearchForm({ searchQuery, status }: { searchQuery: string | null, status: VocabularyWordStatus }) {
  /**
   * 探すのをやめて頁が変わったとき、前に入れた文字が欄に残らないよう、探す文字ごとに作り直す
   */
  return (
    <Form key={searchQuery ?? ""} action="/vocabulary/words" className="mt-5 flex items-start gap-2" role="search" scroll={false}>
      <input name="status" type="hidden" value={status} />
      <div className="relative min-w-0 flex-1">
        <svg
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-faint"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          aria-label="単語を探す"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          className={SEARCH_INPUT_CLASS}
          defaultValue={searchQuery ?? ""}
          enterKeyHint="search"
          maxLength={VOCABULARY_WORD_SEARCH_QUERY_MAX_LENGTH}
          name="q"
          placeholder="単語を探す（例：dep）"
          spellCheck={false}
          type="search"
        />
        {searchQuery !== null && (
          <Link
            aria-label="探すのをやめる"
            className={`absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-fg-muted hover:text-fg ${FOCUS_RING_CLASS}`}
            href={buildVocabularyWordListPath(status)}
            scroll={false}
          >
            <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </Link>
        )}
      </div>
      <Button type="submit" variant="secondary">探す</Button>
    </Form>
  )
}
