import { type LumiReactionContent, resolveCompletionMotion } from "@/features/learning-reward/completion-reaction"
import { BOARD_HREF, type ResultLink } from "@/features/learning-reward/path-progress"

import { formatGrammarMinutes, type GrammarSectionPosition, resolveAdjacentGrammarPages } from "./grammar-toc"

export type NextUp = {
  label: string
  minutes: number
}

export type SectionNextStep = {
  link: ResultLink
  nextUp: NextUp
}

export type SectionCompleteActions = {
  primary: ResultLink
  secondary: ResultLink[]
}

/**
 * 章の最後の節の次は章末テスト
 */
export const resolveSectionNextStep = (position: GrammarSectionPosition): SectionNextStep => {
  const { chapter, sectionIndex } = position
  const nextSection = chapter.sections[sectionIndex + 1]
  const { next } = resolveAdjacentGrammarPages(position)
  return {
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

export const describeNextUp = ({ label, minutes }: NextUp): string => `次は ${label}（${formatGrammarMinutes(minutes)}）`

/**
 * マスが埋まったらボードに戻るのを主にし、次の節（章末テスト）を補助に回す
 */
export const resolveSectionCompleteActions = ({
  hasCompletedTile,
  next,
}: {
  hasCompletedTile: boolean
  next: ResultLink
}): SectionCompleteActions =>
  hasCompletedTile
    ? { primary: { href: BOARD_HREF, label: "ボードに戻る" }, secondary: [next] }
    : { primary: next, secondary: [] }
