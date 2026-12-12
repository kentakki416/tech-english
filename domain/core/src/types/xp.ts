import type { XP_BREAKDOWN_KINDS } from "../const/xp"

import type { WeekRange } from "./goal"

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

/**
 * 全期間なら completedCount は採点したテストの数、gainedCorrectCount は最高点の合計。
 * 期間で絞ると、期間の中の初めての採点の数と、期間の中の採点の伸びの合計
 */
export type GrammarTestCounts = {
  completedCount: number
  gainedCorrectCount: number
}

export type ReadingSubmissionCounts = {
  correctCount: number
  submissionCount: number
}

export type XpSourceCounts = {
  completedUnitCount: number
  grammarSections: GrammarSectionCounts
  grammarTests: GrammarTestCounts
  readingFirstSubmissions: ReadingSubmissionCounts
  readingRepeatSubmissions: ReadingSubmissionCounts
  vocabularyReviewCount: number
}

/**
 * 1 日（学習した日）の、XP の元になる活動の数。ユニットの完了は学習パスの記録から数えるので持たない
 */
export type DailyXpActivityCounts = Omit<XpSourceCounts, "completedUnitCount"> & { date: string }

/**
 * 1 週（月曜〜日曜）に得た XP
 */
export type WeeklyXp = WeekRange & { xp: number }
