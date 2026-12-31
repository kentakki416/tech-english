import type {
  STARTER_VOCABULARY_SOURCES,
  STARTER_VOCABULARY_STATUSES,
  VOCABULARY_GRADES,
  VOCABULARY_MEANING_SOURCES,
  VOCABULARY_PARTS_OF_SPEECH,
  VOCABULARY_WORD_STATUSES,
} from "../const/vocabulary"

import type { PassageDifficulty } from "./passage"

export type StarterVocabularySource = (typeof STARTER_VOCABULARY_SOURCES)[number]

export type StarterVocabularyStatus = (typeof STARTER_VOCABULARY_STATUSES)[number]

export type VocabularyGrade = (typeof VOCABULARY_GRADES)[number]

export type VocabularyMeaningSource = (typeof VOCABULARY_MEANING_SOURCES)[number]

export type VocabularyPartOfSpeech = (typeof VOCABULARY_PARTS_OF_SPEECH)[number]

export type VocabularyWordStatus = (typeof VOCABULARY_WORD_STATUSES)[number]

/**
 * 単語帳のカード（復習の状態だけ。表と裏の中身は出すたびに組み立てる）。1 ユーザー・1 見出し語で 1 行
 */
export type VocabularyCard = {
  id: number
  /**
   * 次に出す日（YYYY-MM-DD。users.timezone での日付）。覚えた単語は null
   */
  dueDate: string | null
  lastReviewedAt: Date
  /**
   * 見出し語の小文字
   */
  lemma: string
  /**
   * 0〜VOCABULARY_MASTERED_STAGE。VOCABULARY_MASTERED_STAGE は覚えた単語
   */
  stage: number
  userId: number
  createdAt: Date
  updatedAt: Date
}

/**
 * 1 枚の答えの記録
 */
export type VocabularyReview = {
  id: number
  /**
   * 見ていた秒数（0〜VOCABULARY_MAX_CARD_SECONDS）
   */
  activeSeconds: number
  cardId: number
  clientReviewId: string
  grade: VocabularyGrade
  stageAfter: number
  /**
   * 新しい単語（答える前にカードが無かった）は null
   */
  stageBefore: number | null
  /**
   * 答えた時点の users.timezone での日付（YYYY-MM-DD）
   */
  studyDate: string
  userId: number
  createdAt: Date
  updatedAt: Date
}

/**
 * 答えた後のカードの段階と次に出す日
 */
export type VocabularySchedule = {
  /**
   * 覚えた単語は null
   */
  dueDate: string | null
  stage: number
}

/**
 * 最初の束の単語 1 語（問題を解く前の新しいユーザーにも出す単語）。見出し語ごとに 1 つ
 */
export type StarterVocabularyEntry = {
  id: number
  /**
   * 分野のキー（教材のファイルの分野）
   */
  category: string
  /**
   * 例文の出典。自作の例文は「自作」
   */
  citation: string
  difficulty: PassageDifficulty
  /**
   * 見出し語の小文字（vocabulary_cards.lemma と同じ形）
   */
  lemma: string
  /**
   * 例文での意味を 1 つ
   */
  meaningJa: string
  noteJa: string | null
  partOfSpeech: VocabularyPartOfSpeech
  /**
   * 新しい単語として出す順（0 から）
   */
  position: number
  sentence: string
  sentenceJa: string
  /**
   * 例文がどんな文書の文の形か
   */
  source: StarterVocabularySource
  /**
   * 例文の中の見出し語の表記（カードで強調する範囲）
   */
  surface: string
  createdAt: Date
  updatedAt: Date
}

/**
 * 最初の束の教材の 1 語。status は語のある分野のファイルのもの
 */
export type StarterVocabularyCatalogEntry = Omit<StarterVocabularyEntry, "createdAt" | "id" | "position" | "updatedAt"> & {
  status: StarterVocabularyStatus
}

/**
 * 最初の束の教材。entries は新しい単語として出す順
 */
export type StarterVocabularyCatalog = {
  entries: StarterVocabularyCatalogEntry[]
}
