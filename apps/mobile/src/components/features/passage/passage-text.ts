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
 * 和訳の文のインラインコードをコードの見た目で表示するために、文をインラインコードとそれ以外の部品に分ける。
 * インラインコードはバッククォートを除いて isCode: true にし、空の部品は除く
 */
export const splitInlineCode = (text: string): TranslationPart[] =>
  /**
   * 和訳は単語を押せないので、api はセグメントに分けずに返す。そのためインラインコードはここで切り出す。
   * 捕捉グループつきの split は、奇数番目に区切り（= インラインコード）が入る
   */
  text
    .split(INLINE_CODE_PATTERN)
    .map((part, index) => (index % 2 === 1 ? { isCode: true, text: part.slice(1, -1) } : { isCode: false, text: part }))
    .filter(part => part.text.length > 0)

/**
 * 英和辞書（EJDict-hand）の意味（語義を ` / ` で区切って 1 行に並べたもの）を、語義ごとに分ける。前後の空白を除き、空の語義は除く
 */
export const splitDictionarySenses = (meaningJa: string): string[] =>
  meaningJa
    .split(/\s+\/\s+/)
    .map(sense => sense.trim())
    .filter(sense => sense.length > 0)
