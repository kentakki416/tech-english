import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import type { GrammarStepAfterAllChapters } from "@/features/grammar/grammar-toc"

/**
 * 見える章をすべて終えた後も文法の章の一覧を行き止まりにしないためのカード。次にやること（step）の名前と説明を出し、ボタンでその行き先へ進ませる
 */
export function GrammarAllChaptersFinishedCard({ step }: { step: GrammarStepAfterAllChapters }) {
  return (
    <Panel aria-labelledby="grammar-all-chapters-finished-heading" className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <h2 className="text-xs font-bold text-fg-faint" id="grammar-all-chapters-finished-heading">見える章をすべて終えました</h2>
        <p className="mt-1 text-[17px] leading-snug font-bold text-fg">{step.title}</p>
        <p className="mt-1.5 text-sm text-balance text-fg-muted tabular-nums [word-break:auto-phrase]">{step.caption}</p>
      </div>
      <ButtonLink className="shrink-0" href={step.href} variant="primary">{step.label}</ButtonLink>
    </Panel>
  )
}
