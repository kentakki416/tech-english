export type ExtractedSentence = {
  /**
   * カードに出す範囲（前後の … を除く）の、ブロックの本文上の位置 [blockStartOffset, blockEndOffset)
   */
  blockEndOffset: number
  blockStartOffset: number
  /**
   * highlightStart / highlightEnd は text の中での単語の位置 [start, end)
   */
  highlightEnd: number
  highlightStart: number
  text: string
}
