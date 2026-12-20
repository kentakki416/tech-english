import { attemptWordLookups, dictionaryEntries, starterVocabularyEntries, vocabularyCards, vocabularyReviews, wordAudios } from "@repo/db"
import { VOCABULARY_MASTERED_STAGE } from "@repo/domain"

import { testDb } from "../controller/setup"

import { createSubmittedAttempt } from "./learning-record"
import { insertGeneratedPassage } from "./passage"

type StarterVocabularyEntryInsert = typeof starterVocabularyEntries.$inferInsert
type WordLookupInsert = typeof attemptWordLookups.$inferInsert
type VocabularyCardInsert = typeof vocabularyCards.$inferInsert
type VocabularyReviewInsert = typeof vocabularyReviews.$inferInsert
type WordAudioInsert = typeof wordAudios.$inferInsert

/**
 * 公開中の問題（用語集は stay in sync with / escape hatch / opt out of）と、そのユーザーの提出済みの挑戦を入れる
 */
export const insertReadPassage = async (userId: number, submittedAt: string, overrides: { status?: "draft" | "published" } = {}) => {
  const generated = await insertGeneratedPassage({ publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: overrides.status ?? "published" })
  const attempt = await createSubmittedAttempt({
    passageId: generated.passage.id,
    questionIds: generated.questions.map((question) => question.id),
    studyDate: submittedAt.slice(0, 10),
    submittedAt: new Date(submittedAt),
    userId,
  })
  const glossaryIdByLemma = new Map(generated.glossary.map((entry) => [entry.lemma, entry.id]))
  return { attempt, glossary: generated.glossary, glossaryIdByLemma, passage: generated.passage }
}

/**
 * 調べた単語を入れる。挑戦の問題とユーザーにつなぐ
 */
export const insertWordLookup = async (
  attempt: { id: number; passageId: number; userId: number },
  values: Pick<WordLookupInsert, "lemma" | "source" | "surface"> & Partial<WordLookupInsert>,
) => {
  const [row] = await testDb
    .insert(attemptWordLookups)
    .values({ attemptId: attempt.id, passageId: attempt.passageId, userId: attempt.userId, ...values })
    .returning()
  return row
}

/**
 * 英和辞書の項目を入れる（テストごとに全テーブルが空になるので、使う見出し語だけ入れる）
 */
export const insertDictionaryEntry = async (headword: string, meaningJa: string) => {
  const [row] = await testDb.insert(dictionaryEntries).values({ headword, meaningJa, updatedAt: new Date() }).returning()
  return row
}

/**
 * カードを入れる。既定は段階 1・2026-10-17 に出す
 */
export const insertVocabularyCard = async (userId: number, values: Pick<VocabularyCardInsert, "lemma"> & Partial<VocabularyCardInsert>) => {
  const [row] = await testDb
    .insert(vocabularyCards)
    .values({ dueDate: "2026-10-17", lastReviewedAt: new Date("2026-10-14T03:00:00.000Z"), stage: 1, userId, ...values })
    .returning()
  return row
}

/**
 * 答えを入れる。既定は新しい単語に「覚えた」を付けた 8 秒の答え
 */
export const insertVocabularyReview = async (userId: number, cardId: number, values: Partial<VocabularyReviewInsert> = {}) => {
  const [row] = await testDb
    .insert(vocabularyReviews)
    .values({
      activeSeconds: 8,
      cardId,
      clientReviewId: crypto.randomUUID(),
      grade: "remembered",
      stageAfter: 1,
      stageBefore: null,
      studyDate: "2026-10-14",
      userId,
      ...values,
    })
    .returning()
  return row
}

/**
 * 調べた単語を count 語入れる。見出し語は word{番号} で、英和辞書に意味がある
 */
export const insertLookedUpWords = async (attempt: { id: number; passageId: number; userId: number }, count: number) => {
  for (const index of Array.from({ length: count }, (_, i) => i)) {
    await insertDictionaryEntry(`word${index}`, `意味 ${index}`)
    await insertWordLookup(attempt, { lemma: `word${index}`, source: "dictionary", surface: `word${index}` })
  }
}

