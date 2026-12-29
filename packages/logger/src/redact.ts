import type { LogMetadata } from "./interface"

/**
 * ログ出力時にマスクする機密キー。
 * accessToken / refreshToken / password などをうっかり metadata に含めても
 * 平文で出力されないようにするためのデフォルトの除外キー集合。
 */
export const REDACT_KEYS = [
  "accessToken",
  "authorization",
  "password",
  "refreshToken",
  "secret",
  "token",
] as const

const REDACTED = "[REDACTED]"

const REDACT_KEYS_LOWER = new Set<string>(
  REDACT_KEYS.map((key) => key.toLowerCase()),
)

/**
 * local part・ドメインの長さを RFC の上限で絞る。絞らないと、`@` を含む長い文字列で、開始位置ごとに末尾まで読み直して遅くなる
 */
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,63}/g

/**
 * 英数字の並びの途中からは始めない。始めると、`eyJ` を繰り返す長い文字列で、開始位置ごとに末尾まで読み直して遅くなる。
 * URL エンコードした文字列（`token%3DeyJ…`）の JWT も伏せるため、`%` と 16 進 2 桁の後からは始める
 */
const JWT_PATTERN = /(?:(?<![A-Za-z0-9_-])|(?<=%[0-9A-Fa-f]{2}))eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g

const BEARER_TOKEN_PATTERN = /(\bbearer\s+)[A-Za-z0-9._~+/=-]+/gi

const MIN_CARD_NUMBER_DIGITS = 13

const MAX_CARD_NUMBER_DIGITS = 19

/**
 * カード番号の数字の間に、1 つずつ挟んでよい区切り
 */
const CARD_NUMBER_SEPARATOR = "[ -]"

/**
 * 区切りを 1 つずつ挟んで続く、数字の並び全体
 */
const DIGIT_RUN_PATTERN = new RegExp(`(?<!\\d${CARD_NUMBER_SEPARATOR}?)\\d(?:${CARD_NUMBER_SEPARATOR}?\\d)*`, "g")

/**
 * 区切りで分けた塊の桁数を `-` でつないだものが、カードに印字される番号の並びか。4 桁ずつで最後の塊だけ 1〜4 桁のもの
 * （Visa・Mastercard・JCB・Discover）と、Amex・Diners の 4-6-5・4-6-4
 */
const CARD_NUMBER_GROUP_LAYOUT_PATTERN = /^4(?:-4)+(?:-[1-4])?$|^4-6-[45]$/

const LETTER_PATTERN = /[A-Za-z]/

/**
 * 伏せる値が入りうる文字列か
 */
const MAY_CONTAIN_SENSITIVE_TEXT_PATTERN = new RegExp(
  `@|eyJ|bearer|\\d(?:${CARD_NUMBER_SEPARATOR}?\\d){${MIN_CARD_NUMBER_DIGITS - 1}}`,
  "i",
)

const CIRCULAR = "[Circular]"

/**
 * 数字の並びが Luhn の検査に通るかを返す
 */
const isLuhnValid = (digits: string): boolean => {
  let sum = 0
  for (let index = 0; index < digits.length; index += 1) {
    const digit = Number(digits[digits.length - 1 - index])
    const weightedDigit = index % 2 === 1 ? digit * 2 : digit
    sum += weightedDigit > 9 ? weightedDigit - 9 : weightedDigit
  }
  return sum % 10 === 0
}

/**
 * 数字の並び（区切りを除いたもの）がカード番号かを返す。主なブランド（Visa・Mastercard・Amex・JCB・Diners・Discover）の先頭の数字
 * （3〜6、2221〜2720）で始まり、Luhn の検査に通るものをカード番号とする
 */
const isCardNumber = (digits: string): boolean => {
  /**
   * Luhn だけでは、13 桁以上の ID や時刻（ミリ秒の epoch）の 1 割が通ってしまう。先頭の数字で絞り、1 で始まる時刻などを外す
   */
  const prefix = Number(digits.slice(0, 4))
  const hasBrandPrefix = /^[3-6]/.test(digits) || (prefix >= 2221 && prefix <= 2720)
  return hasBrandPrefix && isLuhnValid(digits)
}

/**
 * 区切りで分けた塊の桁数の並び（groupLengths）が、カード番号の並びかを返す。区切りの無い 1 つの塊は桁数によらず通し、
 * 2 つ以上の塊はカードに印字される並び（CARD_NUMBER_GROUP_LAYOUT_PATTERN）だけを通す
 */
const isCardNumberGroupLayout = (groupLengths: number[]): boolean =>
  groupLengths.length === 1 || CARD_NUMBER_GROUP_LAYOUT_PATTERN.test(groupLengths.join("-"))

/**
 * 数字の塊の並び（digitGroups）を start 番目から続けてつなぎ、塊の桁数がカード番号の並びで、13〜19 桁のカード番号になるところまでの、
 * 最後の塊の番号を返す。カード番号になるつなぎ方が複数あれば長いほうを返し、無ければ undefined を返す
 */
