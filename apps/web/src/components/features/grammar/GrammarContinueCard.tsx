import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { GRAMMAR_SECTION_KIND_LABELS } from "@/features/grammar/grammar-labels"
import { formatGrammarMinutes, type GrammarContinueTarget, resolveGrammarContinueButtonLabel } from "@/features/grammar/grammar-toc"

import { GrammarKindIcon } from "./GrammarKindIcon"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

/**
 * 次に読む節（または章末テスト）の名前・種類・所要時間と、そこへ進むボタンを出すカード。まだ何も始めていない人には、最初の章を見出しにして節の名前をその下に出す
 */
export function GrammarContinueCard({ target }: { target: GrammarContinueTarget }) {
  return (
    <Panel aria-labelledby="grammar-continue-heading" className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <h2 className="text-xs font-bold text-fg-faint" id="grammar-continue-heading">{target.isStarted ? "続きから" : "最初の章"}</h2>
        {/* まだ何も始めていない人が最初に知りたいのは「どの章から始めるか」なので、節ではなく章を見出しにする */}
        <p className="mt-1 text-[17px] leading-snug font-bold text-fg"><LeadingHyphenNowrapText text={target.isStarted ? target.sectionLabel : target.chapterLabel} /></p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-muted">
          {!target.isStarted && <span className="line-clamp-1 w-full"><LeadingHyphenNowrapText text={target.sectionLabel} /></span>}
          {target.kind !== "test" && (
            <span className="inline-flex items-center gap-1">
              <GrammarKindIcon kind={target.kind} />
              {GRAMMAR_SECTION_KIND_LABELS[target.kind].long}
            </span>
          )}
          <span className="tabular-nums">{formatGrammarMinutes(target.minutes)}</span>
        </p>
      </div>
      <ButtonLink className="shrink-0" href={target.href} variant="primary">{resolveGrammarContinueButtonLabel(target)}</ButtonLink>
    </Panel>
  )
}
