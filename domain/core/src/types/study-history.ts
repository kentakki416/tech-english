import type { SubmittedReadingAttempt } from "./attempt"
import type { GrammarActivity } from "./grammar"
import type { VocabularyReview } from "./vocabulary"

/**
 * 学習履歴に並べる読解の提出 1 件
 */
export type ReadingStudyRecord = Pick<SubmittedReadingAttempt, "elapsedSeconds" | "studyDate" | "submittedAt">

/**
 * 学習履歴に並べる文法の活動 1 件（答え・節の完了・章末テストの採点）
 */
export type GrammarStudyRecord = Pick<
  GrammarActivity,
  "id" | "activeSeconds" | "correctCount" | "exerciseCount" | "isCorrect" | "kind" | "sectionKey" | "studyDate" | "createdAt"
>

/**
 * 学習履歴の、1 日に 1 つの節で答えた・完了した学習
 */
export type GrammarSectionStudy = Pick<GrammarActivity, "sectionKey" | "studyDate"> & {
  /**
   * その日の答えの数（解き直しも数える）
   */
  answerCount: number
  correctAnswerCount: number
  /**
   * その日に節の完了を押した
   */
  isCompleted: boolean
  kind: "grammar_section"
  /**
   * その日のその節の最後の活動の時刻
   */
  lastActivityAt: Date
  studySeconds: number
}

/**
 * 学習履歴の、章末テストの採点 1 回
 */
export type GrammarTestStudy = Pick<GrammarActivity, "id" | "sectionKey" | "studyDate"> & {
  correctCount: number
  exerciseCount: number
  isPassed: boolean
  kind: "grammar_test"
  /**
   * 採点した時刻
   */
  lastActivityAt: Date
  studySeconds: number
}

/**
 * 1 日の単語帳の答えをまとめたもの
 */
export type VocabularyStudyDay = Pick<VocabularyReview, "studyDate"> & {
  /**
   * 答えた枚数（同じカードに 2 回答えれば 2）
   */
  cardCount: number
  lastReviewedAt: Date
  rememberedCount: number
  studySeconds: number
}

/**
 * 学習履歴の 1 日の中の 1 行。読解は提出ごと、文法の節は節ごと、章末テストは採点ごと、単語帳はその日の答えをまとめて 1 行
 */
export type StudyHistoryEntry<Attempt extends ReadingStudyRecord> =
  | { attempt: Attempt, kind: "reading" }
  | GrammarSectionStudy
  | GrammarTestStudy
  | (VocabularyStudyDay & { kind: "vocabulary" })

/**
 * 学習履歴の 1 日（学習した日）
 */
export type StudyHistoryDay<Attempt extends ReadingStudyRecord> = {
  date: string
  /**
   * 時刻の新しい順
   */
  entries: StudyHistoryEntry<Attempt>[]
  /**
   * 読解のかかった時間・文法の活動の時間・単語帳でカードを見ていた時間の合計（秒）
   */
  studySeconds: number
}
