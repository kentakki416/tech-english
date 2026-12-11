import { GRAMMAR_CHAPTER_STATE_LABELS } from "@/features/grammar/grammar-labels"
import type { GrammarChapterState } from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"

const STATE_CLASS: Record<GrammarChapterState, string> = defineClassNames({
  completed: "bg-primary text-on-primary",
  in_progress: "border border-select text-select",
  not_started: "border border-line-strong text-fg-faint",
})

/**
 * 章・節の状態（未着手・途中・完了）の札を、状態ごとの色と状態の名前で出す。完了には ✓ も付ける
 */
export function GrammarStateBadge({ state }: { state: GrammarChapterState }) {
  /**
   * 色だけで伝えないよう、状態の名前を必ず出す
   */
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-bold ${STATE_CLASS[state]}`}>
      {state === "completed" && <span aria-hidden>✓</span>}
      {GRAMMAR_CHAPTER_STATE_LABELS[state]}
    </span>
  )
}
