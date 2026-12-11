import type { GrammarNoteBlock } from "@repo/api-schema"

import { defineClassNames } from "@/libs/class-names"

import { GrammarList } from "./GrammarList"
import { GrammarRuns } from "./GrammarRuns"

type GrammarNoteTone = GrammarNoteBlock["tone"]

const NOTE_CLASS: Record<GrammarNoteTone, string> = defineClassNames({
  pitfall: "border-wrong-deep bg-wrong/8",
  tip: "border-primary-deep bg-marker/50",
})

const NOTE_TITLE: Record<GrammarNoteTone, string> = {
  pitfall: "気をつけること",
  tip: "ポイント",
}

/**
 * 「気をつけること」の見出しに付ける注意の三角のアイコンを描く。読み上げからは外す
 */
function WarningIcon() {
  return (
    <svg aria-hidden className="size-4 shrink-0 text-wrong-deep" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.2v.1" />
    </svg>
  )
}

/**
 * 教材の注記（ポイント・気をつけること）を左に線の付いた枠で出す。見出しに種類の名前（気をつけることには注意のアイコンも）を出し、中の段落とリストを描く
 */
export function GrammarNote({ blocks, tone }: Pick<GrammarNoteBlock, "blocks" | "tone">) {
  return (
    <div aria-label={NOTE_TITLE[tone]} className={`my-6 rounded-r-control border-l-4 px-4 py-3 ${NOTE_CLASS[tone]}`} role="note">
      <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
        {tone === "pitfall" && <WarningIcon />}
        {NOTE_TITLE[tone]}
      </p>
      {blocks.map((block, index) =>
        block.type === "paragraph" ? (
          <p key={index} className="mt-1.5 text-[15px] leading-[1.85] text-ink"><GrammarRuns runs={block.runs} /></p>
        ) : (
          <GrammarList key={index} className="mt-1.5 space-y-1 pl-5 text-[15px] leading-[1.85] text-ink" items={block.items} ordered={block.ordered} />
        ),
      )}
    </div>
  )
}