/**
 * studyDate に新しい単語を count 語始めた（初めて答えてカードを作った）ことにする。見出し語は started{番号}。
 * カードの次に出す日は先にして、今日の復習に入れない
 */
export const insertNewWordsStartedOn = async (userId: number, studyDate: string, count: number) => {
  for (const index of Array.from({ length: count }, (_, i) => i)) {
    const card = await insertVocabularyCard(userId, { dueDate: "2999-01-01", lemma: `started${index}` })
    await insertVocabularyReview(userId, card.id, { studyDate })
  }
}

/**
 * カードを count 枚まとめて入れる。見出し語は card{番号} で出題の候補に無く、次に出す日は先にして今日の復習に入れない（カードの数だけを増やす）
 */
export const insertVocabularyCards = async (userId: number, count: number) => {
  if (count === 0) return []
  return testDb
    .insert(vocabularyCards)
    .values(Array.from({ length: count }, (_, index) => ({
      dueDate: "2999-01-01",
      lastReviewedAt: new Date("2026-10-01T03:00:00.000Z"),
      lemma: `card${index}`,
      stage: 1,
      userId,
    })))
    .returning()
}

/**
 * 覚えた単語（段階が VOCABULARY_MASTERED_STAGE）のカードを count 枚まとめて入れる。見出し語は mastered{番号} で出題の候補に無い
 */
export const insertMasteredVocabularyCards = async (userId: number, count: number) =>
  testDb
    .insert(vocabularyCards)
    .values(Array.from({ length: count }, (_, index) => ({
      dueDate: null,
      lastReviewedAt: new Date("2026-10-01T03:00:00.000Z"),
      lemma: `mastered${index}`,
      stage: VOCABULARY_MASTERED_STAGE,
      userId,
    })))
    .returning()

/**
 * studyDate に作ってあるカードを count 枚復習した（stage_before のある答え）ことにする。答えたカードは見出し語が reviewed{番号} で出題の候補に無く、
 * 次に出す日は先にして今日の復習に入れない（カードの数も count 枚増える）
 */
export const insertReviewsOn = async (userId: number, studyDate: string, count: number) => {
  const cards = await testDb
    .insert(vocabularyCards)
    .values(Array.from({ length: count }, (_, index) => ({
      dueDate: "2999-01-01",
      lastReviewedAt: new Date("2026-10-01T03:00:00.000Z"),
      lemma: `reviewed${index}`,
      stage: 2,
      userId,
    })))
    .returning()
  await testDb.insert(vocabularyReviews).values(cards.map((card) => ({
    activeSeconds: 8,
    cardId: card.id,
    clientReviewId: crypto.randomUUID(),
    grade: "remembered" as const,
    stageAfter: 2,
    stageBefore: 1,
    studyDate,
    userId,
  })))
}

/**
 * 見出し語の発音の音声を入れる。既定は作成済み（ready）で、キーは words/{lemma の空白を - にしたもの}.mp3
 */
export const insertWordAudio = async (lemma: string, values: Partial<WordAudioInsert> = {}) => {
  const [row] = await testDb
    .insert(wordAudios)
    .values({
      audioKey: `words/${lemma.replace(/ /g, "-")}.mp3`,
      generatedAt: new Date("2026-10-13T03:00:00.000Z"),
      lemma,
      status: "ready",
      textHash: `hash-${lemma}`,
      updatedAt: new Date("2026-10-13T03:00:00.000Z"),
      voiceId: "Joanna",
      ...values,
    })
    .returning()
  return row
}

/**
 * 最初の束の語を入れる。既定は ensure（動作の動詞・難しさ 1・出す順 0）
 */
export const insertStarterVocabularyEntry = async (values: Partial<StarterVocabularyEntryInsert> = {}) => {
  const [row] = await testDb
    .insert(starterVocabularyEntries)
    .values({
      category: "action-verbs",
      citation: "自作",
      difficulty: 1,
      lemma: "ensure",
      meaningJa: "確実にする",
      noteJa: null,
      partOfSpeech: "動詞",
      position: 0,
      sentence: "Ensure that the port is free.",
      sentenceJa: "ポートが空いていることを確かめてください。",
      source: "docs",
      surface: "Ensure",
      ...values,
    })
    .returning()
  return row
}
