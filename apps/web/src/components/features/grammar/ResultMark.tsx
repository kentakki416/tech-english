/**
 * 正誤を、正誤の色の ✓ / ✕ で出す。読み上げでは記号を読ませず「正解」「不正解」と読ませる
 */
export function ResultMark({ className = "", isCorrect }: { className?: string, isCorrect: boolean }) {
  return (
    <span className={`inline-flex items-center font-ui text-sm font-bold ${isCorrect ? "text-correct" : "text-wrong"} ${className}`}>
      {/**
        * 正誤を色だけで伝えないよう、記号も出す
        */}
      <span aria-hidden>{isCorrect ? "✓" : "✕"}</span>
      <span className="sr-only">{isCorrect ? "正解" : "不正解"}</span>
    </span>
  )
}
