// Client Component からも使うので `server-only` を付けない

const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"]

/**
 * 秒を `m:ss` にする（負の値は `-m:ss`）
 */
export const formatSeconds = (totalSeconds: number): string => {
  const sign = totalSeconds < 0 ? "-" : ""
  const absoluteSeconds = Math.abs(totalSeconds)
  return `${sign}${Math.floor(absoluteSeconds / 60)}:${String(absoluteSeconds % 60).padStart(2, "0")}`
}

const SECONDS_PER_MINUTE = 60

/**
 * 学習秒数を分にする。端数は切り捨てる（api の週の目標の進捗と同じ）
 */
const convertStudySecondsToMinutes = (studySeconds: number): number => Math.floor(studySeconds / SECONDS_PER_MINUTE)

/**
 * 学習はしているが、分に切り捨てると 0 分になる（0 秒より多く 60 秒未満）かを返す
 */
const isUnderOneMinute = (studySeconds: number): boolean => studySeconds > 0 && studySeconds < SECONDS_PER_MINUTE

/**
 * 学習秒数を `12 分` にする。0 秒より多く 60 秒未満は `1 分未満`
 */
export const formatStudyMinutes = (studySeconds: number): string =>
  isUnderOneMinute(studySeconds) ? "1 分未満" : `${convertStudySecondsToMinutes(studySeconds)} 分`

/**
 * 学習カレンダーの 1 日の要約。「読解 1 問、単語 12 枚、文法 2 節、章末テスト 1 回、7 分」のように、0 の項目は出さない。学習していない日は空文字。
 * 学習した日の秒数が 0（単語帳を 1 秒未満ずつ答えた）でも「0 分」にせず「1 分未満」と出す
 */
export const formatStudyDaySummary = (day: {
  attempt_count: number
  card_count: number
  grammar_section_count: number
  grammar_test_count: number
  study_seconds: number
}): string => {
  const items = [
    day.attempt_count > 0 ? `読解 ${day.attempt_count} 問` : null,
    day.card_count > 0 ? `単語 ${day.card_count} 枚` : null,
    day.grammar_section_count > 0 ? `文法 ${day.grammar_section_count} 節` : null,
    day.grammar_test_count > 0 ? `章末テスト ${day.grammar_test_count} 回` : null,
  ].filter((item): item is string => item !== null)
  if (items.length === 0) return ""
  return [...items, day.study_seconds > 0 ? formatStudyMinutes(day.study_seconds) : "1 分未満"].join("、")
}

/**
 * 学習秒数を `9 時間 12 分` にする（ちょうどの時間は `9 時間`、1 時間未満は `12 分`、0 秒より多く 60 秒未満は `1 分未満`）
 */
export const formatStudyTime = (studySeconds: number): string => {
  if (isUnderOneMinute(studySeconds)) return "1 分未満"
  const minutes = convertStudySecondsToMinutes(studySeconds)
  const hours = Math.floor(minutes / 60)
  if (hours === 0) return `${minutes} 分`
  const remainingMinutes = minutes % 60
  return remainingMinutes === 0 ? `${hours} 時間` : `${hours} 時間 ${remainingMinutes} 分`
}

/**
 * `YYYY-MM-DD` を、その日の 0 時（UTC）の Date にする。曜日を端末のタイムゾーンに左右されずに求められる
 */
const convertDateStringToUtcDate = (date: string): Date => new Date(`${date}T00:00:00Z`)

/**
 * `YYYY-MM-DD` を `10月10日（土）` にする
 */
export const formatDayLabel = (date: string): string => {
  const utcDate = convertDateStringToUtcDate(date)
  return `${utcDate.getUTCMonth() + 1}月${utcDate.getUTCDate()}日（${WEEKDAY_LABELS[utcDate.getUTCDay()]}）`
}

/**
 * `YYYY-MM-DD` を `12/16` にする
 */
export const formatMonthSlashDay = (date: string): string => {
  const utcDate = convertDateStringToUtcDate(date)
  return `${utcDate.getUTCMonth() + 1}/${utcDate.getUTCDate()}`
}