const findCardNumberEndIndex = (digitGroups: string[], start: number): number | undefined => {
  let digits = ""
  const groupLengths: number[] = []
  let cardNumberEndIndex: number | undefined
  for (
    let index = start;
    index < digitGroups.length && digits.length + digitGroups[index].length <= MAX_CARD_NUMBER_DIGITS;
    index += 1
  ) {
    digits += digitGroups[index]
    groupLengths.push(digitGroups[index].length)
    /**
     * 英文の中で空白を挟んで並ぶ数（`1 2 3 … 20`・ポート番号・HTTP のステータスコード）は、つなぐと Luhn の検査に通ることがある。
     * 塊の桁数の並びで、カードに印字される番号だけに絞る
     */
    if (digits.length >= MIN_CARD_NUMBER_DIGITS && isCardNumberGroupLayout(groupLengths) && isCardNumber(digits)) {
      cardNumberEndIndex = index
    }
  }
  return cardNumberEndIndex
}

/**
 * text の offset から始まる数字の並び（digitRun）のうち、区切りで分けた塊を続けてつなぐとカード番号になる部分を `[REDACTED]` にして返す。
 * 区切りの無い 20 桁以上の塊と、英字に接した先頭・末尾の塊は、カード番号に含めない
 */
const redactCardNumbersInDigitRun = (digitRun: string, offset: number, text: string): string => {
  /**
   * 数字の並びは数字と区切りだけでできているので、数字でない文字が区切り
   */
  const digitGroups = digitRun.split(/\D/)
  const separators = digitRun.match(/\D/g) ?? []
  /**
   * 英字に接した塊は、UUID・trace ID などの英数字の ID の一部なので外す
   */
  const firstCardGroupIndex = LETTER_PATTERN.test(text.charAt(offset - 1)) ? 1 : 0
  const cardGroups = LETTER_PATTERN.test(text.charAt(offset + digitRun.length)) ? digitGroups.slice(0, -1) : digitGroups
  const outputs: string[] = []
  let index = 0
  while (index < digitGroups.length) {
    const cardNumberEndIndex = index >= firstCardGroupIndex ? findCardNumberEndIndex(cardGroups, index) : undefined
    const groupEndIndex = cardNumberEndIndex ?? index
    outputs.push(cardNumberEndIndex === undefined ? digitGroups[index] : REDACTED, separators[groupEndIndex] ?? "")
    index = groupEndIndex + 1
  }
  return outputs.join("")
}

/**
 * 文字列の中の email・JWT・Bearer トークン（`Bearer` の後の部分）・カード番号を `[REDACTED]` にした文字列を返す。ほかの部分は残す
 */
export const redactSensitiveText = (text: string): string => {
  /**
   * ログのたびに走るので、当たらない文字列には、ほかの正規表現を当てずに返す
   */
  if (!MAY_CONTAIN_SENSITIVE_TEXT_PATTERN.test(text)) {
    return text
  }
  return text
    .replace(JWT_PATTERN, REDACTED)
    .replace(BEARER_TOKEN_PATTERN, `$1${REDACTED}`)
    .replace(EMAIL_PATTERN, REDACTED)
    .replace(DIGIT_RUN_PATTERN, redactCardNumbersInDigitRun)
}

/**
 * pino の redact に渡す、機密キー（REDACT_KEYS）のパスを作る。top-level（例: `password`）と 1 階層ネスト（例: `*.password`）の両方をカバーする
 */
export const buildPinoRedactPaths = (): string[] =>
  REDACT_KEYS.flatMap((key) => [key, `*.${key}`])

/**
 * 値の中の機密キー（REDACT_KEYS。大文字小文字を区別しない）の値を `[REDACTED]` にし、ほかの文字列の中の email・JWT などを
 * redactSensitiveText で伏せた写しを、配列・オブジェクトの中までたどって返す。Error は message と stack だけを写す。
 * ancestors は、たどっている途中のオブジェクトで、そこへ戻る参照は `[Circular]` にする
 */
const redactValue = (value: unknown, ancestors: Set<object>): unknown => {
  if (typeof value === "string") {
    return redactSensitiveText(value)
  }
  if (value === null || typeof value !== "object") {
    return value
  }
  if (ancestors.has(value)) {
    return CIRCULAR
  }
  /**
   * message と stack は列挙できないプロパティなので、写さないと `{}` になる
   */
  if (value instanceof Error) {
    return { message: redactSensitiveText(value.message), stack: value.stack && redactSensitiveText(value.stack) }
  }
  ancestors.add(value)
  const redactedValue = redactObjectChildren(value, ancestors)
  ancestors.delete(value)
  return redactedValue
}

/**
 * 配列・オブジェクトの子を redactValue で伏せた写しを返す。オブジェクトのキーの中の email なども伏せる。`toJSON` を持つ値（Date など）は、その結果を伏せる
 */
const redactObjectChildren = (value: object, ancestors: Set<object>): unknown => {
  if ("toJSON" in value && typeof value.toJSON === "function") {
    return redactValue(value.toJSON(), ancestors)
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, ancestors))
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      redactSensitiveText(key),
      REDACT_KEYS_LOWER.has(key.toLowerCase()) ? REDACTED : redactValue(child, ancestors),
    ]),
  )
}

/**
 * metadata の中の機密キーの値と、文字列の中の email・JWT などを伏せたコピーを返す。metadata が無ければそのまま返す
 */
export const redactMetadata = (
  metadata?: LogMetadata,
): LogMetadata | undefined => {
  if (!metadata) {
    return metadata
  }
  return redactValue(metadata, new Set()) as LogMetadata
}
