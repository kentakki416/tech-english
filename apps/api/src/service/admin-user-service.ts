import { type AdminUserSort, isPromoOnlyPro, type ResolvedPlan, resolvePlan, type User, type UserPlanChange } from "@repo/domain"
import { err, notFoundError, ok, Result } from "@repo/errors"

import type {
  AdminUserListItem,
  AuthAccountRepository,
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  StreakRescueRepository,
  UserGoalRepository,
  UserPlanChangeRepository,
  UserRepository,
  UserSubscriptionRepository,
  VocabularyRepository,
  WeeklyMissionRepository,
} from "../repository"

import { getUserAttempts, getUserCalendar, getUserStats, type UserAttempts, type UserCalendar, type UserStats } from "./learning-record-service"
import { type BillingSubscriptionView, convertToBillingSubscriptionView } from "./plan-service"
import { getVocabularySummary, type VocabularySummary } from "./vocabulary-service"

const ADMIN_USER_PLAN_CHANGE_LIMIT = 10

export type AdminUserList = { items: AdminUserListItem[]; limit: number; page: number; total: number }

export type AdminUserDetail = {
  plan: ResolvedPlan & { isPromoOnlyPro: boolean, subscription: BillingSubscriptionView | null }
  /**
   * 変えた時刻の新しい順に ADMIN_USER_PLAN_CHANGE_LIMIT 件まで
   */
  planChanges: UserPlanChange[]
  stats: UserStats
  user: User & { lastStudiedDate: string | null; providers: string[] }
  vocabulary: VocabularySummary
}

/**
 * admin が見るユーザーを ID で返す。居なければ 404
 */
const findUserForAdmin = async (userId: number, repo: { userRepository: UserRepository }): Promise<Result<User>> => {
  const user = await repo.userRepository.findById(userId)
  /**
   * マイページの Service はユーザーが居ないと 401（本人のトークンの検査の一部）を返すので、
   * admin では使い回す前にここで確かめて 404 にする
   */
  if (!user) return err(notFoundError("User not found"))
  return ok(user)
}

/**
 * マイページの Service の結果の 401（ユーザーの存在を確かめた後に退会して消えたとき）を 404 に置き換え、ほかの結果はそのまま返す
 */
const convertMissingUserToNotFound = <T>(result: Result<T>): Result<T> =>
  !result.ok && result.error.statusCode === 401 ? err(notFoundError("User not found")) : result

/**
 * ユーザーの一覧の 1 ページ分を、検索（q）で絞り込み、並べ替えて返す。
 * page は 1 始まり。範囲外のページは空の配列で、total は絞り込んだ全体の件数
 */
export const getAdminUserList = async (
  query: { limit: number; order: "asc" | "desc"; page: number; q?: string; sort: AdminUserSort },
  repo: { userRepository: UserRepository },
): Promise<Result<AdminUserList>> => {
  const { items, total } = await repo.userRepository.findForAdmin({
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
    order: query.order,
    q: query.q,
    sort: query.sort,
  })
  return ok({ items, limit: query.limit, page: query.page, total })
}

/**
 * ユーザーの詳細（プロフィール・ログイン方法・最後に学習した日・学習の成績・単語帳の件数と上限・今のプランと決済の購読・プランの変更の履歴の新しい順の数件）を返す。
 * プラン（単語帳の上限も）は、契約と全員 Pro の期間の終わり（promoProUntil）から決める。ユーザーが居なければ 404
 */
export const getAdminUser = async (
  userId: number,
  repo: {
    authAccountRepository: AuthAccountRepository
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    userGoalRepository: UserGoalRepository
    userPlanChangeRepository: UserPlanChangeRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
    vocabularyRepository: VocabularyRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Result<AdminUserDetail>> => {
  const userResult = await findUserForAdmin(userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult

  const [statsResult, vocabularyResult, providers, studyDates, subscription, planChanges] = await Promise.all([
    getUserStats(
      userId,
      {
        grammarContentRepository: repo.grammarContentRepository,
        grammarProgressRepository: repo.grammarProgressRepository,
        learningRecordRepository: repo.learningRecordRepository,
        streakRescueRepository: repo.streakRescueRepository,
        userGoalRepository: repo.userGoalRepository,
        userRepository: repo.userRepository,
        userSubscriptionRepository: repo.userSubscriptionRepository,
        weeklyMissionRepository: repo.weeklyMissionRepository,
      },
      deps,
    ),
    getVocabularySummary(
      userId,
      {
        userRepository: repo.userRepository,
        userSubscriptionRepository: repo.userSubscriptionRepository,
        vocabularyRepository: repo.vocabularyRepository,
      },
      deps,
    ),
    repo.authAccountRepository.findProvidersByUserId(userId),
    repo.learningRecordRepository.findStudyDates(userId),
    repo.userSubscriptionRepository.findByUserId(userId),
    repo.userPlanChangeRepository.findRecentByUserId(userId, ADMIN_USER_PLAN_CHANGE_LIMIT),
  ])
  if (!statsResult.ok) return convertMissingUserToNotFound(statsResult)
  if (!vocabularyResult.ok) return convertMissingUserToNotFound(vocabularyResult)

  const planInput = { now: deps.now, promoProUntil: deps.promoProUntil, subscription }
  return ok({
    plan: {
      ...resolvePlan(planInput),
      isPromoOnlyPro: isPromoOnlyPro(planInput),
      subscription: convertToBillingSubscriptionView(subscription),
    },
    planChanges,
    stats: statsResult.value,
    user: { ...userResult.value, lastStudiedDate: studyDates[studyDates.length - 1] ?? null, providers },
    vocabulary: vocabularyResult.value,
  })
}

/**
 * ユーザーの学習のカレンダー（from〜to の日ごとの学習量と予定した日か）を返す。ユーザーが居なければ 404
 */
export const getAdminUserCalendar = async (
  input: { from?: string; to?: string; userId: number },
  repo: { learningRecordRepository: LearningRecordRepository; userGoalRepository: UserGoalRepository; userRepository: UserRepository },
  deps: { now: Date },
): Promise<Result<UserCalendar>> => {
  const userResult = await findUserForAdmin(input.userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult
  return convertMissingUserToNotFound(await getUserCalendar(input, repo, deps))
}

/**
 * ユーザーの提出済みの挑戦を新しい順に cursor で区切って返す（date を渡すとその日の分だけ）。ユーザーが居なければ 404
 */
export const getAdminUserAttempts = async (
  input: { cursor?: number; date?: string; limit: number; userId: number },
  repo: { learningRecordRepository: LearningRecordRepository; userRepository: UserRepository },
): Promise<Result<UserAttempts>> => {
  const userResult = await findUserForAdmin(input.userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult
  return convertMissingUserToNotFound(await getUserAttempts(input, repo))
}
