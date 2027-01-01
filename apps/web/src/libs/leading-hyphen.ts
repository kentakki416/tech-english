/**
 * 文の部品。isNowrapWord は、text がハイフンの後で折らない語（語頭のハイフンとその後ろの英字 `-ing`・`--verbose`、数字の間のハイフンの語 `13-1`）のとき true
 */
export type LeadingHyphenTextPart = {
  isNowrapWord: boolean
  text: string
}

/**
 * 英字・数字・ハイフンの後ろでないハイフンの連なりとその後ろの英字（`-ing`）と、数字をハイフンでつないだ語（節の番号 `13-1`）。
 * `long-running` のような語の中のハイフンと、`UTF-8` のような英字と数字の間のハイフンは含めない
 */
const NOWRAP_HYPHEN_WORD_PATTERN = /((?<![A-Za-z0-9-])-+[A-Za-z]+|\d+(?:-\d+)+)/

/**
 * 文を、ハイフンの後で折らない語（語頭のハイフンとその後ろの英字 `-ing`・`--verbose`、数字の間のハイフンの語 `13-1`）の部品と、それ以外の部品に分けて返す。空の部品は除く
 */
export const splitLeadingHyphenWords = (text: string): LeadingHyphenTextPart[] =>
  // 捕捉グループつきの split は、奇数番目に区切り（= ハイフンの後で折らない語）が入る
  text
    .split(NOWRAP_HYPHEN_WORD_PATTERN)
    .map((part, index) => ({ isNowrapWord: index % 2 === 1, text: part }))
    .filter(part => part.text.length > 0)
