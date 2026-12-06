import type { GetInProgressAttemptsResponse, GetLearningPathResponse, GetUserStatsResponse } from "@repo/api-schema"

import { summarizeExpiry } from "@/features/attempt/attempt-expiry"
import type { GrammarRetakeTest } from "@/features/grammar/grammar-toc"
import { formatTileCaption, type LearningPathTile, resolveTileHref } from "@/features/path/path-labels"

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
  questionCount: number
  remainingMs: number
  title: string
}

/**
 * empty は見える章が無い（文法の章が 1 つも公開されていない）、unavailable はパスを読み込めなかった
 */
export type HomePathStatus = "available" | "completed" | "empty" | "unavailable"

export type ResumeNoticeContent = {
  attemptId: number
  deadline: string
  href: string
  isUrgent: boolean
  questionCount: number
  title: string
}

const HOME_EVENING_HOUR = 18

const PASSAGE_LIST_PATH = "/passages"

/**
 * パスを読み込めなかったときの主要ボタン（HOME_PRIMARY_ACTIONS）の行き先。ボードが無くても学習を続けられるようにする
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

const TILE_ACTION_TEXTS: Record<HomeState, Pick<HomePrimaryAction, "heading" | "label">> = {
  finished_today: {
    heading: "今日の分は終わりました",
    label: "もう 1 マス進める",
  },
  first_time: {
    heading: "最初のマスから始めましょう",
    label: "始める",
  },
  studying: {
    heading: "今日の 1 マスを進めましょう",
    label: "続きから",
  },
}

/**
 * ボードに進めるマスが無いときは、読解の記事を自分で選んでもらう（読解は記事を選ぶ形で、ボードに並べない）
 */
const NO_TILE_ACTIONS: Record<"completed" | "empty", HomePrimaryAction> = {
  completed: {
    caption: "次の章ができたら、この先に道が続きます。それまでは読みたい記事を選んで読みましょう",
    heading: "見える章をすべて終えました",
    href: PASSAGE_LIST_PATH,
    label: "読みたい記事を選ぶ",
  },
  empty: {
    caption: "それまでは、読みたい記事を選んで読みましょう",
    heading: "文法の章を準備しています",
    href: PASSAGE_LIST_PATH,
    label: "読みたい記事を選ぶ",
  },
}

/**
 * マスが無い（units が空）ときを全部完了と言わない
 */
export const resolveHomePathStatus = (path: GetLearningPathResponse | null): HomePathStatus => {
  if (!path) return "unavailable"
  if (path.units.length === 0) return "empty"
  return path.is_completed ? "completed" : "available"
}

/**
 * 「初めて」はボードのマスが 1 つも埋まっていないこと（読解を解いていても、文法の 1 マス目の前なら初めて）。
 * 1 日の予定（分数）がまだ無いので、「今日の分を終えた」は「今日学習した かつ 今日の単語の復習を残していない」で表す。
 * 復習の枚数が取れなかったときは終えたと言えないので、学習中にする
 */
export const determineHomeState = ({
  hasStarted,
  hasStudiedToday,
  vocabularyDueCount,
}: {
  hasStarted: boolean
  hasStudiedToday: boolean
  vocabularyDueCount: number | null
}): HomeState => {
  if (!hasStarted) return "first_time"
  if (hasStudiedToday && vocabularyDueCount === 0) return "finished_today"
  return "studying"
}

/**
 * 主要ボタンはいつもボードの次の文法のマスにする。挑戦中の読解があっても挑戦に替えない（文法のマスに付いたカードから読解へ行くと、
 * マスと行き先が食い違うため。挑戦中は知らせの副のボタンで戻す）。
 * 全部の章を終えても合格の印がまだの章があれば、読解の案内より先にその章末テストの受け直しへ向ける
 */
export const resolveHomePrimaryAction = ({
  currentTile,
  pathStatus,
  retakeTest = null,
  state,
}: {
  currentTile: LearningPathTile | null
  pathStatus: HomePathStatus
  retakeTest?: GrammarRetakeTest | null
  state: HomeState
}): HomePrimaryAction => {
  if (pathStatus === "completed" && retakeTest) {
    return {
      caption: `第 ${retakeTest.chapterNumber} 章の章末テストは、合格の印がまだです（${retakeTest.bestScore}）`,
      heading: NO_TILE_ACTIONS.completed.heading,
      href: retakeTest.href,
      label: "章末テストを受け直す",
    }
  }
  if (pathStatus === "completed" || pathStatus === "empty") return NO_TILE_ACTIONS[pathStatus]
  if (pathStatus === "unavailable" || !currentTile) return HOME_PRIMARY_ACTIONS[state]
  return {
    ...TILE_ACTION_TEXTS[state],
    caption: formatTileCaption(currentTile),
    href: resolveTileHref(currentTile) ?? PASSAGE_LIST_PATH,
  }
}

/**
 * 期限の数え方は開始確認の再開の 1 行と同じ（1 時間未満は時間を出さず、近いことを文字でも伝える）
 */
export const describeResumableAttempt = (resumable: ResumableAttempt): ResumeNoticeContent => {
  const expiry = summarizeExpiry(resumable.remainingMs)
  return {
    attemptId: resumable.attemptId,
    deadline: expiry.isSoon ? "期限まで 1 時間以内" : `期限まであと ${expiry.hours} 時間`,
    href: `/attempts/${resumable.attemptId}`,
    isUrgent: expiry.isSoon,
    questionCount: resumable.questionCount,
    title: `「${resumable.title}」`,
  }
}

/**
 * 学習記録と同じユーザーのタイムゾーンで見た時（0〜23）。ブラウザの時計は使わない
 */
export const getHourInTimeZone = (now: Date, timeZone: string): number =>
  Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(now))

export const shouldLumiSleep = ({ hasStudiedToday, hour }: { hasStudiedToday: boolean, hour: number }): boolean =>
  !hasStudiedToday && hour >= HOME_EVENING_HOUR

export const summarizeWeeklyGoal = (goal: GetUserStatsResponse["goal"]): WeeklyGoalSummary | null => {
  if (!goal || goal.weekly_metric === null || goal.weekly_target === null || goal.weekly_progress === null) return null
  return {
    progress: goal.weekly_progress,
    target: goal.weekly_target,
    unit: goal.weekly_metric === "passages" ? "問" : "分",
  }
}

/**
 * 挑戦中は問題ごとに 1 つずつ、合わせて 2 つ以上ありうる。案内されないまま黙って切れる挑戦を作らないよう、先に期限が切れるものを返す。
 * API が先に期限が切れる順に返すので先頭になる。残りは端末の時計ではなく API の server_now から測る
 */
export const findResumableAttempt = (response: GetInProgressAttemptsResponse): ResumableAttempt | null => {
  const [first] = response.attempts
  if (!first) return null
  return {
    attemptId: first.id,
    questionCount: first.question_count,
    remainingMs: Date.parse(first.expires_at) - Date.parse(response.server_now),
    title: first.passage.title,
  }
}
