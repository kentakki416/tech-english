import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

/**
 * 設問の解説と、本文の根拠があれば「本文の根拠を見る」ボタンを表示する。ボタンを押すと evidence.onShow を呼び、
 * 本文でその設問の根拠を表示している間（evidence.isShowing）は「本文で根拠を表示中」として押した状態で表示する
 */
export function QuestionExplanation({
  className,
  evidence,
  explanation,
}: {
  className?: string
  /**
   * 本文に根拠が見つからない設問は null（ボタンを出さない）
   */
  evidence: { isShowing: boolean, onShow: () => void } | null
  explanation: string
}) {
  return (
    <div className={className}>
      {/* 和文は 1 行が 45 字を超えると読みにくいので、広い幅でも 40 字で折り返す */}
      <p className="max-w-[40em] text-[14px] leading-[1.85] text-fg"><PassageInlineText text={explanation} /></p>
      {evidence !== null && (
        <button
          aria-pressed={evidence.isShowing}
          className={`mt-3 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS} ${
            evidence.isShowing ? "border-primary/60 bg-primary-wash text-primary" : "border-line-strong text-fg-muted hover:text-fg"
          }`}
          onClick={evidence.onShow}
          type="button"
        >
          <span aria-hidden className="size-1.5 rounded-full bg-current" />
          {evidence.isShowing ? "本文で根拠を表示中" : "本文の根拠を見る"}
        </button>
      )}
    </div>
  )
}
