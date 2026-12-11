import { defineClassNames } from "@/libs/class-names"

import { DIFFICULTY_LABELS, DIFFICULTY_ORDER, type PassageDifficulty } from "./labels"

const LEVEL_BAR_CLASS: Record<PassageDifficulty, string> = defineClassNames({
  1: "bg-level-easy",
  2: "bg-level-normal",
  3: "bg-level-hard",
})

/**
 * 問題の難しさを、高さの違う 3 本の棒のうち level 本までを色付けしたメーターと、名前（Easy・Normal・Hard）で表示する。showLabel が false なら名前は読み上げにだけ出す
 */
export function DifficultyMeter({ level, showLabel = true }: { level: PassageDifficulty, showLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-fg-muted">
      <span aria-hidden className="flex items-end gap-0.5">
        {DIFFICULTY_ORDER.map(step => (
          <span
            className={`w-1 rounded-sm ${step <= level ? LEVEL_BAR_CLASS[level] : "bg-line-strong"}`}
            key={step}
            style={{ height: `${6 + step * 3}px` }}
          />
        ))}
      </span>
      {showLabel ? DIFFICULTY_LABELS[level] : <span className="sr-only">{DIFFICULTY_LABELS[level]}</span>}
    </span>
  )
}
