import { XP_RULES } from "../const/xp"
import type { XpAward, XpBreakdownItem, XpSourceCounts } from "../types/xp"

const buildXpAward = (breakdown: XpBreakdownItem[]): XpAward => ({
  breakdown,
  earned: breakdown.reduce((sum, item) => sum + item.amount, 0),
})

export const createEmptyXpAward = (): XpAward => buildXpAward([])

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
  return buildXpAward(breakdown)
}

/**
 * 正解が 0 問なら正解の内訳を出さない
 */
export const calculateGrammarSectionXp = ({ firstCorrectCount }: { firstCorrectCount: number }): XpAward => {
  const rule = XP_RULES.grammarSectionCompleted
  const breakdown: XpBreakdownItem[] = [{ amount: rule.base, count: 1, kind: "grammar_section_completed" }]
  if (firstCorrectCount > 0) {
    breakdown.push({ amount: firstCorrectCount * rule.perCorrectAnswer, count: firstCorrectCount, kind: "grammar_section_correct_answers" })
  }
  return buildXpAward(breakdown)
}

/**
 * 正解の内訳は、それより前の最高点を上回った問題の数だけ（下回る・同じなら出さない）
 */
export const calculateGrammarTestSubmissionXp = ({
  correctCount,
  isFirstSubmission,
  previousBestCorrectCount,
}: {
  correctCount: number
  isFirstSubmission: boolean
  previousBestCorrectCount: number | null
}): XpAward => {
  const rule = XP_RULES.grammarTestCompleted
  const gainedCorrectCount = Math.max(correctCount - (previousBestCorrectCount ?? 0), 0)
  const breakdown: XpBreakdownItem[] = []
  if (isFirstSubmission) {
    breakdown.push({ amount: rule.base, count: 1, kind: "grammar_test_completed" })
  }
  if (gainedCorrectCount > 0) {
    breakdown.push({ amount: gainedCorrectCount * rule.perCorrectAnswer, count: gainedCorrectCount, kind: "grammar_test_correct_answers" })
  }
  return buildXpAward(breakdown)
}

export const calculateVocabularyReviewXp = (): XpAward =>
  buildXpAward([{ amount: XP_RULES.vocabularyReview, count: 1, kind: "vocabulary_review" }])

export const calculateUnitCompletionXp = (): XpAward =>
  buildXpAward([{ amount: XP_RULES.unitCompleted, count: 1, kind: "unit_completed" }])

/**
 * 内訳は渡した順につなぐ
 */
export const mergeXpAwards = (awards: readonly XpAward[]): XpAward =>
  buildXpAward(awards.flatMap((award) => award.breakdown))

export const calculateXpTotal = (counts: XpSourceCounts): number =>
  counts.readingFirstSubmissions.submissionCount * XP_RULES.readingFirstSubmission.base
  + counts.readingFirstSubmissions.correctCount * XP_RULES.readingFirstSubmission.perCorrectAnswer
  + counts.readingRepeatSubmissions.submissionCount * XP_RULES.readingRepeatSubmission.base
  + counts.readingRepeatSubmissions.correctCount * XP_RULES.readingRepeatSubmission.perCorrectAnswer
  + counts.vocabularyReviewCount * XP_RULES.vocabularyReview
  + counts.completedUnitCount * XP_RULES.unitCompleted
  + counts.grammarSections.completedCount * XP_RULES.grammarSectionCompleted.base
  + counts.grammarSections.firstCorrectCount * XP_RULES.grammarSectionCompleted.perCorrectAnswer
  + counts.grammarTests.completedCount * XP_RULES.grammarTestCompleted.base
  + counts.grammarTests.gainedCorrectCount * XP_RULES.grammarTestCompleted.perCorrectAnswer
