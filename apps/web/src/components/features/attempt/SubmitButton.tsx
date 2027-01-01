import { Button } from "@/components/ui/Button"
import type { ButtonSize } from "@/components/ui/button-class-name"

/**
 * 解答の「提出する」ボタン。押すと押したボタンの要素を渡して onSubmit を呼ぶ。isNudged のときは 1 回はねて周りに光を灯し、灯したままにする。提出中は送信中の文言にして押せなくする
 */
export function SubmitButton({
  isBlock = false,
  isNudged,
  isSubmitting,
  size,
  onSubmit,
}: {
  isBlock?: boolean
  isNudged: boolean
  isSubmitting: boolean
  size?: ButtonSize
  onSubmit: (submitButton: HTMLButtonElement) => void
}) {
  return (
    <span className={`relative flex ${isNudged ? "motion-safe:animate-submit-hop" : ""}`}>
      {/* 動かすのを不透明度だけにするため、光はボタンの box-shadow（厚みと床の影）に足さず、後ろに重ねた層に付ける */}
      {isNudged && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-control shadow-glow-primary-sm motion-safe:animate-submit-glow" />}
      <Button isBlock={isBlock} isBusy={isSubmitting} size={size} onClick={event => onSubmit(event.currentTarget)}>
        {isSubmitting ? "提出しています…" : "提出する"}
      </Button>
    </span>
  )
}
