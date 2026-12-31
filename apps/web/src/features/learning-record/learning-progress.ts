import type { GetUserProgressResponse } from "@repo/api-schema"

import { formatAccuracyPercent, formatDayLabel, formatMonthSlashDay } from "@/libs/format"

export type LearningProgress = GetUserProgressResponse

export type PathForecast = NonNullable<LearningProgress["forecast"]>

export type PathForecastUnit = PathForecast["units"][number]

export type XpWeek = LearningProgress["xp_weeks"][number]

export type PathUnitState = LearningProgress["mastery"]["path"]["unit_states"][number]

/**
 * 目標日が無いときに、見通しの帯と一覧に出すユニットの数
 */
const DEFAULT_FORECAST_UNIT_COUNT = 3

/**
 * 見通しの帯と一覧に出すユニットの数の上限（帯の目盛りが詰まりすぎないようにする）
 */
const MAX_FORECAST_UNIT_COUNT = 6

/**
 * 週ごとの推移の棒の、日付を添える間隔（週）
 */
const TREND_LABEL_INTERVAL_WEEKS = 4

/**
 * 値がある週の棒の一番低い高さ（%）。少ない週も 0 の週と見分けられるようにする
 */
const MIN_TREND_BAR_PERCENT = 4

const MILLISECONDS_PER_DAY = 86_400_000

export const PATH_UNIT_STATE_LABELS: Record<PathUnitState, string> = {
  completed: "終えた",
  current: "学習中",
  locked: "Pro",
  stranded: "残りのマスあり",
  upcoming: "これから",
}

/**
 * `YYYY-MM-DD` の from から to までの日数を返す（同じ日なら 0）
 */
const countDaysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MILLISECONDS_PER_DAY)

/**
 * 見通しの帯と一覧に出すユニットを返す。目標日までに終わるユニットがあれば、その次のユニットまで、無ければ先頭から DEFAULT_FORECAST_UNIT_COUNT 個（どちらも MAX_FORECAST_UNIT_COUNT 個まで）
 */
export const listForecastUnitsToShow = (forecast: PathForecast): PathForecastUnit[] => {
  const targetIndex = forecast.units.findIndex(unit => unit.unit_number === forecast.target_unit_number)
  const count = targetIndex === -1 ? DEFAULT_FORECAST_UNIT_COUNT : targetIndex + 2
  return forecast.units.slice(0, Math.min(count, MAX_FORECAST_UNIT_COUNT))
}

/**
 * 見通しの 1 行目の文を、文節ごとに分けて返す。目標日までに終わるユニットがあればそのユニット、無ければ次に終わるユニットの見込みの日
 * （`予定どおりに学ぶと` `ユニット 2 は` `12/16 ごろ`）。見通すユニットが無ければ、鍵のユニットが残っていれば Pro で進めること、そうでなければパスを終えたことを返す
 */
export const listForecastHeadlinePhrases = (forecast: PathForecast): string[] => {
  const unit = forecast.units.find(candidate => candidate.unit_number === forecast.target_unit_number) ?? forecast.units[0]
  if (unit) return ["予定どおりに学ぶと", `ユニット ${unit.unit_number} は`, `${formatMonthSlashDay(unit.completion_date)} ごろ`]
  if (forecast.locked_unit_count > 0) return ["残りのユニットは", "Pro のプランで", "進めます"]
  return ["パスのユニットを", "すべて終えました"]
}

/**
 * 目標日に対する見込みの文を返す。目標日が無ければ目標日を決める案内、過ぎていればそのこと、目標日までに終わるユニットがあればその番号、
 * 無ければ次のユニットが間に合わないことを返す。見通すユニットが無ければ null
 */
export const describeForecastTarget = (forecast: PathForecast, today: string): string | null => {
  if (forecast.units.length === 0) return null
  if (forecast.target_date === null) return "目標日を決めると、目標日までにどのユニットまで進むかが出ます。"
  const targetLabel = formatMonthSlashDay(forecast.target_date)
  if (forecast.target_date < today) return `目標日（${targetLabel}）を過ぎています。`
  if (forecast.target_unit_number !== null) return `目標日 ${targetLabel} までに、ユニット ${forecast.target_unit_number} まで終えられる見込みです。`
  return `目標日 ${targetLabel} までには、ユニット ${forecast.units[0].unit_number} を終えられない見込みです。`
}

export type ForecastTimeline = {
  endDate: string
  /**
   * 帯の左端（今日）からの位置（%）
   */
  markers: { percent: number; unitNumber: number }[]
  /**
   * 目標日の位置（%）。目標日が無い・今日以前なら null
   */
  targetPercent: number | null
}

/**
 * 見通しの帯（左端が今日、右端が出すユニットの最後の日と目標日の遅い方）に、ユニットが終わる日と目標日を置く位置を求める。出すユニットが無ければ null
 */
