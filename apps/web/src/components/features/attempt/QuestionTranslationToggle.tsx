import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

/**
 * 設問の和訳を出し入れする「訳」のボタン。見た目は段落の「訳」と同じで、押すと onToggle を呼び、和訳を出している間は押した状態で表示する
 */
export function QuestionTranslationToggle({
  isTranslated,
  onToggle,
}: {
  isTranslated: boolean
  onToggle: () => void
}) {
  /**
   * 段落の「訳」と違い、ホバーしなくても常に出す。設問は 1 つずつしか見えず、置き場所を探させないため
   */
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