/**
 * 正答率を `85%` の形の文字列にする。設問が 0 問で正答率が無い（null）ときは `—` を返す
 */
export const formatAccuracyPercent = (accuracyPercent: number | null): string => (accuracyPercent === null ? "—" : `${accuracyPercent}%`)

/**
 * `YYYY-MM-DD` を `2026年10月10日（土）` にする
 */
export const formatDateHeading = (date: string): string =>
  `${convertDateStringToUtcDate(date).getUTCFullYear()}年${formatDayLabel(date)}`

/**
 * 選択肢の番号（0 始まり）を、記号の A・B・C… にする
 */
export const formatChoiceLetter = (index: number): string => String.fromCharCode("A".charCodeAt(0) + index)

/**
 * 時刻（ISO 8601）を、利用者のタイムゾーンの日付の `12月3日` にする
 */
export const formatMonthDayInTimeZone = (dateTime: string, timeZone: string): string => {
  const dateParts = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "numeric", timeZone }).formatToParts(new Date(dateTime))
  /**
   * 整形した日付から、月か日の数字を取り出す。無ければ空文字
   */
  const findPart = (type: "day" | "month") => dateParts.find(part => part.type === type)?.value ?? ""
  return `${findPart("month")}月${findPart("day")}日`
}

/**
 * 時刻（ISO 8601）を、利用者のタイムゾーンの日時の `2027年1月31日 23:59` にする（時は 24 時制で 2 桁）
 */
export const formatDateTimeInTimeZone = (dateTime: string, timeZone: string): string => {
  const dateParts = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "numeric",
    timeZone,
    year: "numeric",
  }).formatToParts(new Date(dateTime))
  /**
   * 整形した日時から、その種類の数字を取り出す。無ければ空文字
   */
  const findPart = (type: "day" | "hour" | "minute" | "month" | "year") => dateParts.find(part => part.type === type)?.value ?? ""
  return `${findPart("year")}年${findPart("month")}月${findPart("day")}日 ${findPart("hour")}:${findPart("minute")}`
}

/**
 * 時刻（ISO 8601）を、利用者のタイムゾーンの日付の `2027-01-31` にする
 */
export const formatIsoDateInTimeZone = (dateTime: string, timeZone: string): string => {
  const dateParts = new Intl.DateTimeFormat("en-US", { day: "2-digit", month: "2-digit", timeZone, year: "numeric" }).formatToParts(new Date(dateTime))
  /**
   * 整形した日付から、その種類の数字を取り出す。無ければ空文字
   */
  const findPart = (type: "day" | "month" | "year") => dateParts.find(part => part.type === type)?.value ?? ""
  return `${findPart("year")}-${findPart("month")}-${findPart("day")}`
}

/**
 * 時刻（ISO 8601）を、利用者のタイムゾーンの日付の `2027年1月31日` にする
 */
export const formatDateInTimeZone = (dateTime: string, timeZone: string): string => {
  const [datePart = ""] = formatDateTimeInTimeZone(dateTime, timeZone).split(" ")
  return datePart
}

/**
 * 金額（円）を、3 桁ごとに区切った `7,800 円` にする。数字と「円」の間は改行しない空白（U+00A0）
 */
export const formatYen = (amount: number): string => `${amount.toLocaleString("ja-JP")}\u00a0円`

/**
 * 時刻を、端末のタイムゾーンの `19:19:54` にする（24 時制で、時・分・秒は 2 桁）
 */
export const formatClockTime = (date: Date): string =>
  [date.getHours(), date.getMinutes(), date.getSeconds()].map(part => String(part).padStart(2, "0")).join(":")

/**
 * 横に動く区画の読み上げの名前を、種類（表・コード）と見分けるための語から「表：能動態・受動態」の形にする。空の語は飛ばし、語が無ければ種類だけにする
 */
export const formatScrollRegionLabel = (kind: "コード" | "表", titles: string[]): string => {
  const trimmedTitles = titles.map(title => title.trim()).filter(title => title !== "")
  return trimmedTitles.length === 0 ? kind : `${kind}：${trimmedTitles.join("・")}`
}
