import { Panel } from "@/components/ui/Panel"

/**
 * ログインしていないときの確認問題の区画で、見出しと問題の数（「n 問」）だけを出す
 */
export function GrammarExerciseSlot({ exerciseCount }: { exerciseCount: number }) {
  return (
    <Panel aria-labelledby="exercises-heading" className="mt-8 scroll-mt-24" id="exercises">
      <h2 className="text-lg font-bold text-fg" id="exercises-heading">確認問題</h2>
      <p className="mt-1 text-sm text-fg-muted">{exerciseCount} 問</p>
    </Panel>
  )
}
