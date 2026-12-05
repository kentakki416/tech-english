/**
 * 明かりの 3 つの点。左から順に灯る（ホタルが 1 匹ずつ灯る形）。色は文字の色（currentColor）で、灯ったときの光も同じ色
 */
export function LightDots({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 gap-1 ${className}`}>
      <span className="loading-wait-dot size-1.5 rounded-full bg-current" />
      <span className="loading-wait-dot size-1.5 rounded-full bg-current" />
      <span className="loading-wait-dot size-1.5 rounded-full bg-current" />
    </span>
  )
}
