export type StreakRescueCount = {
  available: number
  max: number
}

/**
 * 救済の残りを藤色の菱形で示す（使える分は塗り、使った分は枠だけ）。黄緑は「学んだ」の色なので使わない。
 * 読み上げは置く側が数で伝える
 */
export function RescuePips({ available, max }: StreakRescueCount) {
  if (max === 0) return null
  return (
    <span aria-hidden className="inline-flex items-center gap-1">
      {Array.from({ length: max }, (_, index) => (
        <span
          key={index}
          className={`size-1.5 shrink-0 rotate-45 rounded-[1px] ${index < available ? "bg-select" : "border border-select"}`}
        />
      ))}
    </span>
  )
}
