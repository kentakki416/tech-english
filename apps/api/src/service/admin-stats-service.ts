import {
  ADMIN_STATS_TIME_ZONE,
  type AdminPassageStatsSort,
  type AdminStatsPeriod,
  findMisleadingChoiceIndexes,
  getWeekRange,
  type Question,
} from "@repo/domain"
import { err, notFoundError, ok, Result } from "@repo/errors"

import { resolveStatsPeriod } from "../lib/resolve-stats-period"
import { formatDateInTimeZone } from "../lib/time-zone"
import type { AdminStatsRepository, AttemptTotals, PassageStatsRow, SeriesPoint } from "../repository"

/**
 * 解いた挑戦の合計から求める比率（0〜1）と平均。分母が 0 なら null
 */
export type AttemptRates = {
  assistRates: { listened: number | null; lookedUp: number | null; translated: number | null; translatedQuestion: number | null }
  averageElapsedSeconds: number | null
  correctRate: number | null
  overtimeRate: number | null
}

/**
 * 平均の解答時間・時間超過の割合は問題ごとの成績でだけ出す
 */
export type AdminStatsOverview = Omit<AttemptRates, "averageElapsedSeconds" | "overtimeRate"> & {
  activeUsers: number
  /**
   * 期間の始まりと終わり（日本時間の日付）
   */
  fromDate: string
  newUsers: number
  period: AdminStatsPeriod
  series: { bucket: "day" | "week"; points: SeriesPoint[] }
  solvedAttempts: number
  solvedUsers: number
  toDate: string
  totalUsers: number
}

export type AdminPassageStats = Omit<PassageStatsRow, keyof AttemptTotals> & AttemptRates & {
  solvedAttempts: number
  solvedUsers: number
}

export type AdminPassageStatsList = { items: AdminPassageStats[]; limit: number; page: number; total: number }

export type AdminQuestionStats = Pick<Question, "id" | "choices" | "correctChoiceIndex" | "orderIndex" | "prompt" | "type"> & {
  answerCount: number
  choiceRates: (number | null)[]
  correctRate: number | null
  /**
   * 正解でないのに、正解と同じかそれ以上選ばれた選択肢の番号（要確認でなければ空）
   */
  misleadingChoiceIndexes: number[]
  needsReview: boolean
  unansweredRate: number | null
}

export type AdminPassageStatsDetail = { passage: AdminPassageStats; period: AdminStatsPeriod; questions: AdminQuestionStats[] }

/**
 * numerator / denominator を返す。分母が 0 なら null
 */
const divideOrNull = (numerator: number, denominator: number): number | null => (denominator === 0 ? null : numerator / denominator)

/**
 * 解いた挑戦の合計から、正答率・補助（読み上げ・単語を調べる・本文と設問の和訳）を使った挑戦の割合・平均の解答時間・時間超過の割合を求める。分母が 0 の値は null
 */
const convertAttemptTotalsToRates = (totals: AttemptTotals): AttemptRates => ({
  assistRates: {
    listened: divideOrNull(totals.listenedAttempts, totals.solvedAttempts),
    lookedUp: divideOrNull(totals.lookedUpAttempts, totals.solvedAttempts),
    translated: divideOrNull(totals.translatedAttempts, totals.solvedAttempts),
    translatedQuestion: divideOrNull(totals.translatedQuestionAttempts, totals.solvedAttempts),
  },
  averageElapsedSeconds: divideOrNull(totals.elapsedSecondsSum, totals.solvedAttempts),
  correctRate: divideOrNull(totals.correctCount, totals.questionCount),
  overtimeRate: divideOrNull(totals.overtimeAttempts, totals.solvedAttempts),
})

/**
 * 問題ごとの集計の行を、合計を比率に置き換えた問題の成績にする
 */
const convertPassageStatsRowToStats = (row: PassageStatsRow): AdminPassageStats => ({
  id: row.id,
  ...convertAttemptTotalsToRates(row),
  difficulty: row.difficulty,
  publishedAt: row.publishedAt,
  solvedAttempts: row.solvedAttempts,
  solvedUsers: row.solvedUsers,
  source: row.source,
  status: row.status,
  timeLimitSeconds: row.timeLimitSeconds,
  title: row.title,
})

/**
 * ダッシュボードの数字（ユーザー数・解いた挑戦の数・正答率・補助を使った割合）と、日ごとか週ごとの推移を、期間で集計して返す。
 * 全期間の始まりは最初のユーザーの登録日（いなければ今日）。週ごとの推移は始まりと終わりを月曜にそろえる
 */
