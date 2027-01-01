import Link from "next/link"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import type { GrammarPageLink } from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"

import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

/**
 * 節の名前は長く 2 行に折り返すので、高さの決まった ButtonLink ではなく、折り返せるカードの形にする
 */
const PAGE_LINK_CLASS = defineClassNames(
  `flex min-h-11 flex-col gap-1 rounded-control border border-line bg-surface px-4 py-3 text-sm leading-normal text-fg transition-[background-color] duration-[160ms] hover:bg-raised ${FOCUS_RING_CLASS}`,
)

/**
 * 前の節と次の節（章の最後の節では章末テスト）へのリンクを、カードの形で左右に並べる。前の節が無いときは左を空ける
 */
export function GrammarSectionNav({ next, previous }: { next: GrammarPageLink, previous: GrammarPageLink | null }) {
  return (
    <nav aria-label="前後の節" className="mt-8 grid gap-3 sm:grid-cols-2">
      {previous ? (
        <Link className={PAGE_LINK_CLASS} href={previous.href} rel="prev">
          <span className="text-xs text-fg-muted">← 前へ</span>
          <span className="font-bold"><LeadingHyphenNowrapText text={previous.label} /></span>
        </Link>
      ) : <span aria-hidden className="max-sm:hidden" />}
      <Link className={`${PAGE_LINK_CLASS} items-end text-right`} href={next.href} rel="next">
        <span className="text-xs text-fg-muted">次へ →</span>
        <span className="font-bold"><LeadingHyphenNowrapText text={next.label} /></span>
      </Link>
    </nav>
  )
}
