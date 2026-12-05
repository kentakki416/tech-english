import { GRAMMAR_CHAPTER_STATE_LABELS } from "@/features/grammar/grammar-labels"
import type { GrammarChapterState } from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"

const STATE_CLASS: Record<GrammarChapterState, string> = defineClassNames({
  completed: "bg-primary text-on-primary",
  in_progress: "border border-select text-select",
  not_started: "border border-line-strong text-fg-faint",
})

/**
 * 色だけで伝えないよう、状態の名前を必ず出し、完了には ✓ も付ける
 */
export function GrammarStateBadge({ state }: { state: GrammarChapterState }) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-bold ${STATE_CLASS[state]}`}>
      {state === "completed" && <span aria-hidden>✓</span>}
      {GRAMMAR_CHAPTER_STATE_LABELS[state]}
    </span>
  )
}
