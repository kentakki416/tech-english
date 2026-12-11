import type { PassageBlock } from "../types/passage"
import type { GlossaryEntry } from "../types/question"

/**
 * 本文中の位置の計算と照合。cron の後処理と api の保存・公開の検査が同じ判定を使うためにここに置く
 * （実装が 2 か所に分かれると、cron が作った用語集が api の公開の検査で落ちる）。
 *
 * 位置はすべて PassageBlock.text（インラインコードのバッククォートを含む生の文字列）上の UTF-16 の index で、[startOffset, endOffset)
 */

const ALPHANUMERIC_PATTERN = /[A-Za-z0-9]/

const BACKQUOTE_PATTERN = /`/g

/**
 * text の index の文字が英数字かを判定する。範囲の外は英数字ではない扱いにする
 */
const isAlphanumericAt = (text: string, index: number): boolean =>
  index >= 0 && index < text.length && ALPHANUMERIC_PATTERN.test(text.charAt(index))

/**
 * 本文（text）で語句（surface）が単語として出てくる位置を求める。前後が英数字でない（単語の途中でない）すべての出現の位置を出現順に返す。
 * 大文字小文字は区別する。surface が空文字のときは []
 */
export const findSurfaceRanges = (text: string, surface: string): { endOffset: number; startOffset: number }[] => {
  if (surface.length === 0) return []
  const ranges: { endOffset: number; startOffset: number }[] = []
  let startOffset = text.indexOf(surface)
  while (startOffset !== -1) {
    const endOffset = startOffset + surface.length
    if (!isAlphanumericAt(text, startOffset - 1) && !isAlphanumericAt(text, endOffset)) {
      ranges.push({ endOffset, startOffset })
    }
    startOffset = text.indexOf(surface, startOffset + 1)
  }
  return ranges
}

/**
 * 本文（text）で語句（surface）が単語として最初に出てくる位置を返す。出てこなければ null
 */
export const findSurfaceRange = (text: string, surface: string): { endOffset: number; startOffset: number } | null =>
  findSurfaceRanges(text, surface)[0] ?? null

/**
 * 用語集の項目の保存済みの位置（startOffset・endOffset）に、本文と同じ表記で surface があるかを判定する
 */
export const isSurfaceAt = (text: string, glossaryEntry: Pick<GlossaryEntry, "endOffset" | "startOffset" | "surface">): boolean =>
  text.slice(glossaryEntry.startOffset, glossaryEntry.endOffset) === glossaryEntry.surface

/**
 * 設問の根拠の引用（quote）がブロックの本文に含まれるかを判定する。バッククォートを除いた文字列同士で比べる。
 * バッククォートを除いて空になる引用は、どこも指していないので含まれない扱いにする
 */
export const hasQuote = (text: string, quote: string): boolean => {
  const normalizedQuote = quote.replace(BACKQUOTE_PATTERN, "")
  if (normalizedQuote.length === 0) return false
  return text.replace(BACKQUOTE_PATTERN, "").includes(normalizedQuote)
}

/**
 * ブロックごとに見出しの番号（1 始まり）を振る。heading だけを数え、それ以外は null。
 * 番号は要確認の理由・公開の条件で「見出し 2」のように見出しを指す番号
 */
export const numberHeadings = (blocks: Pick<PassageBlock, "type">[]): (number | null)[] => {
  let headingNumber = 0
  return blocks.map((block) => {
    if (block.type !== "heading") return null
    headingNumber++
    return headingNumber
  })
}

/**
 * ブロックごとに段落番号（1 始まり）を振る。heading と code は数えず null。
 * 番号は設問文の "paragraph 2"、要確認の理由・公開の条件の「段落 2」で段落を指す番号
 */
export const numberParagraphs = (blocks: Pick<PassageBlock, "type">[]): (number | null)[] => {
  let paragraphNumber = 0
  return blocks.map((block) => {
    if (block.type === "heading" || block.type === "code") return null
    paragraphNumber++
    return paragraphNumber
  })
}
