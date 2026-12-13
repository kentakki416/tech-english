import type { SubmittedReadingAttempt } from "./attempt"
import type { WeekRange } from "./goal"
import type { Passage } from "./passage"
import type { Question } from "./question"
import type { Tag } from "./tag"

/**
 * 提出した挑戦の回答の正答数と設問数
 */
export type AccuracyCount = { correctCount: number; questionCount: number }

/**
 * 技術タグごとの回答の正答数と設問数。タグは問題のソースに付いたタグで、タグが 2 つ付いたソースの問題の回答は両方に数える
 */
export type TagAccuracyCount = AccuracyCount & { tag: Pick<Tag, "id" | "name"> }

/**
 * accuracyPercent は四捨五入した整数 %。設問が 0 問なら null
 */
export type TagAccuracy = TagAccuracyCount & { accuracyPercent: number | null }

/**
 * 読む速さを求める元にする、問題ごとの初めての提出 1 件。wordCount は本文の語数
 */
export type ReadingSpeedAttempt = Pick<SubmittedReadingAttempt, "elapsedSeconds" | "studyDate"> & {
  unansweredQuestionCount: number
  wordCount: Passage["wordCount"]
}

/**
 * 週の読む速さ（WPM）。その週に、読む速さの計算に入れる初めての提出が無ければ null
 */
export type WeeklyReadingSpeed = WeekRange & { wordsPerMinute: number | null }

/**
 * 間違えたままの設問（最後に答えた回答が不正解の設問）。attempt はその最後の回答の挑戦。isPassagePublished は、その問題が今公開中で新しく挑戦できるか
 */
export type MissedQuestion = {
  attempt: Pick<SubmittedReadingAttempt, "id" | "passageId" | "studyDate">
  isPassagePublished: boolean
  passageTitle: Passage["title"]
  question: Pick<Question, "id" | "prompt" | "type">
}

/**
 * 進捗の詳しい分析。missedQuestions は間違えたままの設問の新しい順の先頭、missedQuestionCount はその全部の数。
 * weakestTagId は tagAccuracy の中で正答率が一番低いタグ（比べられなければ null）
 */
export type DetailedAnalytics = {
  missedQuestionCount: number
  missedQuestions: MissedQuestion[]
  readingSpeedWeeks: WeeklyReadingSpeed[]
  tagAccuracy: TagAccuracy[]
  weakestTagId: number | null
}
