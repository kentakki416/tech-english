import { defineClassNames } from "@/libs/class-names"

type ProgressBarSize = "lg" | "md" | "sm"

const TRACK_SIZE_CLASS: Record<ProgressBarSize, string> = defineClassNames({
  lg: "h-[18px]",
  md: "h-3.5",
  sm: "h-2",
})

/**
 * md 以上は値の棒の上に光の筋を入れ、つやのある棒に見せる。sm は細すぎて筋が線にしか見えないので入れない
 */
const SHINE_CLASS = defineClassNames("after:absolute after:inset-x-[7px] after:top-[3px] after:h-[3px] after:rounded-full after:bg-[rgb(255_255_255/0.45)]")

/**
 * 0〜1 の外の値は 0 か 100 に収める。数でない値（0 件で割った NaN など）と無限大は 0 にする
 */
const convertProgressToPercent = (value: number): number =>
  Math.round(Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 1) * 100)

export function ProgressBar({
  className = "",
  label,
  size = "md",
  value,
}: {
  /**
   * 外側の余白（margin）・幅のクラスだけを渡す
   */
  className?: string
  /**
   * 読み上げの名前（「今週の目標」など）
   */
  label: string
  size?: ProgressBarSize
  /**
   * 0〜1
   */
  value: number
}) {
  const percent = convertProgressToPercent(value)
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={percent}
      className={`relative overflow-hidden rounded-full bg-raised shadow-[inset_0_2px_3px_rgb(0_0_0/0.35)] ${TRACK_SIZE_CLASS[size]} ${className}`}
      role="progressbar"
    >
      <span
        className={`absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-[600ms] ease-out-soft motion-reduce:transition-none ${size === "sm" ? "" : SHINE_CLASS}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}

export const forTesting = {
  convertProgressToPercent,
}
