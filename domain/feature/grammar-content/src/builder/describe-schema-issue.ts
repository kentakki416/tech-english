import type { z } from "zod"

type IssuePath = readonly (number | string)[]

/**
 * 教材を書く人に見せる、YAML の値の種類の呼び方。Zod の型の名前から引く
 */
const VALUE_TYPE_NAMES: Partial<Record<string, string>> = {
  array: "並び（- の箇条書きか [ ]）",
  boolean: "true か false",
  float: "小数",
  integer: "整数",
  null: "空",
  number: "数",
  object: "「項目: 値」のまとまり",
  string: "文字",
}

/**
 * 形の決まり（正規表現）がある欄ごとの書き方。欄の名前から引く
 */
const FORMAT_RULES: Partial<Record<string, string>> = {
  chapters: "章のキー（英小文字・数字・-）で書く",
  id: "英小文字・数字・- で書く",
  key: "英小文字・数字・- で書く。節と章末テストの key は {章のキー}.{節の名前}",
  sections: "{章のキー}.{節の名前}（英小文字・数字・-）で書く",
  src: "/grammar/illustrations/{名前}.svg（.webp・.png も可）で書く",
}

/**
 * 値の中の path の位置にある値を返す。途中が無ければ undefined
 */
export const pickValue = (value: unknown, path: IssuePath): unknown =>
  path.reduce<unknown>((current, segment) => (typeof current === "object" && current !== null ? (current as Record<string, unknown>)[segment] : undefined), value)

/**
 * 欄の呼び方の後ろに文を続ける。呼び方が英数字で終わるときだけ、和文との間に半角の空白を入れる
 */
const joinField = (field: string, text: string): string => (/[A-Za-z0-9_]$/.test(field) ? `${field} ${text}` : `${field}${text}`)

/**
 * path を、教材を書く人に見せる欄の呼び方（`answer`・`choices の 3 つめ`・`answers の 1 つめの 2 つめ`）にする
 */
const describeField = (path: IssuePath): string =>
  path.reduce<string>((label, segment) => (typeof segment === "string" ? segment : joinField(label, `の ${segment + 1} つめ`)), "")

/**
 * 値を、文の中で見せる「」で囲んだ文字列にする
 */
const quoteValue = (value: unknown): string => `「${typeof value === "string" ? value : JSON.stringify(value)}」`

/**
 * 型が違う（invalid_type）ときの文を作る。値が無ければ「無い」、空なら「空」、ほかは書くべき型（一覧から選ぶ欄なら選べる値）と書かれている型を出す
 */
const describeInvalidType = (field: string, issue: z.ZodInvalidTypeIssue): string => {
  if (field === "") return "ファイルが空か、「項目: 値」の形になっていない"
  if (issue.received === "undefined") return joinField(field, "が無い（必ず書く）")
  const expected = VALUE_TYPE_NAMES[issue.expected]
  const received = VALUE_TYPE_NAMES[issue.received] ?? "ほかの形"
  if (expected === undefined) {
    /**
     * 一覧から選ぶ欄（z.enum）に文字でない値を書くと、expected が `'free' | 'pro'` の形で来る
     */
    const options = issue.expected.replace(/'/g, "").replace(/ \| /g, " / ")
    return joinField(field, issue.received === "null" ? `が空（${options} のどれか）` : `は ${options} のどれか（${joinField(received, "が書かれている")}）`)
  }
  if (issue.received === "null") return joinField(field, `が空（${expected}で書く）`)
  /**
   * YAML は引用符の無い 404・true を数・真偽値として読むので、文字の欄なら " で囲めば直る
   */
  const quoteHint = issue.expected === "string" && (issue.received === "number" || issue.received === "boolean") ? "。\" で囲むと文字になる" : ""
  return joinField(field, `は${expected}で書く（${joinField(received, "が書かれている")}${quoteHint}）`)
}

/**
 * 数・文字の長さ・並びの数が決まりの範囲の外（too_small・too_big）のときの文を作る。actual は書かれている値
 */
const describeSizeIssue = (field: string, issue: z.ZodTooBigIssue | z.ZodTooSmallIssue, actual: unknown): string => {
  const isTooSmall = issue.code === "too_small"
  const limit = Number(isTooSmall ? issue.minimum : issue.maximum)
  switch (issue.type) {
  case "array": {
    const count = Array.isArray(actual) ? `（今は ${actual.length} 個）` : ""
    if (issue.exact) return joinField(field, `は ${limit} 個${count}`)
    return joinField(field, `は ${limit} 個${isTooSmall ? "以上" : "まで"}${count}`)
  }
  case "string":
    if (isTooSmall && limit === 1) return joinField(field, "が空")
    return joinField(field, `は ${limit} 文字${isTooSmall ? "以上" : "まで"}${typeof actual === "string" ? `（今は ${actual.length} 文字）` : ""}`)
  default: {
    const bound = isTooSmall ? (issue.inclusive ? "以上" : "より大きい数") : (issue.inclusive ? "以下" : "より小さい数")
    return joinField(field, `は ${limit} ${bound}${typeof actual === "number" ? `（今は ${actual}）` : ""}`)
  }
  }
}

/**
 * スキーマの検査のエラー（Zod の issue）を、教材を書く人に見せる日本語の文にする。どの欄が何で違うかを書き、Zod の英語の文と path は出さない。
 * value は検査した YAML の値で、書かれている値を文に入れるのに使う
 */
export const describeSchemaIssue = (issue: z.ZodIssue, value: unknown): string => {
  const field = describeField(issue.path)
  const actual = pickValue(value, issue.path)
  switch (issue.code) {
  case "custom":
    return issue.message
  case "invalid_type":
    return describeInvalidType(field, issue)
  case "too_small":
  case "too_big":
    return describeSizeIssue(field, issue, actual)
  case "invalid_enum_value":
    return joinField(field, `の${quoteValue(issue.received)}は使えない（${issue.options.join(" / ")} のどれか）`)
  case "invalid_union_discriminator":
    return actual === undefined
      ? joinField(field, `が無い（${issue.options.join(" / ")} のどれか）`)
      : joinField(field, `の${quoteValue(actual)}は使えない（${issue.options.join(" / ")} のどれか）`)
  case "invalid_string": {
    const fieldName = [...issue.path].reverse().find((segment): segment is string => typeof segment === "string") ?? ""
    return joinField(field, `の${quoteValue(actual)}は形が違う（${FORMAT_RULES[fieldName] ?? "手引きの決まりを見る"}）`)
  }
  case "unrecognized_keys":
    return `知らない項目 ${issue.keys.join("・")}（書き間違いか、ここには書けない項目）`
  default:
    return field === "" ? "ファイルの書き方が決まりと違う" : joinField(field, "の書き方が決まりと違う")
  }
}
