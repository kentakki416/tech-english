import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

/**
 * 設問の「訳」。見た目は段落の「訳」と同じで、段落と違いホバーしなくても常に出す（設問は 1 つずつしか見えず、置き場所を探させないため）
 */
export function QuestionTranslationToggle({
  isTranslated,
  onToggle,
}: {
  isTranslated: boolean
  onToggle: () => void
}) {
  return (
    <button
      aria-label={isTranslated ? "設問の和訳を隠す" : "設問の和訳を表示"}
      aria-pressed={isTranslated}
      className={`shrink-0 rounded border px-1.5 py-0.5 font-ui text-[11px] transition-colors ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS} ${
        isTranslated ? "border-primary/50 bg-primary-wash text-primary" : "border-line-strong text-fg-muted hover:text-fg"
      }`}
      onClick={onToggle}
      type="button"
    >
      訳
    </button>
  )
}
