import { Fragment } from "react"

import type { GrammarExample } from "@repo/api-schema"

import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { NowrapHyphenText } from "@/components/ui/NowrapHyphenText"
import { buildExampleCodeLabel, buildExampleCodeLines, buildExampleTextParts, isExampleTextInCode } from "@/features/grammar/grammar-example"
import { GRAMMAR_SOURCE_LABELS, isMonospaceSource } from "@/features/grammar/grammar-labels"
import { defineClassNames } from "@/libs/class-names"

import { CODE_FRAME_CLASS, FRAMED_CODE_CLASS } from "./code-frame-class-name"
import { GrammarInlineCode } from "./GrammarInlineCode"
import { GrammarInlineText } from "./GrammarInlineText"
import { PAPER_MARK_CLASS } from "./paper-mark-class-name"

/**
 * 暗いコードの箱の中は、紙の上の蛍光ペンだと文字が読めないので、黄緑の地に濃い文字にする
 */
const CODE_MARK_CLASS = defineClassNames("rounded-[2px] bg-primary font-semibold text-on-primary")

/**
 * 紙の上に出す例文の英文を描く。学ぶ部分（highlight の区切り）は蛍光ペンの mark で囲み、バッククォートで囲んだ所は本文・和訳と同じ折り方のインラインコードにする。
 * コードの箱に移した前後の約物（before・after）は、元の部分の蛍光ペンの有無のまま描く
 */
function PaperExampleText({ segments }: { segments: GrammarExample["en_segments"] }) {
  return buildExampleTextParts(segments).map((part, index) => {
    if (!part.isCode) return <PaperExampleWords key={index} isHighlighted={part.highlight} text={part.text} />
    // 英文の字は和訳より大きく、語句のコードと直後の句点を合わせると 1 行に入らないことがある（320px の `Cache-Control: no-store.`）。
    // 箱の中でコードを折ると 2 つのコードに見えるので、句点をカードの余白（16px 以上）へはみ出させ、それでも入らなければ句点の前で折る
    return (
      <GrammarInlineCode
        key={index}
        canHangAfter
        isOnPaper
        after={part.after && <PaperExampleWords isHighlighted={part.after.highlight} text={part.after.text} />}
        before={part.before && <PaperExampleWords isHighlighted={part.before.highlight} text={part.before.text} />}
        isHighlighted={part.highlight}
        text={part.text}
      />
    )
  })
}

/**
 * 紙の上の例文の英文の文字を、isHighlighted なら学ぶ部分の蛍光ペンの mark で囲んで描く。ハイフンの後で折らない語（`-ing`・`13-1` など）は、ハイフンの後で行を分けない
 */
function PaperExampleWords({ isHighlighted, text }: { isHighlighted: boolean, text: string }) {
  const words = <NowrapHyphenText text={text} />
  return isHighlighted ? <mark className={PAPER_MARK_CLASS}>{words}</mark> : words
}

/**
 * コードの箱の中の、例文の英文が入った 1 行を描く。学ぶ部分（highlight の区切り）は黄緑の地の mark で囲み、文字は書かれたとおりに出す
 */
function CodeExampleText({ segments }: { segments: GrammarExample["en_segments"] }) {
  // コードの箱の中のバッククォートはコードの一部なので、インラインコードにしない
  return segments.map((segment, index) =>
    segment.highlight
      ? <mark key={index} className={CODE_MARK_CLASS}>{segment.text}</mark>
      : <Fragment key={index}>{segment.text}</Fragment>,
  )
}

/**
 * 教材の例文 1 つをカードで出す。出典の札と場面、コードがあればコードの箱、コードの中に英文が無ければ英文、その下に和訳を並べる。
 * 和訳は、外側の GrammarTranslationScope で和訳を隠しているときは CSS で隠す
 */
export function GrammarExampleCard({ example }: { example: GrammarExample }) {
  const codeLines = buildExampleCodeLines(example)
  const isEnglishShownInCode = isExampleTextInCode(codeLines)
  return (
    <div className="my-6 rounded-control border border-paper-edge bg-paper p-4 sm:px-5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="rounded-md border border-ink-primary/40 px-2 py-0.5 text-xs font-bold text-ink-primary">
          {GRAMMAR_SOURCE_LABELS[example.source]}
        </span>
        {example.context_ja && <span className="text-xs text-ink-muted"><GrammarInlineText isOnPaper text={example.context_ja} /></span>}
      </p>
      {codeLines.length > 0 && (
        <HorizontalScrollArea className="mt-3" frameClassName={CODE_FRAME_CLASS} ground="canvas" label={buildExampleCodeLabel(example)}>
          <pre className={`p-3 ${FRAMED_CODE_CLASS}`} lang="en">
            {/* 行を block の要素にすると空の行の高さが 0 になって空行が消えるので、pre の中で改行の文字で区切る */}
            {codeLines.map((line, index) => (
              <Fragment key={index}>
                {index > 0 && "\n"}
                {line.segments ? <CodeExampleText segments={line.segments} /> : line.text}
              </Fragment>
            ))}
          </pre>
        </HorizontalScrollArea>
      )}
      {!isEnglishShownInCode && (
        <p
          className={`mt-3 max-w-[68ch] text-ink ${isMonospaceSource(example.source) ? "font-code text-[15px] leading-[1.8]" : "font-reading text-lg leading-[1.75]"}`}
          lang="en"
        >
          <PaperExampleText segments={example.en_segments} />
        </p>
      )}
      {/* 英文のすぐ下に和訳を置き、どの英文の訳かをカードで対応させる */}
      <p className="mt-2 flex gap-2 text-[15px] leading-[1.8] text-ink-muted group-data-[translation-hidden=true]/translation:hidden">
        <span aria-hidden className="mt-[5px] h-fit shrink-0 rounded-sm border border-ink-faint px-1 text-[11px] leading-4">訳</span>
        <span className="sr-only">和訳：</span>
        <span><GrammarInlineText isOnPaper text={example.ja} /></span>
      </p>
    </div>
  )
}
