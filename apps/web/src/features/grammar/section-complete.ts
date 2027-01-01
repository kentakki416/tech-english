import { type LumiReactionContent, resolveCompletionMotion } from "@/features/learning-reward/completion-reaction"
import { BOARD_HREF, type ResultLink } from "@/features/learning-reward/path-progress"
import { PAGE_TRANSITION_TYPES, type PageTransitionType } from "@/libs/page-transition"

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
  primary: ResultLink & {
    /**
     * 移るときの頁の切り替えの動きの種類。無ければ切り替わるだけ
     */
    pageTransition?: PageTransitionType
  }
  secondary: ResultLink[]
}

/**
 * 文法の節を完了した後の次の行き先を決める。章の次の節があれば「次の節へ」、章の最後の節なら「章末テストへ」のリンクと、
 * 次の節・章末テストの名前と所要時間を返す。次が章末テストで、採点したことがあれば isGradedTest を true にする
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

/**
 * 文法の節を完了した後の画面に出す、ルミの動き・見出し・ひとこと・画像の代わりの文を、1 回目で正解した問題の数で決める。
 * 見出しは、初めての完了か、もう完了していた節かで変える
 */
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
 * 文法の節の完了の画面のボタンを決める。学習パスのマスが埋まっていなければ次の節（章末テスト）を主にし、
 * 埋まっていればボードに戻るのを主にして次の節を補助に回す（次が採点済みの章末テストなら、補助のボタンにも「次は」の一言にも出さない）。
 * ボードに戻るボタンには、節の頁から引いてボードへ戻る切り替えの動き（PAGE_TRANSITION_TYPES.boardReturn）を付ける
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
  const boardLink = { href: BOARD_HREF, label: "ボードに戻る", pageTransition: PAGE_TRANSITION_TYPES.boardReturn }
  // 採点済みの章末テストの受け直しの入口は、章末テストの結果と章のトップにある
  return isNextGradedTest ? { nextUp: null, primary: boardLink, secondary: [] } : { nextUp, primary: boardLink, secondary: [next] }
}

/**
 * 文法の節を完了した後に出す XP の累計を決める。描き直しで取り直した累計（latestTotal）が開いたときの累計と違えばそれを返し、
 * 同じ（まだ描き直していない）なら開いたときの累計にこの完了の XP を足して返す。どちらも無ければ null（累計を出さない）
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
  // 完了の後の描き直し（router.refresh）で取り直した累計は、この完了の XP とほかの画面で得た XP を含む確かな値なので、そのまま使う
  if (latestTotal !== null && latestTotal !== totalAtOpen) return latestTotal
  return totalAtOpen === null ? latestTotal : totalAtOpen + earned
}
