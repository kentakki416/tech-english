/**
 * 時刻を、タイムゾーンの地域での日付（YYYY-MM-DD）にする。タイムゾーン名が不正なら RangeError を throw する
 */
export const formatDateInTimeZone = (instant: Date, timeZone: string): string => {
  /**
   * formatToParts で year / month / day を取り出して組み立てる（ロケールごとの区切り文字や並び順に依存しないため）
   */
  const parts = new Intl.DateTimeFormat("en-US", { day: "2-digit", month: "2-digit", timeZone, year: "numeric" }).formatToParts(instant)
  /**
   * 日付の部品から type（year・month・day）の値を取り出す。無ければ throw する
   */
  const findPart = (type: Intl.DateTimeFormatPartTypes): string => {
    const value = parts.find((part) => part.type === type)?.value
    if (value === undefined) throw new Error(`Missing ${type} in formatted date: timeZone=${timeZone}`)
    return value
  }
  return `${findPart("year")}-${findPart("month")}-${findPart("day")}`
}

/**
 * 時刻を、タイムゾーンの地域での時刻（HH:mm。24 時間制で 0 時は 00）にする。タイムゾーン名が不正なら RangeError を throw する
 */
export const formatTimeInTimeZone = (instant: Date, timeZone: string): string => {
  /**
   * hourCycle: "h23" を指定しないと、en-US では 0 時が 24 になる実装がある
   */
  const parts = new Intl.DateTimeFormat("en-US", { hour: "2-digit", hourCycle: "h23", minute: "2-digit", timeZone }).formatToParts(instant)
  /**
   * 時刻の部品から type（hour・minute）の値を取り出す。無ければ throw する
   */
  const findPart = (type: Intl.DateTimeFormatPartTypes): string => {
    const value = parts.find((part) => part.type === type)?.value
    if (value === undefined) throw new Error(`Missing ${type} in formatted time: timeZone=${timeZone}`)
    return value
  }
  return `${findPart("hour")}:${findPart("minute")}`
}

/**
 * 日付（YYYY-MM-DD）の 0 時を、UTC からのずれが utcOffset（例 "+09:00"）の地域で見た時刻にして返す。夏時間の無いタイムゾーンにだけ使う
 */
export const convertDateToStartInstant = (date: string, utcOffset: string): Date => new Date(`${date}T00:00:00${utcOffset}`)

const HOUR_MILLISECONDS = 3_600_000

/**
 * 時刻での、タイムゾーンの地域の UTC からのずれ（ミリ秒。東が正）を返す。タイムゾーン名が不正なら RangeError を throw する
 */
const calculateUtcOffsetMilliseconds = (instant: Date, timeZone: string): number => {
  const parts = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    second: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(instant)
  /**
   * 日時の部品から type の値を数で取り出す。無ければ throw する
   */
  const findNumber = (type: Intl.DateTimeFormatPartTypes): number => {
    const value = parts.find((part) => part.type === type)?.value
    if (value === undefined) throw new Error(`Missing ${type} in formatted date-time: timeZone=${timeZone}`)
    return Number(value)
  }
  const localMilliseconds = Date.UTC(findNumber("year"), findNumber("month") - 1, findNumber("day"), findNumber("hour"), findNumber("minute"), findNumber("second"))
  /**
   * 地域の時刻は秒までしか取れないので、時刻のミリ秒を落として比べる
   */
  return localMilliseconds - (instant.getTime() - instant.getUTCMilliseconds())
}

/**
 * 時刻をタイムゾーンの地域で見た日の、次の日の始まり（最初の 0 時。0 時が無い日は日付が変わった時刻）を返す。タイムゾーン名が不正なら RangeError を throw する
 */
export const calculateNextDayStart = (instant: Date, timeZone: string): Date => {
  const today = formatDateInTimeZone(instant, timeZone)
  /**
   * 夏時間の始まりで 0 時が無い日と、終わりで 0 時が 2 回ある日があるので、0 時を直に求めず、今日の 23 時の 1 時間後にする
   */
  const lastHourLocalMilliseconds = Date.parse(`${today}T23:00:00.000Z`)
  /**
   * 今と 23 時の間でずれが変わる日（夏時間の始まり・終わり）があるので、今のずれで求めた 23 時のずれで求め直す
   */
  const roughLastHourMilliseconds = lastHourLocalMilliseconds - calculateUtcOffsetMilliseconds(instant, timeZone)
  const lastHourMilliseconds = lastHourLocalMilliseconds - calculateUtcOffsetMilliseconds(new Date(roughLastHourMilliseconds), timeZone)
  const nextDayStart = new Date(lastHourMilliseconds + HOUR_MILLISECONDS)
  /**
   * 夏時間が 24 時に終わる日（America/Santiago・Africa/Cairo）は 23 時が 2 回あり、1 回目の 23 時の 1 時間後はまだ今日の 2 回目の 23 時なので、もう 1 時間進める
   */
  return formatDateInTimeZone(nextDayStart, timeZone) === today ? new Date(nextDayStart.getTime() + HOUR_MILLISECONDS) : nextDayStart
}