export const getAdminStatsOverview = async (
  period: AdminStatsPeriod,
  repo: { adminStatsRepository: AdminStatsRepository },
  deps: { now: Date },
): Promise<Result<AdminStatsOverview>> => {
  const range = resolveStatsPeriod(period, deps.now)
  const firstUserCreatedAt = range.fromDate === null ? await repo.adminStatsRepository.findFirstUserCreatedAt() : null
  const fromDate = range.fromDate ?? (firstUserCreatedAt === null ? range.toDate : formatDateInTimeZone(firstUserCreatedAt, ADMIN_STATS_TIME_ZONE))
  /**
   * 数字と推移は重い集計なので、並べて流す（推移の始まりは最初の登録日が分かってから決まる）
   */
  const [totals, points] = await Promise.all([
    repo.adminStatsRepository.summarizeOverview({ from: range.from, to: range.to }),
    repo.adminStatsRepository.findOverviewSeries(
      /**
       * date_trunc('week') の月曜と系列の日付を合わせるため、週ごとは始まりと終わりを月曜にそろえる
       */
      range.bucket === "week"
        ? { bucket: "week", fromDate: getWeekRange(fromDate).start, toDate: getWeekRange(range.toDate).start }
        : { bucket: "day", fromDate, toDate: range.toDate },
    ),
  ])
  const { assistRates, correctRate } = convertAttemptTotalsToRates(totals)
  return ok({
    activeUsers: totals.activeUsers,
    assistRates,
    correctRate,
    fromDate,
    newUsers: totals.newUsers,
    period,
    series: { bucket: range.bucket, points },
    solvedAttempts: totals.solvedAttempts,
    solvedUsers: totals.solvedUsers,
    toDate: range.toDate,
    totalUsers: totals.totalUsers,
  })
}

/**
 * 問題ごとの成績の一覧の 1 ページ分を、期間で集計し、検索（q）で絞り込み、並べ替えて返す。
 * page は 1 始まり。範囲外のページは空の配列で、total は全体の件数
 */
export const getAdminPassageStatsList = async (
  query: { limit: number; order: "asc" | "desc"; page: number; period: AdminStatsPeriod; q?: string; sort: AdminPassageStatsSort },
  repo: { adminStatsRepository: AdminStatsRepository },
  deps: { now: Date },
): Promise<Result<AdminPassageStatsList>> => {
  const range = resolveStatsPeriod(query.period, deps.now)
  const { items, total } = await repo.adminStatsRepository.findPassageStats({
    from: range.from,
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
    order: query.order,
    q: query.q,
    sort: query.sort,
    to: range.to,
  })
  return ok({ items: items.map(convertPassageStatsRowToStats), limit: query.limit, page: query.page, total })
}

/**
 * 1 問の成績と、設問ごとの成績（選択肢ごとの選ばれた割合・正答率・答えなかった割合・要確認か）を、期間で集計して返す。問題が無ければ 404
 */
export const getAdminPassageStats = async (
  passageId: number,
  period: AdminStatsPeriod,
  repo: { adminStatsRepository: AdminStatsRepository },
  deps: { now: Date },
): Promise<Result<AdminPassageStatsDetail>> => {
  const range = resolveStatsPeriod(period, deps.now)
  const timeRange = { from: range.from, to: range.to }
  const [passage, questions] = await Promise.all([
    repo.adminStatsRepository.findPassageStatsById(passageId, timeRange),
    repo.adminStatsRepository.findQuestionStats(passageId, timeRange),
  ])
  if (passage === null) return err(notFoundError("Passage not found"))
  return ok({
    passage: convertPassageStatsRowToStats(passage),
    period,
    questions: questions.map((question) => {
      const misleadingChoiceIndexes = findMisleadingChoiceIndexes(question)
      return {
        id: question.id,
        answerCount: question.answerCount,
        choiceRates: question.choiceCounts.map((count) => divideOrNull(count, question.answerCount)),
        choices: question.choices,
        correctChoiceIndex: question.correctChoiceIndex,
        correctRate: divideOrNull(question.correctCount, question.answerCount),
        misleadingChoiceIndexes,
        needsReview: misleadingChoiceIndexes.length > 0,
        orderIndex: question.orderIndex,
        prompt: question.prompt,
        type: question.type,
        unansweredRate: divideOrNull(question.unansweredCount, question.answerCount),
      }
    }),
  })
}
