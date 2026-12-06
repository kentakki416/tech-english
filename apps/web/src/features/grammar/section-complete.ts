import { type LumiReactionContent, resolveCompletionMotion } from "@/features/learning-reward/completion-reaction"
import { BOARD_HREF, type ResultLink } from "@/features/learning-reward/path-progress"

import { findGrammarTestProgress, type GrammarProgress, type GrammarSectionPosition, resolveAdjacentGrammarPages } from "./grammar-toc"

export type NextUp = {
  label: string
  minutes: number
}

export type SectionNextStep = {
  /**
   * 不合格の採点も含む
   */
  isGradedTest: boolean
  link: ResultLink
  nextUp: NextUp
}

export type SectionCompleteActions = {
  nextUp: NextUp | null
  primary: ResultLink
  secondary: ResultLink[]
}

/**
 * 章の最後の節の次は章末テスト
 */
export const resolveSectionNextStep = (position: GrammarSectionPosition, progress: GrammarProgress): SectionNextStep => {
  const { chapter, sectionIndex } = position
  const nextSection = chapter.sections[sectionIndex + 1]
  const { next } = resolveAdjacentGrammarPages(position)
  return {
    isGradedTest: !nextSection && findGrammarTestProgress(progress, chapter.key) !== null,
    link: { href: next.href, label: nextSection ? "次の節へ" : "章末テストへ" },
    nextUp: { label: next.label, minutes: nextSection ? nextSection.minutes : chapter.test.minutes },
  }
}

export const resolveGrammarSectionReaction = ({
  exerciseCount,
  firstCorrectCount,
  isFirstCompletion,
  sectionLabel,
}: {
  exerciseCount: number
  firstCorrectCount: number
  isFirstCompletion: boolean
  sectionLabel: string
}): LumiReactionContent => {
  const heading = isFirstCompletion ? `${sectionLabel} を完了しました` : "この節はもう完了しています"
  const motion = resolveCompletionMotion({ correctCount: firstCorrectCount, totalCount: exerciseCount })
  switch (motion) {
  case "celebrate":
    return { alt: "1 回目で全問正解して跳ねて喜ぶルミ", heading, message: "1 回目で全問正解です", motion }
  case "cheer":
    return { alt: "よく身に付いて跳ねて喜ぶルミ", heading, message: "よく身に付いています", motion }
  case "encourage":
    return { alt: "うなずいて手を握り、励ますルミ", heading, message: "解説をもう一度読んでおきましょう", motion }
  }
}

/**
 * マスが埋まったらボードに戻るのを主にし、次の節（章末テスト）を補助に回す。
 * 採点済みの章末テストは、補助のボタンにも「次は」の一言にも出さない（受け直しの入口は章末テストの結果と章のトップにある）
 */
export const resolveSectionCompleteActions = ({
  hasCompletedTile,
  isNextGradedTest,
  next,
  nextUp,
}: {
  hasCompletedTile: boolean
  isNextGradedTest: boolean
  next: ResultLink
  nextUp: NextUp
}): SectionCompleteActions => {
  if (!hasCompletedTile) return { nextUp, primary: next, secondary: [] }
  const board = { href: BOARD_HREF, label: "ボードに戻る" }
  return isNextGradedTest ? { nextUp: null, primary: board, secondary: [] } : { nextUp, primary: board, secondary: [next] }
}

/**
 * 完了の後の描き直し（router.refresh）で取り直した累計は、この完了の XP とほかの画面で得た XP を含む確かな値なので、それを使う。
 * 描き直しの前（開いたときの値のまま）は、開いたときの累計にこの完了の XP を足す。どちらも取れなければ null（累計を出さない）
 */
export const resolveXpTotalAfterCompletion = ({
  earned,
  latestTotal,
  totalAtOpen,
}: {
  earned: number
  latestTotal: number | null
  totalAtOpen: number | null
}): number | null => {
  if (latestTotal !== null && latestTotal !== totalAtOpen) return latestTotal
  return totalAtOpen === null ? latestTotal : totalAtOpen + earned
}
