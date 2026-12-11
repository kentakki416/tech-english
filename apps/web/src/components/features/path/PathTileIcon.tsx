import { NAV_ICON_PATHS, SECTION_PRACTICE_ICON_PATH } from "@/components/features/navigation/nav-icon-paths"
import type { PathTileIconName } from "@/features/path/path-labels"

const ICON_PATHS: Record<Exclude<PathTileIconName, "reward">, string> = {
  check: "m5 12.5 4.5 4.5L19 7.5",
  grammar: NAV_ICON_PATHS.grammar,
  practice: SECTION_PRACTICE_ICON_PATH,
  star: "m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z",
}

/**
 * マスのアイコン（文法・練習・星・✓）を線の SVG で描く。reward（ユニットの最後）は何も描かない
 */
export function PathTileIcon({ className = "", name }: { className?: string, name: PathTileIconName }) {
  /**
   * ユニットの最後は、アイコンの代わりに蛍籠の絵を置くので描かない
   */
  if (name === "reward") return null
  /**
   * 線の太さはナビのアイコンと同じ 2 にし、同じ形がナビとマスで違う太さに見えないようにする（✓ だけは太く 3）
   */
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
