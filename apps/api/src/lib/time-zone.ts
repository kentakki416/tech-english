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
