import type { GlossaryEntry, PassageBlock, StarterVocabularyEntry, VocabularyCard, VocabularyReview, VocabularyUsage, VocabularyWordStatus } from "@repo/domain"

import type { TransactionContext } from "./transaction"

/**
 * 見出し語ごとの、最後に出会った場所（カードの中身の材料）。意味が用意できる見出し語だけを返す
 */
export type VocabularyEncounter = {
  /**
   * 見出し語と一致する英和辞書の項目の意味。無ければ null
   */
  dictionaryMeaningJa: string | null
  /**
   * 用語集の行が使えるとき（残っていて、問題が公開中）。使えなければ null
   */
  glossary: Pick<
    GlossaryEntry,
    "blockIndex" | "endOffset" | "id" | "meaningJa" | "noteJa" | "partOfSpeech" | "startOffset" | "surface"
  > | null
  /**
   * 正規化した見出し語（小文字）
   */
  lemma: string
  /**
   * 出会った問題。本文は公開中のときだけ（公開中でなければ null）。最初の束の語は null
   */
  passage: { blocks: PassageBlock[] | null; id: number; title: string } | null
  /**
   * 最初の束の語のとき、その語の中身。調べた単語・用語集の語は null
   */
  starter: Pick<StarterVocabularyEntry, "citation" | "id" | "meaningJa" | "noteJa" | "partOfSpeech" | "sentence"> | null
  /**
   * 調べたとき・用語集の本文中の表記。最初の束の語は例文の中の表記
   */
  surface: string
}

export type DueVocabularyCard = {
  card: Pick<VocabularyCard, "dueDate" | "id" | "lemma" | "stage">
  encounter: VocabularyEncounter
}

/**
 * 単語の一覧の 1 語。まだ出ていない単語は card が null
 */
export type VocabularyWord = {
  card: Pick<VocabularyCard, "dueDate" | "id" | "lemma" | "stage"> | null
  encounter: VocabularyEncounter
}

/**
 * cursor は前のページの最後の見出し語で、null なら先頭から。lemmaPrefix は見出し語の始まり（小文字）で、null なら絞らない
 */
export type FindVocabularyWordsQuery = { cursor: string | null; lemmaPrefix: string | null; limit: number; status: VocabularyWordStatus }

export type VocabularyCounts = {
  dueCount: number
  learningCount: number
  masteredCount: number
  newCount: number
  newStartedTodayCount: number
  /**
   * 今日より後で一番近い、次に出す日。無ければ null
   */
  nextDueDate: string | null
}

/**
 * カードは (user_id, lemma) で upsert する
 */
export type SaveVocabularyReviewInput = Pick<VocabularyReview, "activeSeconds" | "clientReviewId" | "grade" | "stageAfter" | "stageBefore" | "studyDate" | "userId"> & {
  /**
   * 答えた後の次に出す日。覚えた単語は null
   */
  dueDate: string | null
  lemma: string
  reviewedAt: Date
}

/**
 * 単語帳（vocabulary_cards / vocabulary_reviews と、出題の候補）のリポジトリ。
 * 候補は attempt_word_lookups と、提出した挑戦の問題の passage_glossary_entries と、starter_vocabulary_entries（最初の束）から都度集める
 */
export interface VocabularyRepository {
  /**
   * カードの数と今日答えた復習の数を返す。カードの数は、意味が用意できるかを問わず、覚えた単語（段階が VOCABULARY_MASTERED_STAGE）を除いた行。
   * 今日答えた復習の数は、study_date が today の答えのうち作ってあるカードへの答え（stage_before が NULL でない）。tx を渡すとそのトランザクションで数える
   */
  countCardsAndTodayReviews(userId: number, today: string, tx?: TransactionContext): Promise<VocabularyUsage>
  /**
   * ユーザーの見出し語のカードを返す。まだカードが無ければ null
   */
  findCardByLemma(userId: number, lemma: string, tx: TransactionContext): Promise<VocabularyCard | null>
  /**
   * 今日の復習（due_date <= today）を due_date, id の昇順で limit 枚。中身の材料が無い（意味が用意できない）カードは飛ばす
   */
  findDueCards(userId: number, today: string, limit: number): Promise<DueVocabularyCard[]>
  /**
   * 新しい単語（カードの無い見出し語）を優先順に limit 件。
   * 調べた単語（調べたのが新しい順）→ 読んだ本文の用語集（提出したのが新しい問題から、本文に出てくる順）→ 最初の束（出す順）
   */
  findNewEncounters(userId: number, limit: number): Promise<VocabularyEncounter[]>
  /**
   * client_review_id の答えが保存済みなら、そのカードの今の状態。無ければ null
   */
  findReviewedCard(userId: number, clientReviewId: string, tx: TransactionContext): Promise<VocabularyCard | null>
  /**
   * 単語の一覧を、区分（と lemmaPrefix があればその文字で始まる見出し語）で絞って見出し語の昇順（バイト順）に、cursor の見出し語より後ろから limit 件返す。
   * new はカードの無い見出し語、learning は段階が VOCABULARY_MASTERED_STAGE より前のカード、mastered は VOCABULARY_MASTERED_STAGE のカード。
   * 中身の材料が無い（意味が用意できない）見出し語は返さない
   */
  findWords(userId: number, query: FindVocabularyWordsQuery): Promise<VocabularyWord[]>
  /**
   * 見出し語が出題の候補にあり、意味が用意できるか
   */
  hasEncounter(userId: number, lemma: string, tx: TransactionContext): Promise<boolean>
  /**
   * カードを upsert し、答えを 1 行足す（同じ tx の中で呼ぶ）。保存後のカードを返す
   */
  saveReview(input: SaveVocabularyReviewInput, tx: TransactionContext): Promise<VocabularyCard>
  /**
   * 単語帳の数（今日の復習・新しい単語・今日始めた新しい単語・覚えている途中・覚えた）と、今日より後で一番近い次に出す日を返す。
   * 今日始めた新しい単語のほかの数と次に出す日は、意味が用意できる見出し語のカード・候補だけで出す。今日始めた新しい単語は、study_date が today の答えのうちカードを作ったもの（stage_before が NULL）を数える。
   * tx を渡すと、そのトランザクションで保存したばかりの答え・提出（新しい単語の候補）も数える
   */
  summarize(userId: number, today: string, tx?: TransactionContext): Promise<VocabularyCounts>
}
