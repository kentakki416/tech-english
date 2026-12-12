import "server-only"

import { AD_SLOT_CONTAINER_CLASS } from "@/components/features/ad/ad-slot-container-class-name"
import { AdSlot } from "@/components/features/ad/AdSlot"
import { loadSectionLearnerState } from "@/features/grammar/load-section-learner"

/**
 * 文法の節の頁の末尾の広告の枠（grammar_chapter_end）。api が今のプランで問題に鍵をかけると返した章（locked_chapter_keys）では、何も描かない
 */
export async function GrammarSectionAdSlot({ chapterKey, sectionKey }: { chapterKey: string, sectionKey: string }) {
  const learner = await loadSectionLearnerState(sectionKey)
  /**
   * 鍵の章は確認問題の場所に Pro の案内が出るので、同じ頁に広告の枠を重ねない
   */
  if (learner.status === "signed_in" && learner.progress.locked_chapter_keys.includes(chapterKey)) return null

  /**
   * 「次の節へ」の押し間違いを招かないよう、前後の節へのリンクとの間を広く空ける
   */
  return (
    <div className={`mt-12 ${AD_SLOT_CONTAINER_CLASS}`}>
      <AdSlot placement="grammar_chapter_end" />
    </div>
  )
}
