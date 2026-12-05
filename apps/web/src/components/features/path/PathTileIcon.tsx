import { NAV_ICON_PATHS } from "@/components/features/navigation/nav-icon-paths"
import type { PathTileIconName } from "@/features/path/path-labels"

/**
 * 解く節の鉛筆。デザインの section-practice.svg から丸めずに写す
 */
const PRACTICE_ICON_PATH = "M16.5 3.5a2.83 2.83 0 0 1 4 4L10 18l-6.5 2.5L6 14zM14.5 5.5l4 4M6 14l4 4"

const ICON_PATHS: Record<Exclude<PathTileIconName, "reward">, string> = {
  check: "m5 12.5 4.5 4.5L19 7.5",
  grammar: NAV_ICON_PATHS.grammar,
  practice: PRACTICE_ICON_PATH,
  star: "m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z",
}

/**
 * 線の太さはナビのアイコンと同じ 2 にし、同じ形がナビとマスで違う太さに見えないようにする（✓ だけは太く 3）。
 * ユニットの最後（reward）はアイコンの代わりに蛍籠の絵を置くので、何も描かない
 */
export function PathTileIcon({ className = "", name }: { className?: string, name: PathTileIconName }) {
  if (name === "reward") return null
  return (
    <svg
      aria-hidden
      className={`relative size-[30px] ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={name === "check" ? 3 : 2}
      viewBox="0 0 24 24"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
