import type {
  GetUserAttemptsResponse,
  GetUserCalendarResponse,
  GetUserStatsResponse,
  LearningRecordAttemptResponse,
} from "@repo/api-schema"

import type {
  Accuracy,
  LearningRecordAttemptView,
  UserAttempts,
  UserCalendar,
  UserStats,
} from "../../service/learning-record-service"

/**
 * 設問の正答率（正解の数・設問の数・百分率）を API のレスポンスの形にする
 */
export const convertAccuracyToResponse = (accuracy: Accuracy) => ({
  accuracy_percent: accuracy.accuracyPercent,
  correct_count: accuracy.correctCount,
  question_count: accuracy.questionCount,
})

/**
 * 提出済みの挑戦の記録の 1 件（問題の題名・正解の数・かかった時間・補助を使ったか・学習した日）を API のレスポンスの形にする
 */
export const convertLearningRecordAttemptToResponse = (attempt: LearningRecordAttemptView): LearningRecordAttemptResponse => ({
  id: attempt.id,
  correct_count: attempt.correctCount,
  elapsed_seconds: attempt.elapsedSeconds,
  is_overtime: attempt.isOvertime,
  passage_id: attempt.passageId,
  question_count: attempt.questionCount,
  study_date: attempt.studyDate,
  submitted_at: attempt.submittedAt.toISOString(),
  submitted_time: attempt.submittedTime,
  title: attempt.title,
  used_assist: attempt.usedAssist,
})

/**
 * ユーザーの学習の成績（今日と累計・連続学習日数と救済・目標の進み・今週の予定と実績・設問の形式ごとの正答率・XP・最近の挑戦）を API のレスポンスの形にする
 */
export const convertUserStatsToResponse = (stats: UserStats): GetUserStatsResponse => ({
  goal: stats.goal === null
    ? null
    : {
      days_left: stats.goal.daysLeft,
      goal_text: stats.goal.goalText,
      is_weekly_achieved: stats.goal.isWeeklyAchieved,
      target_date: stats.goal.targetDate,
      weekly_metric: stats.goal.weeklyMetric,
      weekly_progress: stats.goal.weeklyProgress,
      weekly_target: stats.goal.weeklyTarget,
    },
  no_assist: convertAccuracyToResponse(stats.noAssist),
  recent_attempts: stats.recentAttempts.map(convertLearningRecordAttemptToResponse),
  streak: {
    current: stats.streak.current,
    longest: stats.streak.longest,
    recent_days: stats.streak.recentDays.map((day) => ({ date: day.date, has_studied: day.hasStudied, is_rescued: day.isRescued })),
    rescue_earn_interval_days: stats.streak.rescueEarnIntervalDays,
    rescues_available: stats.streak.rescuesAvailable,
    rescues_max: stats.streak.rescuesMax,
  },
  today: stats.today,
  totals: {
    ...convertAccuracyToResponse(stats.totals),
    attempt_count: stats.totals.attemptCount,
    passage_count: stats.totals.passageCount,
    study_seconds: stats.totals.studySeconds,
  },
  type_accuracy: stats.typeAccuracy.map((accuracy) => ({ ...convertAccuracyToResponse(accuracy), type: accuracy.type })),
  weakest_question_type: stats.weakestQuestionType,
  weekly_plan: stats.weeklyPlan === null
    ? null
    : {
      daily_minutes: stats.weeklyPlan.dailyMinutes,
      days: stats.weeklyPlan.days.map((day) => ({
        date: day.date,
        has_studied: day.hasStudied,
        is_planned: day.isPlanned,
        is_reached: day.isReached,
        study_minutes: day.studyMinutes,
      })),
    },
  xp: {
    this_week: stats.xp.thisWeek,
    total: stats.xp.total,
  },
})

/**
 * 日ごとの学習の記録（挑戦・正解・単語の復習の数・学習時間・濃さ・予定した日か）と期間を API のレスポンスの形にする
 */
export const convertUserCalendarToResponse = (calendar: UserCalendar): GetUserCalendarResponse => ({
  days: calendar.days.map((day) => ({
    attempt_count: day.attemptCount,
    card_count: day.cardCount,
    correct_count: day.correctCount,
    date: day.date,
    is_planned: day.isPlanned,
    level: day.level,
    question_count: day.questionCount,
    remembered_count: day.rememberedCount,
    study_seconds: day.studySeconds,
  })),
  from: calendar.from,
  to: calendar.to,
  today: calendar.today,
})

/**
 * 提出済みの挑戦の記録の 1 ページと次の cursor を API のレスポンスの形にする
 */
export const convertUserAttemptsToResponse = (page: UserAttempts): GetUserAttemptsResponse => ({
  attempts: page.attempts.map(convertLearningRecordAttemptToResponse),
  next_cursor: page.nextCursor,
})
