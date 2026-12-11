/**
 * 英和辞書の項目（EJDict-hand）
 */
export type DictionaryEntry = {
  id: number
  /**
   * 見出し語（小文字）
   */
  headword: string
  meaningJa: string
  createdAt: Date
  updatedAt: Date
}
