export type TimezoneOption = { label: string, value: string }

export type TimezoneOptionGroups = {
  common: TimezoneOption[]
  others: TimezoneOption[]
}

/**
 * 一覧の先に出すタイムゾーン（利用者の多い日本と、近いアジアの国・地域、海外で働く人の多い国）。
 * UTC 以外は Intl.supportedValuesOf の名前に合わせる。別名（Asia/Kolkata と Asia/Calcutta など）にすると、同じタイムゾーンが 2 つの名前で出るため
 */
const COMMON_TIMEZONES: { name: string, value: string }[] = [
  { name: "日本", value: "Asia/Tokyo" },
  { name: "韓国", value: "Asia/Seoul" },
  { name: "台湾", value: "Asia/Taipei" },
  { name: "中国", value: "Asia/Shanghai" },
  { name: "シンガポール", value: "Asia/Singapore" },
  { name: "オーストラリア東部", value: "Australia/Sydney" },
  { name: "イギリス", value: "Europe/London" },
  { name: "ドイツ", value: "Europe/Berlin" },
  { name: "アメリカ東部", value: "America/New_York" },
  { name: "アメリカ西部", value: "America/Los_Angeles" },
  { name: "協定世界時", value: "UTC" },
]

/**
 * タイムゾーンの選択肢を、よく使うもの（国・地域の名前を添える）と、それ以外（supported の順）に分ける。
 * 今の値がどちらにも無ければ（別名など）よく使うものの先頭に足し、選んでいる値が一覧から消えないようにする
 */
export const groupTimezoneOptions = (current: string, supported: readonly string[]): TimezoneOptionGroups => {
  const commonValues = new Set(COMMON_TIMEZONES.map(({ value }) => value))
  const common = COMMON_TIMEZONES.map(({ name, value }) => ({ label: `${name}（${value}）`, value }))
  const others = supported.filter((value) => !commonValues.has(value)).map((value) => ({ label: value, value }))
  const isListed = commonValues.has(current) || supported.includes(current)
  return { common: isListed ? common : [{ label: current, value: current }, ...common], others }
}