export const buildForecastTimeline = (forecast: PathForecast, today: string): ForecastTimeline | null => {
  const units = listForecastUnitsToShow(forecast)
  const lastUnit = units[units.length - 1]
  if (!lastUnit) return null
  const upcomingTargetDate = forecast.target_date !== null && forecast.target_date > today ? forecast.target_date : null
  const endDate = upcomingTargetDate !== null && upcomingTargetDate > lastUnit.completion_date ? upcomingTargetDate : lastUnit.completion_date
  const spanDays = Math.max(countDaysBetween(today, endDate), 1)
  /**
   * 日付を帯の左端からの位置（%）にする
   */
  const convertDateToPercent = (date: string): number => (countDaysBetween(today, date) / spanDays) * 100
  return {
    endDate,
    markers: units.map(unit => ({ percent: convertDateToPercent(unit.completion_date), unitNumber: unit.unit_number })),
    targetPercent: upcomingTargetDate === null ? null : convertDateToPercent(upcomingTargetDate),
  }
}

export type XpTrendBar = {
  /**
   * 読み上げの文（`9月21日（月）からの週 20 XP`。今週は `（今週）` を添える）
   */
  description: string
  heightPercent: number
  isThisWeek: boolean
  /**
   * 棒の下に添える文字。添えない棒は null
   */
  label: string | null
  start: string
  xp: number
}

/**
 * 週ごとの推移（古い順に weekCount 週。最後が今週）の index 番目の棒の下に添える文字を返す。今週は `今週`、TREND_LABEL_INTERVAL_WEEKS 週おきに週の始まりの日（`9/21`）、ほかは null
 */
export const formatTrendBarLabel = ({ index, start, weekCount }: { index: number, start: string, weekCount: number }): string | null => {
  if (index === weekCount - 1) return "今週"
  return index % TREND_LABEL_INTERVAL_WEEKS === 0 ? formatMonthSlashDay(start) : null
}

/**
 * 推移の棒の高さ（%）を返す。一番大きい値（maxValue）を 100% にし、値が 0・null なら 0、値があれば低くても見える高さにする
 */
export const calculateTrendBarHeightPercent = (value: number | null, maxValue: number): number =>
  value === null || value === 0 || maxValue === 0 ? 0 : Math.max((value / maxValue) * 100, MIN_TREND_BAR_PERCENT)

/**
 * 週ごとの XP（古い順。最後が今週）を、XP の推移の棒にする。高さは一番多い週を 100% にし、XP のある週は低くても見えるようにする
 */
export const buildXpTrendBars = (weeks: readonly XpWeek[]): XpTrendBar[] => {
  const maxXp = Math.max(...weeks.map(week => week.xp), 0)
  return weeks.map((week, index) => {
    const isThisWeek = index === weeks.length - 1
    return {
      description: `${formatDayLabel(week.start)}からの週${isThisWeek ? "（今週）" : ""} ${week.xp} XP`,
      heightPercent: calculateTrendBarHeightPercent(week.xp, maxXp),
      isThisWeek,
      label: formatTrendBarLabel({ index, start: week.start, weekCount: weeks.length }),
      start: week.start,
      xp: week.xp,
    }
  })
}

/**
 * 週ごとの XP に 1 つでも XP があるかを返す
 */
export const hasAnyXp = (weeks: readonly XpWeek[]): boolean => weeks.some(week => week.xp > 0)

/**
 * 学習パスの到達度の大きな数字（value）と後ろの言葉（suffix）を返す。現在地のユニットがあれば `ユニット 2` と `を学習中`（マスを 1 つも埋めていなければ `はこれから`）、
 * 全部のユニットを終えていれば `すべて` と `終えました`、進めるマスが無く取り残しのあるユニットがあればその数と `ユニットに残りのマスあり`、
 * それ以外（残りが鍵だけ・ユニットが無い）は `—` と空
 */
export const describePathReachFigure = (path: LearningProgress["mastery"]["path"]): { suffix: string; value: string } => {
  if (path.current_unit_number !== null) {
    return { suffix: path.has_started ? "を学習中" : "はこれから", value: `ユニット ${path.current_unit_number}` }
  }
  if (path.unit_states.length > 0 && path.completed_unit_count === path.unit_states.length) return { suffix: "終えました", value: "すべて" }
  const strandedUnitCount = path.unit_states.filter(state => state === "stranded").length
  if (strandedUnitCount > 0) return { suffix: "ユニットに残りのマスあり", value: String(strandedUnitCount) }
  return { suffix: "", value: "—" }
}

/**
 * 到達度の読解のカードの、数字の下の説明を 2 行で返す。1 行目は解いた問題と挑戦した回数（解き直しを含む。`解いた問題（挑戦 12 回）`）、
 * 2 行目は正答率とアシストなしの正答率（`正答率 72% · アシストなしでは 65%`。「·」の前は折り返さない空白）。まだ挑戦していなければ、挑戦した回数とアシストなしの正答率を添えない
 */
export const describeReadingMasteryCaptions = ({
  accuracyPercent,
  attemptCount,
  noAssistAccuracyPercent,
}: {
  accuracyPercent: number | null
  attemptCount: number
  noAssistAccuracyPercent: number | null
}): [string, string] => {
  const accuracy = `正答率 ${formatAccuracyPercent(accuracyPercent)}`
  if (attemptCount === 0) return ["解いた問題", accuracy]
  return [`解いた問題（挑戦 ${attemptCount} 回）`, `${accuracy}\u00A0· アシストなしでは ${formatAccuracyPercent(noAssistAccuracyPercent)}`]
}
