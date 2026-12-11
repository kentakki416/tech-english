import type { GetGrammarCatalogResponse, GrammarChapter } from "@repo/api-schema"

import { buildGrammarSectionStateMap } from "@/features/grammar/grammar-toc"
import { loadSectionLearnerState } from "@/features/grammar/load-section-learner"

import { GrammarToc } from "./GrammarToc"

/**
 * 開いている章の目次を、ログインしていれば自分の進み（節の完了・途中の印）を付けて出す。ログインしていないときと、進みを読めなかったときは印なしで出す
 */
export async function GrammarProgressToc({ catalog, chapter, currentKey }: { catalog: GetGrammarCatalogResponse, chapter: GrammarChapter, currentKey: string }) {
  const learnerState = await loadSectionLearnerState(currentKey)
  return (
    <GrammarToc
      catalog={catalog}
      chapter={chapter}
      currentKey={currentKey}
      sectionStates={learnerState.status === "signed_in" ? buildGrammarSectionStateMap(learnerState.progress) : undefined}
    />
  )
}
