import {
  calculateReadingAttemptXp,
  calculateStreak,
  calculateVocabularyReviewXp,
  createEmptyXpAward,
  type XpAward,
} from "@repo/domain"
import { err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"

import { formatDateInTimeZone } from "../lib/time-zone"
import type { LearningRecordRepository, ReadOptions, UserRepository } from "../repository"

/**
 * 単語帳の答えは client_review_id で引く（保存されない答えがあり、保存した行の ID を答えの処理が返さないため）
 */
export type LearningActivity =
  | { attemptId: number; kind: "reading_submission" }
  | { clientReviewId: string; kind: "vocabulary_review" }

export type CompletedTileView = {
  isUnitCompleted: boolean
  key: string
  title: string
  unitTitle: string
}

export type LearningActivityRewardsView = {
  path: { completedTiles: CompletedTileView[] }
  streak: { current: number; isFirstOfDay: boolean }
  xp: XpAward
}

type LearningActivityRewardsRepo = {
  learningRecordRepository: LearningRecordRepository
  userRepository: UserRepository
}

type ActivityOccurrence = {
  occurredAt: Date
  studyDate: string
  xp: XpAward
}

/**
 * 提出・答えの直後に読まれるので、replica から読むと記録がまだ見えず、404 や XP 0 になる
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

const findActivityOccurrence = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
): Promise<ActivityOccurrence | null> => {
  if (activity.kind === "reading_submission") {
    const facts = await repo.learningRecordRepository.findReadingSubmissionFacts(userId, activity.attemptId, PRIMARY_READ)
    if (!facts) return null
    return { occurredAt: facts.submittedAt, studyDate: facts.studyDate, xp: calculateReadingAttemptXp(facts) }
  }
  const facts = await repo.learningRecordRepository.findVocabularyReviewFacts(userId, activity.clientReviewId, PRIMARY_READ)
  if (!facts) return null
  return { occurredAt: facts.createdAt, studyDate: facts.studyDate, xp: calculateVocabularyReviewXp() }
}

/**
 * XP は保存せず記録から求めるので、同じ活動について何度呼んでも同じ値を返す。
 * 連続日数とその日の最初の学習かは、呼んだ時点の今日（users.timezone）で決まる。
 * 読解の提出と単語帳の答えは学習パスのマスを埋めないので、path.completedTiles はいつも空
 */
export const getLearningActivityRewards = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
  deps: { now: Date },
): Promise<Result<LearningActivityRewardsView>> => {
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)

  const [occurrence, studyDates] = await Promise.all([
    findActivityOccurrence(userId, activity, repo),
    repo.learningRecordRepository.findStudyDates(userId, PRIMARY_READ),
  ])
  if (!occurrence && activity.kind === "reading_submission") return err(notFoundError("Submitted attempt not found"))

  const streak = calculateStreak(studyDates, today)
  if (!occurrence) {
    return ok({ path: { completedTiles: [] }, streak: { current: streak.current, isFirstOfDay: false }, xp: createEmptyXpAward() })
  }

  const isFirstOfDay = occurrence.studyDate === today
    && !(await repo.learningRecordRepository.hasActivityBefore(
      userId,
      { before: occurrence.occurredAt, studyDate: occurrence.studyDate },
      PRIMARY_READ,
    ))
  return ok({ path: { completedTiles: [] }, streak: { current: streak.current, isFirstOfDay }, xp: occurrence.xp })
}
