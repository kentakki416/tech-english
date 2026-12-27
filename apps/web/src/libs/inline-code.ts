/**
 * 教材の文の部品。isCode はインラインコード（バッククォートを除いた中身）
 */
export type InlineCodeTextPart = {
  isCode: boolean
  text: string
}

/**
 * 改行を含まない、対になったバッククォート（api のセグメント分割と同じ条件）
 */
const INLINE_CODE_PATTERN = /(`[^`\n]+`)/

/**
 * 教材の文（和訳・文法の説明・例文など）を、インラインコード（バッククォートを除いた中身）とそれ以外の部品に分けて返す。空の部品は除く
 */
export const splitInlineCode = (text: string): InlineCodeTextPart[] =>
  /**
   * 捕捉グループつきの split は、奇数番目に区切り（= インラインコード）が入る
   */
  text
    .split(INLINE_CODE_PATTERN)
    .map((part, index) => (index % 2 === 1 ? { isCode: true, text: part.slice(1, -1) } : { isCode: false, text: part }))
    .filter(part => part.text.length > 0)
