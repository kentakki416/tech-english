/**
 * 和訳の文の部品。isCode はインラインコード（バッククォートを除いた中身）
 */
export type TranslationPart = {
  isCode: boolean
  text: string
}

/**
 * 改行を含まない、対になったバッククォート（api のセグメント分割と同じ条件）
 */
const INLINE_CODE_PATTERN = /(`[^`\n]+`)/

/**
 * 和訳（translation_ja）の文を、インラインコード（バッククォートを除いた中身）とそれ以外の部品に分けて返す。空の部品は除く
 */
export const splitInlineCode = (text: string): TranslationPart[] =>
  /**
   * 捕捉グループつきの split は、奇数番目に区切り（= インラインコード）が入る
   */
  text
    .split(INLINE_CODE_PATTERN)
    .map((part, index) => (index % 2 === 1 ? { isCode: true, text: part.slice(1, -1) } : { isCode: false, text: part }))
    .filter(part => part.text.length > 0)

/**
 * 英和辞書（EJDict-hand）の意味の文字列を、語義の区切りの ` / ` で語義ごとに分け、空の語義を除いて返す
 */
export const splitDictionarySenses = (meaningJa: string): string[] =>
  meaningJa
    .split(/\s+\/\s+/)
    .map(sense => sense.trim())
    .filter(sense => sense.length > 0)
