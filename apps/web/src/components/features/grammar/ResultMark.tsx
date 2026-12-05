/**
 * 正誤を色だけで伝えないための ✓ / ✕。読み上げは「正解」「不正解」
 */
export function ResultMark({ className = "", isCorrect }: { className?: string, isCorrect: boolean }) {
  return (
    <span className={`inline-flex items-center font-ui text-sm font-bold ${isCorrect ? "text-correct" : "text-wrong"} ${className}`}>
      <span aria-hidden>{isCorrect ? "✓" : "✕"}</span>
      <span className="sr-only">{isCorrect ? "正解" : "不正解"}</span>
    </span>
  )
}
