import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import type { GrammarFinishedStep } from "@/features/grammar/grammar-toc"

/**
 * 見える章をすべて終えた後も、次にやることを 1 つ出して一覧を行き止まりにしない
 */
export function GrammarFinishedCard({ step }: { step: GrammarFinishedStep }) {
  return (
    <Panel aria-labelledby="grammar-finished-heading" className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <h2 className="text-xs font-bold text-fg-faint" id="grammar-finished-heading">見える章をすべて終えました</h2>
        <p className="mt-1 text-[17px] leading-snug font-bold text-fg">{step.title}</p>
        <p className="mt-1.5 text-sm text-balance text-fg-muted tabular-nums [word-break:auto-phrase]">{step.caption}</p>
      </div>
      <ButtonLink className="shrink-0" href={step.href} variant="primary">{step.label}</ButtonLink>
    </Panel>
  )
}
