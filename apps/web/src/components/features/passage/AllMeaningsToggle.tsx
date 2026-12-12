import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { defineClassNames } from "@/libs/class-names"

const TONE_CLASS = defineClassNames({
  paper: "text-ink-muted hover:bg-paper-edge/60 hover:text-ink",
  screen: "text-fg-muted hover:text-fg",
})

/**
 * 英和辞書の短い意味と全部の語義を切り替えるボタン。全部の語義を出している間は「短い意味に戻す」にする。
 * tone は置く地（paper は単語帳の紙のカード、screen は画面の地や単語のカード）
 */
export function AllMeaningsToggle({
  className = "",
  controlsId,
  isExpanded,
  tone,
  onClick,
}: {
  className?: string
  /**
   * 全部の語義の要素の id
   */
  controlsId: string
  isExpanded: boolean
  tone: keyof typeof TONE_CLASS
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void
}) {
  return (
    <button
      aria-controls={controlsId}
      aria-expanded={isExpanded}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] transition-colors ${TONE_CLASS[tone]} ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS} ${className}`}
      type="button"
      onClick={onClick}
    >
      {isExpanded ? "短い意味に戻す" : "全部の意味"}
      <svg aria-hidden className={`size-3 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>
  )
}
