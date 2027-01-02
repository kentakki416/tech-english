import type { StarterVocabularyEntry } from "@repo/domain"

/**
 * 取り込む 1 語（教材の 1 語に、新しい単語として出す順を付けたもの）
 */
export type StarterVocabularySaveInput = Omit<StarterVocabularyEntry, "createdAt" | "id" | "updatedAt">

export type StarterVocabularyReplaceResult = {
  deletedCount: number
  /**
   * 足した行と、中身が変わって直した行の数（中身が同じ行は数えない）
   */
  savedCount: number
}

/**
 * 見出し語の読ませ方を決めるのに使う、最初の束の 1 語の項目
 */
export type StarterVocabularyPronunciationSource = Pick<StarterVocabularyEntry, "lemma" | "partOfSpeech" | "surface">

export interface StarterVocabularyRepository {
  /**
   * 見出し語が lemmas のどれかに当たる行の、見出し語・品詞・例文の中の表記を返す（最初の束に無い見出し語の分は返さない。順は決めない）
   */
  findPronunciationSources(lemmas: string[]): Promise<StarterVocabularyPronunciationSource[]>
  /**
   * starter_vocabulary_entries テーブルを entries にそろえる（1 つのトランザクション）。見出し語で upsert し、entries に無い見出し語の行を消す
   */
  replaceAll(entries: StarterVocabularySaveInput[], now: Date): Promise<StarterVocabularyReplaceResult>
}
