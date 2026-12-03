import { XP_RULES } from "../const/xp"
import type { XpAward, XpBreakdownItem, XpSourceCounts } from "../types/xp"

const sumXpBreakdown = (breakdown: XpBreakdownItem[]): XpAward => ({
  breakdown,
  earned: breakdown.reduce((sum, item) => sum + item.amount, 0),
})

export const createEmptyXpAward = (): XpAward => sumXpBreakdown([])

/**
 * 正解が 0 問なら正解の内訳を出さない
 */
export const calculateReadingAttemptXp = ({
  correctCount,
  isFirstSubmission,
}: {
  correctCount: number
  isFirstSubmission: boolean
}): XpAward => {
  const rule = isFirstSubmission ? XP_RULES.readingFirstSubmission : XP_RULES.readingRepeatSubmission
  const breakdown: XpBreakdownItem[] = [
    {
      amount: rule.base,
      count: 1,
      kind: isFirstSubmission ? "reading_first_submission" : "reading_repeat_submission",
    },
  ]
  if (correctCount > 0) {
    breakdown.push({ amount: correctCount * rule.perCorrectAnswer, count: correctCount, kind: "reading_correct_answers" })
  }
  return sumXpBreakdown(breakdown)
}

export const calculateVocabularyReviewXp = (): XpAward =>
  sumXpBreakdown([{ amount: XP_RULES.vocabularyReview, count: 1, kind: "vocabulary_review" }])

export const calculateUnitCompletionXp = (): XpAward =>
  sumXpBreakdown([{ amount: XP_RULES.unitCompleted, count: 1, kind: "unit_completed" }])

/**
 * 内訳は渡した順につなぐ
 */
export const mergeXpAwards = (awards: readonly XpAward[]): XpAward =>
  sumXpBreakdown(awards.flatMap((award) => award.breakdown))

export const calculateXpTotal = (counts: XpSourceCounts): number =>
  counts.readingFirstSubmissions.submissionCount * XP_RULES.readingFirstSubmission.base
  + counts.readingFirstSubmissions.correctCount * XP_RULES.readingFirstSubmission.perCorrectAnswer
  + counts.readingRepeatSubmissions.submissionCount * XP_RULES.readingRepeatSubmission.base
  + counts.readingRepeatSubmissions.correctCount * XP_RULES.readingRepeatSubmission.perCorrectAnswer
  + counts.vocabularyReviewCount * XP_RULES.vocabularyReview
  + counts.completedUnitCount * XP_RULES.unitCompleted
