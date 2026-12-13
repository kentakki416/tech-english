import type { AttemptQuestion } from "@repo/api-schema"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

/**
 * 設問の番号のボタンを並べる。今の設問を目立たせ、回答済み（answers に設問 ID がある）の設問には下に印を付け、押すと番号の添字で onMove を呼ぶ
 */
export function QuestionTabs({
  answers,
  currentIndex,
  questions,
  onMove,
}: {
  answers: Record<number, number>
  currentIndex: number
  questions: AttemptQuestion[]
  onMove: (index: number) => void
}) {
  return questions.map((listedQuestion, index) => {
    const isAnswered = answers[listedQuestion.id] !== undefined
    return (
      <button
        key={listedQuestion.id}
        aria-current={index === currentIndex ? "step" : undefined}
        aria-label={`Q${index + 1}${isAnswered ? "（回答済み）" : ""}`}
        className={`grid h-8 w-11 place-items-center rounded-md text-sm tabular-nums transition-colors ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS} ${
          index === currentIndex ? "bg-raised text-fg ring-1 ring-line-strong" : "text-fg-muted hover:bg-raised hover:text-fg"
        }`}
        onClick={() => onMove(index)}
        type="button"
      >
        {index + 1}
        <span aria-hidden className={`absolute bottom-1 size-1 rounded-full ${isAnswered ? "bg-select" : "bg-transparent"}`} />
      </button>
    )
  })
}
