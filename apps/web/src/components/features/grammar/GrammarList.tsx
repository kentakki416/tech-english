import type { GrammarRun } from "@repo/api-schema"

import { GrammarRuns } from "./GrammarRuns"

/**
 * 教材のリストを、ordered なら番号付き、そうでなければ黒丸の箇条書きで描く。className には余白・文字の大きさだけを渡す（黒丸と番号の印はここで決める）
 */
export function GrammarList({ className, items, ordered }: { className: string, items: GrammarRun[][], ordered: boolean }) {
  const List = ordered ? "ol" : "ul"
  return (
    <List className={`${ordered ? "list-decimal" : "list-disc"} ${className}`}>
      {items.map((runs, index) => <li key={index}><GrammarRuns runs={runs} /></li>)}
    </List>
  )
}
