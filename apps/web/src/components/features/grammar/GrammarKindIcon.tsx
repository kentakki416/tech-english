import type { GrammarSectionKind } from "@/features/grammar/grammar-labels"

/**
 * 仮の線画。デザイナの絵に差し替えるときはパスだけを替える
 */
const ICON_PATHS: Record<GrammarSectionKind, string> = {
  practice: "M14.5 5.5l4 4M4 20l1.2-4.8L15.6 4.8a1.6 1.6 0 0 1 2.3 0l1.3 1.3a1.6 1.6 0 0 1 0 2.3L8.8 18.8z",
  read: "M12 6.5C10.4 5 8 4.5 4 4.5v14c4 0 6.4.5 8 2 1.6-1.5 4-2 8-2v-14c-4 0-6.4.5-8 2zM12 6.5v14",
}

export function GrammarKindIcon({ kind }: { kind: GrammarSectionKind }) {
  return (
    <svg aria-hidden className="size-4 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d={ICON_PATHS[kind]} />
    </svg>
  )
}
