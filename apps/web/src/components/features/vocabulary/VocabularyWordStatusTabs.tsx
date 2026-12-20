import Link from "next/link"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { buildVocabularyWordListPath, VOCABULARY_WORD_STATUS_TABS, type VocabularyWordStatus } from "@/features/vocabulary/vocabulary-word-list"

/**
 * 単語の一覧の区分（これから・復習中・定着した単語）を、語数の付いた下線のタブで並べる。今の区分（current）は太字と下の黄緑の線で示し、
 * ほかのタブはその区分の一覧へのリンクにする。searchQuery で探している間は、語数を出さず、区分を変えても同じ文字で探したままにする
 */
export function VocabularyWordStatusTabs({ counts, current, searchQuery = null }: {
  counts: Record<VocabularyWordStatus, number>
  current: VocabularyWordStatus
  searchQuery?: string | null
}) {
  /**
   * counts は区分の全体の語数で、探した文字で始まる語の数ではない。探している間に出すと「〜で始まる単語はありません」と食い違って読める
   */
  const isCountShown = searchQuery === null
  return (
    <nav aria-label="単語の区分" className="mt-6 border-b border-line">
      <ul className="flex">
        {VOCABULARY_WORD_STATUS_TABS.map(tab => {
          const isCurrent = tab.status === current
          return (
            <li key={tab.status} className="flex-1 sm:flex-none">
              {/**
                * 320px の画面でも 3 つのタブを 1 行に並べられるよう、sm より狭いときは左右の余白と語数との間を詰める
                */}
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={`relative flex h-12 items-center justify-center gap-1 rounded-t-control px-1.5 text-sm whitespace-nowrap transition-[color] duration-[160ms] sm:gap-1.5 sm:px-5 sm:text-[15px] ${FOCUS_RING_CLASS} ${
                  isCurrent
                    ? "font-bold text-fg after:absolute after:inset-x-1.5 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-primary sm:after:inset-x-3"
                    : "text-fg-muted hover:text-fg"
                }`}
                href={buildVocabularyWordListPath(tab.status, searchQuery)}
                scroll={false}
              >
                {/**
                  * 名前を 1 つの span に入れ、見えているときの続き（「した単語」）との間に gap が入らないようにする。
                  * 360px より狭いと語数によって 1 行に収まらないので、続きを外す（一覧の段階の表示の「定着」ともそろう）
                  */}
                <span>
                  {tab.label}
                  {tab.narrowHiddenSuffix && <span className="max-[360px]:sr-only">{tab.narrowHiddenSuffix}</span>}
                </span>
                {isCountShown && (
                  <>
                    {/**
                      * 読み上げの名前で、区分の名前と語数をつなげない（「これから312」にしない）
                      */}
                    {" "}
                    <span className={`rounded-full px-1 text-xs tabular-nums sm:px-1.5 ${isCurrent ? "bg-raised text-fg" : "text-fg-faint"}`}>{counts[tab.status]}</span>
                  </>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
