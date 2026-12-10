import type {
  GrammarActivity,
  GrammarAnswer,
  GrammarAnswerRecord,
  GrammarSectionProgress,
  GrammarTestAnswerItem,
  GrammarTestSubmissionRecord,
} from "@repo/domain"

import type { TransactionReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type GrammarAnswerActivity = GrammarAnswerRecord & {
  id: number
  answer: GrammarAnswer
  createdAt: Date
}

export type GrammarTestSubmission = Pick<GrammarTestSubmissionRecord, "id" | "correctCount" | "sectionKey" | "studyDate" | "createdAt"> & {
  answerItems: GrammarTestAnswerItem[]
  clientActivityId: string
  exerciseCount: number
}

/**
 * best* はこの採点を含めた最高点の採点の正答数と問題の数
 */
export type SaveGrammarTestProgressInput = Pick<GrammarSectionProgress, "sectionKey" | "userId"> & {
  activityId: number
  bestCorrectCount: number
  bestExerciseCount: number
  completedAt: Date
  studyDate: string
}

/**
 * createdAt は呼び出し側が決めた時刻。同じ活動で書くほかの時刻（completed_at）とそろえるため、DB の now() にしない
 */
export type InsertGrammarActivityInput = Omit<GrammarActivity, "id" | "updatedAt">

export type MarkGrammarSectionCompletedInput = Pick<GrammarSectionProgress, "exerciseCount" | "sectionKey" | "userId"> & {
  activityId: number
  completedAt: Date
  completedStudyDate: string
  correctCount: number
}

export type GrammarProgressReadOptions = TransactionReadOptions

export interface GrammarProgressRepository {
  /**
   * kind = 'test' の行を section_key ごとに数える（行の無い章末テストは返さない）
   */
  countTestSubmissions(userId: number, options?: GrammarProgressReadOptions): Promise<{ sectionKey: string; submissionCount: number }[]>
  findActivityByClientId(userId: number, clientActivityId: string, tx: TransactionContext): Promise<GrammarActivity | null>
  /**
   * kind（答え・節の完了・章末テストの採点）を問わない
   */
  findLatestActivityCreatedAt(userId: number, tx: TransactionContext): Promise<Date | null>
  findProgress(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarSectionProgress | null>
  findProgressList(userId: number, options?: GrammarProgressReadOptions): Promise<GrammarSectionProgress[]>
  /**
   * kind = 'answer' の行を id の順（答えた順）に返す。created_at はロックを取る前の now なので、同時に届いた答えでロックの順と逆になりうる
   */
  findSectionAnswers(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarAnswerActivity[]>
  /**
   * kind = 'test' の行を id の順（採点した順）に返す
   */
  findTestSubmissions(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarTestSubmission[]>
  insertActivity(input: InsertGrammarActivityInput, tx: TransactionContext): Promise<GrammarActivity>
  insertProgressIfAbsent(input: Pick<GrammarSectionProgress, "exerciseCount" | "sectionKey" | "userId">, tx: TransactionContext): Promise<void>
  /**
   * completed_at が NULL の行だけを更新し、更新したら true。行が無ければ完了の状態で作る
   */
  markCompleted(input: MarkGrammarSectionCompletedInput, tx: TransactionContext): Promise<boolean>
  /**
   * 行が無ければ完了として入れる（completed_* は activityId・completedAt・studyDate）。
   * あれば completed_* を変えず、correct_count と exercise_count を渡した最高点の値にする
   */
  saveTestProgress(input: SaveGrammarTestProgressInput, tx: TransactionContext): Promise<void>
}
