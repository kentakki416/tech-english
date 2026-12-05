/**
 * XP は保存せず記録から毎回数えるので、値を変えると過去の XP も変わる（公開の後は変えない）
 */
export const XP_RULES = {
  grammarSectionCompleted: { base: 5, perCorrectAnswer: 2 },
  grammarTestCompleted: { base: 10, perCorrectAnswer: 2 },
  readingFirstSubmission: { base: 10, perCorrectAnswer: 5 },
  readingRepeatSubmission: { base: 5, perCorrectAnswer: 2 },
  unitCompleted: 20,
  vocabularyReview: 1,
} as const

export const XP_BREAKDOWN_KINDS = [
  "grammar_section_completed",
  "grammar_section_correct_answers",
  "grammar_test_completed",
  "grammar_test_correct_answers",
  "reading_correct_answers",
  "reading_first_submission",
  "reading_repeat_submission",
  "unit_completed",
  "vocabulary_review",
] as const
