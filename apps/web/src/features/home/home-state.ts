import type { GetInProgressAttemptsResponse, GetLearningPathResponse, GetUserStatsResponse } from "@repo/api-schema"

import { summarizeExpiry } from "@/features/attempt/attempt-expiry"
import { GRAMMAR_STEP_WITH_LOCKED_CHAPTERS, type GrammarRetakeTest } from "@/features/grammar/grammar-toc"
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
 * パスを読み込めなかった・現在地が無いときの主要ボタン。行き先はおすすめの 1 問（選べなければ読解の一覧）で、ボードが無くても学習を続けられるようにする。
 * 説明はどちらの行き先でも合う文にする
 */
const HOME_PRIMARY_ACTIONS: Record<HomeState, Omit<HomePrimaryAction, "href">> = {
  finished_today: {
    caption: "明日も続けると、連続学習日数が伸びます",
    heading: "今日の分は終わりました",
    label: "もう 1 問解く",
  },
  first_time: {
    caption: "英文を 1 つ読んで、4 択の設問に答えます",
    heading: "最初の 1 問から始めましょう",
    label: "最初の 1 問を解く",
  },
  studying: {
    caption: "英文を 1 つ読んで、4 択の設問に答えます",
    heading: "今日の 1 問を解きましょう",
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
 * 全部のマスを終えてもボードに鍵のマスが残る（Free で、次の章が Pro の章）ときの主要ボタン。文法の目次の終わりのカードと同じ文と行き先にする
 */
const LOCKED_CHAPTERS_ACTION: HomePrimaryAction = {
  caption: GRAMMAR_STEP_WITH_LOCKED_CHAPTERS.caption,
  heading: GRAMMAR_STEP_WITH_LOCKED_CHAPTERS.title,
  href: GRAMMAR_STEP_WITH_LOCKED_CHAPTERS.href,
  label: GRAMMAR_STEP_WITH_LOCKED_CHAPTERS.label,
}

/**
 * ホームに出す学習パスの状態を決める。読み込めなければ unavailable、ユニットが無ければ empty（全部完了と言わない）、
 * 全部のマスを終えていれば completed、それ以外は available
 */
export const resolveHomePathStatus = (path: GetLearningPathResponse | null): HomePathStatus => {
  if (!path) return "unavailable"
  if (path.units.length === 0) return "empty"
  return path.is_completed ? "completed" : "available"
}

/**
 * ホームの状態を決める。まだ始めていなければ（hasStarted が false）今日学習していても first_time。今日ボードのマスを進めていれば（hasAdvancedTileToday）、
 * 単語の復習が残っていても finished_today。進めていなくても、今日学習して今日の単語の復習を残していなければ finished_today、それ以外は studying
 */
export const determineHomeState = ({
  hasAdvancedTileToday,
  hasStarted,
  hasStudiedToday,
  vocabularyDueCount,
}: {
  hasAdvancedTileToday: boolean
  hasStarted: boolean
  hasStudiedToday: boolean
  vocabularyDueCount: number | null
}): HomeState => {
  if (!hasStarted) return "first_time"
  // 学習中のカードは「今日の 1 マスを進めましょう」と 1 日に 1 マスを勧めるので、マスを進めた日は単語の復習が残っていても学習中にしない
  // （進めたのに数えられていないように読めるため）
  if (hasAdvancedTileToday) return "finished_today"
  // 1 日の予定（分数）がまだ無いので、マスを進めていない日の「今日の分を終えた」は「今日学習した かつ 今日の単語の復習を残していない」で表す。
  // 復習の枚数が取れなかった（null）ときは終えたと言えないので、学習中にする
  if (hasStudiedToday && vocabularyDueCount === 0) return "finished_today"
  return "studying"
}

/**
 * ホームの主要ボタンをおすすめの 1 問へ向けるか（パスを読み込めなかったか、パスはあるのに現在地が無い）を判定する
 */
export const shouldRecommendPassage = ({ currentTile, pathStatus }: { currentTile: LearningPathTile | null, pathStatus: HomePathStatus }): boolean =>
  pathStatus === "unavailable" || (pathStatus === "available" && !currentTile)

/**
 * ホームの主要ボタン（見出し・説明・ボタンの文・行き先）を決める。いつもボードの次の文法のマス（現在地）へ向け、説明はそのマスの題と時間にする。
 * 今日の分を終えても単語の復習が残る（vocabularyDueCount が 1 枚以上）ときは、見出しを今日のマスを終えたことにし、説明を残りの復習の枚数にする。
 * 全部の章を終えたら、合格の印がまだの章末テストの受け直しを、無ければ hasLockedTile（ボードに鍵のマスが残る）なら残りの章の問題は Pro で解けることを、
 * それも無ければ読解の記事を選ぶ案内を出す（見える章が無いときも同じ案内）。パスを読み込めなかった・現在地が無いときは、おすすめの 1 問
 * （recommendedPassageId。選べなかったら読解の一覧）へ向ける
 */
export const resolveHomePrimaryAction = ({
  currentTile,
  hasLockedTile = false,
  pathStatus,
  recommendedPassageId = null,
  retakeTest = null,
  state,
  vocabularyDueCount = null,
}: {
  currentTile: LearningPathTile | null
  hasLockedTile?: boolean
  pathStatus: HomePathStatus
  recommendedPassageId?: number | null
  retakeTest?: GrammarRetakeTest | null
  state: HomeState
  vocabularyDueCount?: number | null
}): HomePrimaryAction => {
  if (pathStatus === "completed" && retakeTest) {
    return {
      caption: `第 ${retakeTest.chapterNumber} 章の章末テストは、合格の印がまだです（${retakeTest.bestScore}）`,
      heading: NO_TILE_ACTIONS.completed.heading,
      href: retakeTest.href,
      label: "章末テストを受け直す",
    }
  }
  if (pathStatus === "completed" && hasLockedTile) return LOCKED_CHAPTERS_ACTION
  if (pathStatus === "completed" || pathStatus === "empty") return NO_TILE_ACTIONS[pathStatus]
  // `!currentTile` は後ろで currentTile を使うために型を絞るだけで、条件は shouldRecommendPassage に含まれる
  if (shouldRecommendPassage({ currentTile, pathStatus }) || !currentTile) {
    return { ...HOME_PRIMARY_ACTIONS[state], href: recommendedPassageId === null ? PASSAGE_LIST_PATH : `/passages/${recommendedPassageId}` }
  }
  // 挑戦中の読解があっても挑戦に替えない（文法のマスに付いたカードから読解へ行くと、マスと行き先が食い違うため。挑戦中は知らせの副のボタンで戻す）
  const href = resolveTileHref(currentTile) ?? PASSAGE_LIST_PATH
  // 今日の分を終えても単語の復習が残るのはマスを進めた日。「今日の分は終わりました」だと復習も済んだと読めるので、済んだのはマスだと言い分け、
  // 次のマスの題の代わりに残りの枚数を出す
  if (state === "finished_today" && vocabularyDueCount !== null && vocabularyDueCount > 0) {
    return {
      caption: `単語の復習が ${vocabularyDueCount}\u00a0枚残っています`,
      heading: "今日のマスは終わりました",
      href,
      label: TILE_ACTION_TEXTS.finished_today.label,
    }
  }
  return { ...TILE_ACTION_TEXTS[state], caption: formatTileCaption(currentTile), href }
}

/**
 * ホームに出す、挑戦中の読解の再開の知らせ（題・設問の数・期限までの残り・行き先）を作る。期限が近ければ（summarizeExpiry の isSoon）時間を出さずに「期限まで 1 時間以内」とし、
 * 急ぎの印（isUrgent）を付ける
 */
export const describeResumableAttempt = (resumable: ResumableAttempt): ResumeNoticeContent => {
  const expirySummary = summarizeExpiry(resumable.remainingMs)
  return {
    attemptId: resumable.attemptId,
    deadline: expirySummary.isSoon ? "期限まで 1 時間以内" : `期限まであと ${expirySummary.hours} 時間`,
    href: `/attempts/${resumable.attemptId}`,
    isUrgent: expirySummary.isSoon,
    questionCount: resumable.questionCount,
    title: `「${resumable.title}」`,
  }
}

/**
 * now を、利用者のタイムゾーン（学習記録と同じ）で見た時（0〜23）にする。ブラウザの時計のタイムゾーンは使わない
 */
export const getHourInTimeZone = (now: Date, timeZone: string): number =>
  Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(now))

/**
 * ホームのルミを眠らせるかを返す。今日まだ学習しておらず、HOME_EVENING_HOUR 時を過ぎていれば true
 */
export const shouldLumiSleep = ({ hasStudiedToday, hour }: { hasStudiedToday: boolean, hour: number }): boolean =>
  !hasStudiedToday && hour >= HOME_EVENING_HOUR

/**
 * 目標の週の進み（進んだ量・目標の量・単位の「問」か「分」）を返す。目標が無い・週の目標か週の進みが無いときは null
 */
export const summarizeWeeklyGoal = (goal: GetUserStatsResponse["goal"]): WeeklyGoalSummary | null => {
  if (!goal || goal.weekly_metric === null || goal.weekly_target === null || goal.weekly_progress === null) return null
  return {
    progress: goal.weekly_progress,
    target: goal.weekly_target,
    unit: goal.weekly_metric === "passages" ? "問" : "分",
  }
}

/**
 * 今日の記録の、週の目標から下の行を畳む開閉の見出しを、予定（hasPlan）と今週のミッション（hasMission）の有無から作る
 */
export const describeTodayDetailsLabel = ({ hasMission, hasPlan }: { hasMission: boolean, hasPlan: boolean }): string => {
  if (hasPlan && hasMission) return "今週の予定・ミッション・単語の復習"
  if (hasPlan) return "今週の予定と単語の復習"
  if (hasMission) return "今週のミッションと単語の復習"
  return "単語の復習"
}

/**
 * ホームで再開を案内する挑戦中の読解を選ぶ。先に期限が切れるもの（api の並びの先頭）を返し、残りは端末の時計ではなく api の server_now から測る。
 * 挑戦中が無ければ null
 */
export const findResumableAttempt = (response: GetInProgressAttemptsResponse): ResumableAttempt | null => {
  // 挑戦中は問題ごとに 1 つずつ、合わせて 2 つ以上ありうる。案内されないまま黙って切れる挑戦を作らないよう、先に期限が切れるものを選ぶ
  const [firstExpiringAttempt] = response.attempts
  if (!firstExpiringAttempt) return null
  return {
    attemptId: firstExpiringAttempt.id,
    questionCount: firstExpiringAttempt.question_count,
    remainingMs: Date.parse(firstExpiringAttempt.expires_at) - Date.parse(response.server_now),
    title: firstExpiringAttempt.passage.title,
  }
}
