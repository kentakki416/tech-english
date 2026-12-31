import { VOCABULARY_DAILY_NEW_WORD_LIMIT, VOCABULARY_GRADES, VOCABULARY_MASTERED_STAGE, VOCABULARY_REVIEW_INTERVAL_DAYS } from "../const/vocabulary"
import type { StarterVocabularyCatalogEntry, VocabularyCard, VocabularyGrade, VocabularySchedule } from "../types/vocabulary"

import { addDaysToDate } from "./learning-record"

/**
 * 単語カードを今日復習するかを判定する。次に出す日が今日以前なら true で、覚えた単語（次に出す日なし）は false。
 * today は users.timezone での今日（YYYY-MM-DD）
 */
export const isVocabularyCardDue = (card: Pick<VocabularyCard, "dueDate">, today: string): boolean =>
  card.dueDate !== null && card.dueDate <= today

/**
 * 今日出す新しい単語の数を返す。まだ出ていない見出し語の数（newCount）を、1 日の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）から
 * 今日始めた新しい単語の数（newStartedTodayCount）を引いた残りまでにする。
 * 今日始めた新しい単語は、users.timezone での今日に初めて答えた見出し語で、復習の答えは上限に数えない
 */
export const calculateTodayNewVocabularyCount = (counts: { newCount: number; newStartedTodayCount: number }): number =>
  Math.max(0, Math.min(counts.newCount, VOCABULARY_DAILY_NEW_WORD_LIMIT - counts.newStartedTodayCount))

/**
 * 文字列が単語カードの答え（VOCABULARY_GRADES の覚えた・まだ）のどれかかを判定し、VocabularyGrade に絞り込む
 */
export const isVocabularyGrade = (value: string): value is VocabularyGrade =>
  (VOCABULARY_GRADES as readonly string[]).includes(value)

/**
 * 見出し語をカードの単位（vocabulary_cards.lemma）にそろえる。前後の空白を除いて小文字にした見出し語を返す
 */
export const normalizeVocabularyLemma = (lemma: string): string => lemma.trim().toLowerCase()

/**
 * 単語カードの復習の答えから、カードの次の段階と次に出す日を求める。
 * stageBefore は答える前の段階（新しい単語は null）、today は users.timezone での今日（YYYY-MM-DD）。
 * 「まだ」はどの段階からでも段階 0・翌日。「覚えた」は 1 段階進め、VOCABULARY_MASTERED_STAGE に届いたら覚えた単語（次に出す日なし）
 */
export const scheduleVocabularyReview = (
  stageBefore: number | null,
  grade: VocabularyGrade,
  today: string,
): VocabularySchedule => {
  if (grade === "forgot") {
    return { dueDate: addDaysToDate(today, VOCABULARY_REVIEW_INTERVAL_DAYS[0]), stage: 0 }
  }
  const nextStage = Math.min((stageBefore ?? 0) + 1, VOCABULARY_MASTERED_STAGE)
  if (nextStage === VOCABULARY_MASTERED_STAGE) return { dueDate: null, stage: nextStage }
  return { dueDate: addDaysToDate(today, VOCABULARY_REVIEW_INTERVAL_DAYS[nextStage]), stage: nextStage }
}

/**
 * 最初の束の語のうち、出してよいもの（includeDrafts なら下書きも、そうでなければ公開の語だけ）を、並びを変えずに返す
 */
export const filterVisibleStarterVocabulary = (
  entries: readonly StarterVocabularyCatalogEntry[],
  options: { includeDrafts: boolean },
): StarterVocabularyCatalogEntry[] =>
  entries.filter((entry) => options.includeDrafts || entry.status === "published")
