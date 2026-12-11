import { NAV_ICON_PATHS, SECTION_PRACTICE_ICON_PATH } from "@/components/features/navigation/nav-icon-paths"
import type { GrammarSectionKind } from "@/features/grammar/grammar-labels"

const ICON_PATHS: Record<GrammarSectionKind, string> = {
  practice: SECTION_PRACTICE_ICON_PATH,
  read: NAV_ICON_PATHS.grammar,
}

/**
 * 節の種類（読む / 解く）のアイコンを描く。読み上げからは外す
 */
export function GrammarKindIcon({ kind }: { kind: GrammarSectionKind }) {
  return (
    <svg aria-hidden className="size-4 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d={ICON_PATHS[kind]} />
    </svg>
  )
}
