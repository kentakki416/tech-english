import Image from "next/image"

import type { GrammarBlock } from "@repo/api-schema"

import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { listSectionHeadings } from "@/features/grammar/grammar-table"
import { formatScrollRegionLabel } from "@/libs/format"

import { CODE_FRAME_CLASS, FRAMED_CODE_CLASS } from "./code-frame-class-name"
import { GrammarExampleCard } from "./GrammarExampleCard"
import { GrammarList } from "./GrammarList"
import { GrammarNote } from "./GrammarNote"
import { GrammarRuns } from "./GrammarRuns"
import { GrammarTable } from "./GrammarTable"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"
import { SentenceDiagram } from "./SentenceDiagram"

/**
 * 文法の教材のブロック 1 つを、種類（見出し・段落・リスト・表・コード・例文・図・注記）ごとの部品で描く。教材の HTML は差し込まない
 */
function GrammarBlockView({ block, sectionHeading }: { block: GrammarBlock, sectionHeading: string | undefined }) {
  // default を書かないので、ブロックの種類が増えると型エラーで気付ける
  switch (block.type) {
  case "heading":
    return block.level === 2
      ? <h2 className="mt-10 text-xl leading-[1.5] font-bold text-ink" id={block.anchor}><LeadingHyphenNowrapText text={block.text} /></h2>
      : <h3 className="mt-7 text-[17px] leading-[1.6] font-bold text-ink" id={block.anchor}><LeadingHyphenNowrapText text={block.text} /></h3>
  case "paragraph":
    return <p className="mt-4 text-base leading-[1.9] text-ink"><GrammarRuns runs={block.runs} /></p>
  case "list":
    return <GrammarList className="mt-4 space-y-1.5 pl-6 text-base leading-[1.9] text-ink" items={block.items} ordered={block.ordered} />
  case "table":
    return <GrammarTable header={block.header} rows={block.rows} sectionHeading={sectionHeading} />
  case "code":
    return (
      <div className="relative mt-5">
        <HorizontalScrollArea frameClassName={CODE_FRAME_CLASS} ground="canvas" label={formatScrollRegionLabel("コード", [block.lang ?? ""])}>
          <pre className={`p-4 ${FRAMED_CODE_CLASS}`}><code>{block.text}</code></pre>
        </HorizontalScrollArea>
        {/* 右端の淡い地に隠れないよう、枠の後に置いて上に描く */}
        {block.lang && <span className="absolute top-2 right-3 font-code text-[11px] text-fg-faint">{block.lang}</span>}
      </div>
    )
  case "example":
    return <GrammarExampleCard example={block.example} />
  case "figure":
    return block.figure.kind === "sentence_diagram"
      ? <SentenceDiagram figure={block.figure} />
      : (
        <figure className="my-8">
          {/* 挿絵は SVG があり、画像の最適化は SVG を受けない設定なので、最適化せずにそのまま出す */}
          <Image unoptimized alt={block.figure.alt} className="mx-auto h-auto max-w-full" height={block.figure.height} src={block.figure.src} width={block.figure.width} />
          {block.figure.caption_ja && <figcaption className="mt-3 text-sm leading-[1.8] text-ink"><LeadingHyphenNowrapText text={block.figure.caption_ja} /></figcaption>}
        </figure>
      )
  case "note":
    return <GrammarNote blocks={block.blocks} tone={block.tone} />
  }
}

/**
 * 文法の節の本文を、教材のブロックの順に上から描く
 */
export function GrammarBlocks({ blocks }: { blocks: GrammarBlock[] }) {
  const sectionHeadings = listSectionHeadings(blocks)
  return blocks.map((block, index) => <GrammarBlockView key={index} block={block} sectionHeading={sectionHeadings[index]} />)
}
