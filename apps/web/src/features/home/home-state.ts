import type { GetUserStatsResponse, PassageListItemResponse } from "@repo/api-schema"

export type HomeState = "finished_today" | "first_time" | "studying"

export type HomePrimaryAction = {
  caption: string
  heading: string
  href: string
  label: string
}

export type WeeklyGoalSummary = {
  progress: number
  target: number
  unit: "分" | "問"
}

export type ResumableAttempt = {
  attemptId: number
  title: string
}

/**
 * 挑戦中の挑戦を返す API が無いので、一覧の 1 ページ目（API の上限の 50 件）から探す。一覧は公開中の問題だけを返すので、
 * 公開中の問題が 50 件を超えたときの古い問題と、非公開に戻された問題の挑戦は見つからない
 */
export const RESUMABLE_SCAN_LIMIT = 50

/**
 * どの状態も行き先は同じにする。状態で行き先を変えると、学習パスの現在地のマスに置き換えるときに分岐が残るため
 */
const RECOMMENDED_PASSAGE_PATH = "/passages/random"

const HOME_PRIMARY_ACTIONS: Record<HomeState, HomePrimaryAction> = {
  finished_today: {
    caption: "明日も続けると、連続学習日数が伸びます",
    heading: "今日の分は終わりました",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "もう 1 問解く",
  },
  first_time: {
    caption: "おすすめの 1 問を開きます",
    heading: "最初の 1 問から始めましょう",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "最初の 1 問を解く",
  },
  studying: {
    caption: "おすすめの 1 問を開きます",
    heading: "今日の 1 問を解きましょう",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "続きから",
  },
}

/**
 * 1 日の予定（分数）がまだ無いので、「今日の分を終えた」は「今日学習した かつ 今日の単語の復習を残していない」で表す。
 * 復習の枚数が取れなかったときは終えたと言えないので、学習中にする
 */
export const determineHomeState = ({
  attemptCount,
  hasStudiedToday,
  vocabularyDueCount,
}: {
  attemptCount: number
  hasStudiedToday: boolean
  vocabularyDueCount: number | null
}): HomeState => {
  if (attemptCount === 0) return "first_time"
  if (hasStudiedToday && vocabularyDueCount === 0) return "finished_today"
  return "studying"
}

export const resolveHomePrimaryAction = (state: HomeState): HomePrimaryAction => HOME_PRIMARY_ACTIONS[state]

export const summarizeWeeklyGoal = (goal: GetUserStatsResponse["goal"]): WeeklyGoalSummary | null => {
  if (!goal || goal.weekly_metric === null || goal.weekly_target === null || goal.weekly_progress === null) return null
  return {
    progress: goal.weekly_progress,
    target: goal.weekly_target,
    unit: goal.weekly_metric === "passages" ? "問" : "分",
  }
}

/**
 * 挑戦を始めるときは同じ問題の挑戦中しか確かめないので、挑戦中は問題ごとに 1 つずつ、合わせて 2 つ以上ありうる。
 * 挑戦の id は連番なので、一番大きいもの（最後に始めた挑戦）を返す
 */
export const findResumableAttempt = (passages: PassageListItemResponse[]): ResumableAttempt | null => {
  let latest: ResumableAttempt | null = null
  for (const passage of passages) {
    const attemptId = passage.my_status.in_progress_attempt_id
    if (attemptId !== null && (latest === null || attemptId > latest.attemptId)) latest = { attemptId, title: passage.title }
  }
  return latest
}
