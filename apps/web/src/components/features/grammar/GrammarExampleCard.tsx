import type { GrammarExample } from "@repo/api-schema"

import { buildExampleCodeLines } from "@/features/grammar/grammar-example"
import { GRAMMAR_SOURCE_LABELS, isMonospaceSource } from "@/features/grammar/grammar-labels"
import { defineClassNames } from "@/libs/class-names"

import { GrammarInlineText } from "./GrammarRuns"

/**
 * 蛍光ペン（文字の高さの 12〜92% だけ塗る）と太字。色の見分けに頼らないよう太さでも区別する
 */
const PAPER_MARK_CLASS = defineClassNames(
  "bg-transparent bg-[linear-gradient(transparent_12%,var(--color-marker)_12%,var(--color-marker)_92%,transparent_92%)] font-semibold text-ink",
)

/**
 * 暗いコードの箱の中は、紙の上の蛍光ペンだと文字が読めないので、黄緑の地に濃い文字にする
 */
const CODE_MARK_CLASS = defineClassNames("rounded-[2px] bg-primary font-semibold text-on-primary")

/**
 * 紙の上の文はバッククォートをコードにし、コードの箱の中は書かれたとおりに出す
 */
function ExampleSegments({ isInCode, segments }: { isInCode: boolean, segments: GrammarExample["en_segments"] }) {
  return segments.map((segment, index) => {
    const text = isInCode ? segment.text : <GrammarInlineText text={segment.text} />
    return segment.highlight
      ? <mark key={index} className={isInCode ? CODE_MARK_CLASS : PAPER_MARK_CLASS}>{text}</mark>
      : <span key={index}>{text}</span>
  })
}

/**
 * 英文のすぐ下に和訳を置き、どの英文の訳かをカードで対応させる
 */
export function GrammarExampleCard({ example }: { example: GrammarExample }) {
  const codeLines = buildExampleCodeLines(example)
  return (
    <div className="my-6 rounded-control border border-paper-edge bg-paper p-4 sm:px-5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="rounded-md border border-ink-primary/40 px-2 py-0.5 text-xs font-bold text-ink-primary">
          {GRAMMAR_SOURCE_LABELS[example.source]}
        </span>
        {example.context_ja && <span className="text-xs text-ink-muted">{example.context_ja}</span>}
      </p>
      {codeLines.length > 0 ? (
        <pre className="mt-3 overflow-x-auto rounded-control bg-canvas p-3 font-code text-[13px] leading-[1.7] text-fg" lang="en">
          {codeLines.map((line, index) => (
            <span key={index} className="block">
              {line.segments ? <ExampleSegments isInCode segments={line.segments} /> : line.text}
            </span>
          ))}
        </pre>
      ) : (
        <p
          className={`mt-3 max-w-[68ch] text-ink ${isMonospaceSource(example.source) ? "font-code text-[15px] leading-[1.8]" : "font-reading text-lg leading-[1.75]"}`}
          lang="en"
        >
          <ExampleSegments isInCode={false} segments={example.en_segments} />
        </p>
      )}
      <p className="mt-2 flex gap-2 text-[15px] leading-[1.8] text-ink-muted group-data-[translation-hidden=true]/translation:hidden">
        <span aria-hidden className="mt-[5px] h-fit shrink-0 rounded-sm border border-ink-faint px-1 text-[11px] leading-4">訳</span>
        <span className="sr-only">和訳：</span>
        <span><GrammarInlineText text={example.ja} /></span>
      </p>
    </div>
  )
}
