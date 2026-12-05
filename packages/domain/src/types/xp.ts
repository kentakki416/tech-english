import type { XP_BREAKDOWN_KINDS } from "../const/xp"

export type XpBreakdownKind = (typeof XP_BREAKDOWN_KINDS)[number]

export type XpBreakdownItem = {
  amount: number
  count: number
  kind: XpBreakdownKind
}

/**
 * earned は breakdown の amount の合計
 */
export type XpAward = {
  breakdown: XpBreakdownItem[]
  earned: number
}

export type GrammarSectionCounts = {
  completedCount: number
  firstCorrectCount: number
}

export type ReadingSubmissionCounts = {
  correctCount: number
  submissionCount: number
}

export type XpSourceCounts = {
  completedUnitCount: number
  grammarSections: GrammarSectionCounts
  readingFirstSubmissions: ReadingSubmissionCounts
  readingRepeatSubmissions: ReadingSubmissionCounts
  vocabularyReviewCount: number
}
