import type { GetGrammarCatalogResponse, GrammarChapter } from "@repo/api-schema"

import { buildGrammarSectionStateMap } from "@/features/grammar/grammar-toc"
import { loadSectionLearnerState } from "@/features/grammar/load-section-learner"

import { GrammarToc } from "./GrammarToc"

/**
 * 進みを読めなかったときは印なしで出す
 */
export async function GrammarProgressToc({ catalog, chapter, currentKey }: { catalog: GetGrammarCatalogResponse, chapter: GrammarChapter, currentKey: string }) {
  const learner = await loadSectionLearnerState(currentKey)
  return (
    <GrammarToc
      catalog={catalog}
      chapter={chapter}
      currentKey={currentKey}
      sectionStates={learner.status === "signed_in" ? buildGrammarSectionStateMap(learner.progress) : undefined}
    />
  )
}
