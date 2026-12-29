import {
  calculateAliveSince,
  calculateExpiresAt,
  calculateRemainingDailyNewPassages,
  type DailyNewPassageUsage,
  isDailyNewPassageLimitReached,
  type Passage,
  type PassageListSort,
  type User,
} from "@repo/domain"
import { badRequestError, err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import { logger } from "@repo/logger"

import { buildAttribution, type PassageAttribution } from "../lib/build-attribution"
import { decodePassageCursor, encodePassageCursor } from "../lib/passage-cursor"
import { calculateNextDayStart } from "../lib/time-zone"
import type {
  PassageAttemptSummary,
  PassageOverview,
  PassageRepository,
  PassageSource,
  PublishedPassageFilter,
  PublishedPassageSummary,
  ReadingAttemptRepository,
  UserRepository,
  UserSubscriptionRepository,
} from "../repository"

import { findDailyNewPassageUsage } from "./plan-service"

/**
 * ユーザーが指定する絞り込み（未挑戦の絞り込みは service が userId から作る）
 */
export type PassageFilterInput = Omit<PublishedPassageFilter, "unattemptedByUserId">

export type PassageMyStatus = Omit<PassageAttemptSummary, "passageId">

export type PassageListItem = PublishedPassageSummary & { myStatus: PassageMyStatus }

/**
 * tags は公開中の問題があるソースのタグ全件、totalCount は絞り込み後の件数（cursor は無視）
 */
export type PassageListView = {
  items: PassageListItem[]
  nextCursor: string | null
  tags: string[]
  totalCount: number
}

export type DailyNewPassageLimitView = Pick<DailyNewPassageUsage, "hasAttemptedPassage"> & {
  isReached: boolean
  limit: number
  remaining: number
  resetsAt: Date
}

export type PassageOverviewView = {
  attribution: PassageAttribution
  /**
   * 新しく挑戦を始められるか（公開中の問題だけ true）。false のときは inProgressAttempt が必ずある
   */
  canStart: boolean
  /**
   * 上限の無いプランは null
   */
  dailyNewPassageLimit: DailyNewPassageLimitView | null
  /**
   * 期限内の挑戦中。無ければ null
   */
  inProgressAttempt: { expiresAt: Date; id: number; startedAt: Date } | null
  /**
   * timeLimitSeconds は公開中の問題なら問題の制限時間、公開中でない問題なら挑戦中の挑戦の開始時点の制限時間
   */
  passage: Pick<PassageOverview, "id" | "difficulty" | "timeLimitSeconds" | "title" | "wordCount">
  questionCount: number
  serverNow: Date
  tags: PassageSource["tags"]
}

const UNATTEMPTED_STATUS: PassageMyStatus = { attemptCount: 0, bestCorrectCount: null, inProgressAttemptId: null }

/**
 * 直す人が当たりを付けられれば足りるので、除いた行の id はログに全件を出さない
 */
const INCOMPLETE_PUBLISHED_LOG_LIMIT = 10

/**
 * 公開中の問題の一覧を、絞り込み・並べ替え・cursor で 1 ページ分読み、問題ごとにそのユーザーの挑戦の状況（提出済みの数・最高正答数・期限内の挑戦中）を付けて返す。
 * 絞り込み後の件数と、公開中の問題があるソースのタグも返す。cursor が読めないか、別の並べ替えで作ったものなら 400。公開中なのに必要な列が欠けた問題があれば warn に残す
 */
export const getPassageList = async (
  input: {
    cursor: string | undefined
    filter: PassageFilterInput
    limit: number
    now: Date
    sort: PassageListSort
    unattemptedOnly: boolean
    userId: number
  },
  repo: { passageRepository: PassageRepository; readingAttemptRepository: ReadingAttemptRepository },
): Promise<Result<PassageListView>> => {
  const cursor = input.cursor === undefined ? null : decodePassageCursor(input.cursor, input.sort)
  if (input.cursor !== undefined && !cursor) return err(badRequestError("Invalid cursor"))

  const filter: PublishedPassageFilter = { ...input.filter, unattemptedByUserId: input.unattemptedOnly ? input.userId : null }
  const [fetchedSummaries, totalCount, tags, incompletePublishedIds] = await Promise.all([
    repo.passageRepository.findPublishedPage(filter, { cursor, limit: input.limit + 1, sort: input.sort }),
    repo.passageRepository.countPublished(filter),
    repo.passageRepository.findPublishedTags(),
    repo.passageRepository.findIncompletePublishedIds(INCOMPLETE_PUBLISHED_LOG_LIMIT),
  ])
  if (incompletePublishedIds.length > 0) {
    logger.warn("PassageService: Published passages missing required columns are excluded from the list", { passageIds: incompletePublishedIds })
  }
  /**
   * limit + 1 件を頼み、余った 1 件があれば次のページがある
   */
  const summaries = fetchedSummaries.slice(0, input.limit)
  const lastSummary = summaries[summaries.length - 1]
  const nextCursor = fetchedSummaries.length > input.limit && lastSummary
    ? encodePassageCursor(lastSummary.passage, input.sort)
    : null

  const attemptSummaries = await repo.readingAttemptRepository.summarizeByPassageIds(
    input.userId,
    summaries.map((summary) => summary.passage.id),
    calculateAliveSince(input.now),
  )
  const statusByPassageId = new Map(
    attemptSummaries.map(({ passageId, ...myStatus }) => [passageId, myStatus]),
  )
  const items = summaries.map((summary) => ({
    ...summary,
    myStatus: statusByPassageId.get(summary.passage.id) ?? UNATTEMPTED_STATUS,
  }))
  return ok({ items, nextCursor, tags, totalCount })
}

/**
 * 絞り込みに合う公開中の問題を 1 つ無作為に選び、その ID と挑戦済みから選んだか（isAttempted）を返す。そのユーザーの未挑戦（提出済みが 0 件）から選び、
 * 無ければ挑戦済みも含めて選ぶ（isAttempted: true）。合う問題が無ければ 404
 */
export const getRandomPassageId = async (
  input: { filter: PassageFilterInput; userId: number },
  repo: { passageRepository: PassageRepository },
): Promise<Result<Pick<Passage, "id"> & { isAttempted: boolean }>> => {
  const unattemptedPassageId = await repo.passageRepository.findRandomPublishedId({ ...input.filter, unattemptedByUserId: input.userId })
  if (unattemptedPassageId !== null) return ok({ id: unattemptedPassageId, isAttempted: false })

  const anyPassageId = await repo.passageRepository.findRandomPublishedId({ ...input.filter, unattemptedByUserId: null })
  if (anyPassageId === null) {
    logger.debug("PassageService: No published passage matches the filter", { difficulties: input.filter.difficulties })
    return err(notFoundError("No passage matches the filter"))
  }
  return ok({ id: anyPassageId, isAttempted: true })
}

/**
 * ユーザー（user）が問題（passageId）を今日新しく始めると 1 日の新しい問題の上限に当たるか（isReached）と、上限・残り・数え直す時刻（ユーザーのタイムゾーンの次の日の始まり）を返す。
 * 上限の無いプランは null
 */
const findDailyNewPassageLimit = async (
  input: { now: Date; passageId: number; user: Pick<User, "id" | "timezone"> },
  repo: { readingAttemptRepository: ReadingAttemptRepository; userSubscriptionRepository: UserSubscriptionRepository },
  deps: { promoProUntil: Date | null },
): Promise<DailyNewPassageLimitView | null> => {
  const usage = await findDailyNewPassageUsage(input, repo, deps)
  if (usage.limit === null) return null
  return {
    hasAttemptedPassage: usage.hasAttemptedPassage,
    isReached: isDailyNewPassageLimitReached(usage),
    limit: usage.limit,
    remaining: calculateRemainingDailyNewPassages({ limit: usage.limit, usedCount: usage.usedCount }),
    resetsAt: calculateNextDayStart(input.now, input.user.timezone),
  }
}

/**
 * 問題の概要（出典・技術タグ・難易度・制限時間・設問の数）と、そのユーザーの期限内の挑戦中、Free の 1 日の上限から見て今日始められるかを返す。
 * 公開中の問題は新しく始められる（canStart: true）。公開中でない問題（非公開に戻された問題）は、期限内の挑戦中があるときだけ再開用に返し（canStart: false）、無ければ 404。
 * プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める。ユーザーが居なければ 401
 */
export const getPassageOverview = async (
  input: { now: Date; passageId: number; userId: number },
  repo: {
    passageRepository: PassageRepository
    readingAttemptRepository: ReadingAttemptRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { promoProUntil: Date | null },
): Promise<Result<PassageOverviewView>> => {
  const [publishedSummary, aliveInProgressAttempt, user] = await Promise.all([
    repo.passageRepository.findPublishedById(input.passageId),
    repo.readingAttemptRepository.findAliveInProgress(input.userId, input.passageId, calculateAliveSince(input.now)),
    repo.userRepository.findById(input.userId),
  ])
  if (!user) {
    logger.debug("PassageService: User not found", { userId: input.userId })
    return err(unauthorizedError("User not found"))
  }
  const inProgressAttempt = aliveInProgressAttempt
    ? { expiresAt: calculateExpiresAt(aliveInProgressAttempt.startedAt), id: aliveInProgressAttempt.id, startedAt: aliveInProgressAttempt.startedAt }
    : null
  const limitInput = { now: input.now, passageId: input.passageId, user }
  const limitRepo = { readingAttemptRepository: repo.readingAttemptRepository, userSubscriptionRepository: repo.userSubscriptionRepository }

  if (publishedSummary) {
    const dailyNewPassageLimit = await findDailyNewPassageLimit(limitInput, limitRepo, deps)
    return ok({
      attribution: buildAttribution(publishedSummary.source, publishedSummary.passage),
      canStart: true,
      dailyNewPassageLimit,
      inProgressAttempt,
      passage: publishedSummary.passage,
      questionCount: publishedSummary.questionCount,
      serverNow: input.now,
      tags: publishedSummary.source.tags,
    })
  }
  /**
   * 挑戦の開始 API は非公開に戻された問題の挑戦中を再開できるので、挑戦中があるときはその入口を残す
   */
  if (!aliveInProgressAttempt) {
    logger.debug("PassageService: Passage is not published and has no in-progress attempt", { passageId: input.passageId, userId: input.userId })
    return err(notFoundError("Passage not found"))
  }

  const [attemptContent, dailyNewPassageLimit] = await Promise.all([
    repo.passageRepository.findAttemptContentById(input.passageId),
    findDailyNewPassageLimit(limitInput, limitRepo, deps),
  ])
  /**
   * reading_attempts の外部キーが restrict なので、挑戦があれば問題もある
   */
  if (!attemptContent) throw new Error(`Passage of attempt not found: attemptId=${aliveInProgressAttempt.id}, passageId=${input.passageId}`)
  const { passage } = attemptContent
  /**
   * 挑戦がある問題は一度公開されているので難易度を必ず持つ（公開の条件。非公開に戻しても消えない）
   */
  if (passage.difficulty === null) throw new Error(`Passage with an attempt has no difficulty: id=${passage.id}`)
  logger.debug("PassageService: Overview of unpublished passage for resuming", { attemptId: aliveInProgressAttempt.id, passageId: passage.id })
  return ok({
    attribution: buildAttribution(attemptContent.source, passage),
    canStart: false,
    dailyNewPassageLimit,
    inProgressAttempt,
    passage: {
      id: passage.id,
      difficulty: passage.difficulty,
      /**
       * 非公開の間に問題の制限時間が直されていることがあるので、解答画面と同じ挑戦の開始時点の制限時間を出す
       */
      timeLimitSeconds: aliveInProgressAttempt.timeLimitSeconds,
      title: passage.title,
      wordCount: passage.wordCount,
    },
    questionCount: attemptContent.questions.length,
    serverNow: input.now,
    tags: attemptContent.source.tags,
  })
}
