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
  // 捕捉グループつきの split は、奇数番目に区切り（= インラインコード）が入る
  text
    .split(INLINE_CODE_PATTERN)
    .map((part, index) => (index % 2 === 1 ? { isCode: true, text: part.slice(1, -1) } : { isCode: false, text: part }))
    .filter(part => part.text.length > 0)

/**
 * 教材の文から、インラインコードを囲むバッククォートを外した文字を返す
 */
export const removeInlineCodeMarks = (text: string): string => splitInlineCode(text).map(part => part.text).join("")

/**
 * 行頭に来てはいけない約物（閉じ括弧・句読点・中黒・コロン）の連なり
 */
const LEADING_CLOSING_PUNCTUATION_PATTERN = /^[）」』］】〕｝〉》)\]}、。，．・：；！？,.:;!?]+/

/**
 * 行末に残ってはいけない開き括弧の連なり
 */
const TRAILING_OPENING_PUNCTUATION_PATTERN = /[（「『［【〔｛〈《(\[{]+$/

/**
 * コードの部品に、隣の部品から移した約物を付けたもの。before・after は約物を外した元の部品の写しで、text が約物だけになる
 */
export type PunctuationAttachedPart<Part extends InlineCodeTextPart> = Part & { after?: Part, before?: Part }

/**
 * 文の部品の並びで、コードの直前の部品の末尾の開き括弧と、直後の部品の頭の閉じ括弧・句読点・中黒・コロンを、元の部品から外してコードの部品の before・after に移した並びを返す。
 * 約物を外して空になった部品は除く
 */
export const attachAdjacentPunctuationToCode = <Part extends InlineCodeTextPart>(parts: Part[]): PunctuationAttachedPart<Part>[] => {
  const attachedParts: PunctuationAttachedPart<Part>[] = parts.map(part => ({ ...part }))
  attachedParts.forEach((part, index) => {
    if (!part.isCode) return
    const previousPart = attachedParts[index - 1]
    const openingPunctuation = previousPart && !previousPart.isCode ? TRAILING_OPENING_PUNCTUATION_PATTERN.exec(previousPart.text)?.[0] : undefined
    if (previousPart && openingPunctuation) {
      part.before = { ...previousPart, text: openingPunctuation }
      previousPart.text = previousPart.text.slice(0, -openingPunctuation.length)
    }
    const nextPart = attachedParts[index + 1]
    const closingPunctuation = nextPart && !nextPart.isCode ? LEADING_CLOSING_PUNCTUATION_PATTERN.exec(nextPart.text)?.[0] : undefined
    if (nextPart && closingPunctuation) {
      part.after = { ...nextPart, text: closingPunctuation }
      nextPart.text = nextPart.text.slice(closingPunctuation.length)
    }
  })
  return attachedParts.filter(part => part.isCode || part.text.length > 0)
}
