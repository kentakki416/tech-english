import "server-only"

import { AdSlot } from "@/components/features/ad/AdSlot"
import { loadSectionLearnerState } from "@/features/grammar/load-section-learner"

import { GrammarSectionAdFrame } from "./GrammarSectionAdFrame"

/**
 * 文法の節の頁の末尾の広告の枠（grammar_chapter_end）。ログインしていないときと、api が今のプランで問題に鍵をかけると返した章（locked_chapter_keys）では、何も描かない。
 * 確認問題を解いている間は出さない
 */
export async function GrammarSectionAdSlot({ chapterKey, sectionKey }: { chapterKey: string, sectionKey: string }) {
  const learner = await loadSectionLearnerState(sectionKey)
  /**
   * ログインしていない人にはプランが無く、AdSlot がプランを取りに行っても 401 になるだけなので、呼ばない
   */
  if (learner.status === "signed_out") return null
  /**
   * 鍵の章は確認問題の場所に Pro の案内が出るので、同じ頁に広告の枠を重ねない
   */
  if (learner.status === "signed_in" && learner.progress.locked_chapter_keys.includes(chapterKey)) return null

  return (
    <GrammarSectionAdFrame isSolvingAtOpen={learner.status === "signed_in" && learner.sectionProgress.completed_at === null}>
      <AdSlot placement="grammar_chapter_end" />
    </GrammarSectionAdFrame>
  )
}
