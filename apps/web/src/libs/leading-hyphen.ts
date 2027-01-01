/**
 * 文の部品。isLeadingHyphenWord は、text が語頭のハイフンとその後ろの英字（`-ing`・`--verbose`）のとき true
 */
export type LeadingHyphenTextPart = {
  isLeadingHyphenWord: boolean
  text: string
}

/**
 * 英字・数字・ハイフンの後ろでないハイフンの連なりと、その後ろの英字。`long-running` のような語の中のハイフンは含めない
 */
const LEADING_HYPHEN_WORD_PATTERN = /((?<![A-Za-z0-9-])-+[A-Za-z]+)/

/**
 * 文を、語頭のハイフンとその後ろの英字（`-ing`・`--verbose`）の部品と、それ以外の部品に分けて返す。空の部品は除く
 */
export const splitLeadingHyphenWords = (text: string): LeadingHyphenTextPart[] =>
  // 捕捉グループつきの split は、奇数番目に区切り（= 語頭のハイフンの語）が入る
  text
    .split(LEADING_HYPHEN_WORD_PATTERN)
    .map((part, index) => ({ isLeadingHyphenWord: index % 2 === 1, text: part }))
    .filter(part => part.text.length > 0)
