import type { GrammarActivityAnswerValue, GrammarActivityKind, GrammarAnswer, GrammarTestAnswerItem } from "@repo/domain"

import type { ReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type GrammarActivity = {
  id: number
  activeSeconds: number
  answer: GrammarActivityAnswerValue | null
  clientActivityId: string
  correctCount: number | null
  exerciseCount: number | null
  exerciseKey: string | null
  isCorrect: boolean | null
  kind: GrammarActivityKind
  sectionKey: string
  studyDate: string
  createdAt: Date
}

export type GrammarAnswerActivity = {
  id: number
  answer: GrammarAnswer
  exerciseKey: string
  isCorrect: boolean
  createdAt: Date
}

export type GrammarSectionProgress = {
  completedActivityId: number | null
  completedAt: Date | null
  completedStudyDate: string | null
  correctCount: number | null
  exerciseCount: number
  sectionKey: string
}

export type GrammarTestSubmission = {
  id: number
  answerItems: GrammarTestAnswerItem[]
  clientActivityId: string
  correctCount: number
  exerciseCount: number
  sectionKey: string
  studyDate: string
  createdAt: Date
}

/**
 * best* はこの採点を含めた最高点の採点の正答数と問題の数
 */
export type SaveGrammarTestProgressInput = {
  activityId: number
  bestCorrectCount: number
  bestExerciseCount: number
  completedAt: Date
  sectionKey: string
  studyDate: string
  userId: number
}

/**
 * createdAt は呼び出し側が決めた時刻。同じ活動で書くほかの時刻（completed_at）とそろえるため、DB の now() にしない
 */
export type InsertGrammarActivityInput = Omit<GrammarActivity, "id"> & { userId: number }

export type MarkGrammarSectionCompletedInput = {
  activityId: number
  completedAt: Date
  completedStudyDate: string
  correctCount: number
  exerciseCount: number
  sectionKey: string
  userId: number
}

/**
 * tx を渡すと、そのトランザクションで書いたばかりの行も見える（fromPrimary より優先する）
 */
export type GrammarProgressReadOptions = ReadOptions & { tx?: TransactionContext }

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
  insertProgressIfAbsent(input: { exerciseCount: number; sectionKey: string; userId: number }, tx: TransactionContext): Promise<void>
  /**
   * users の行を FOR NO KEY UPDATE でロックする。行が無ければ false
   */
  lockUser(userId: number, tx: TransactionContext): Promise<boolean>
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
