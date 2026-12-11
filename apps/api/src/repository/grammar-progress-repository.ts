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
   * ユーザーの章末テストの採点（kind = 'test' の行）の数を、section_key ごとに section_key の順で返す。採点の無い章末テストは返さない
   */
  countTestSubmissions(userId: number, options?: GrammarProgressReadOptions): Promise<{ sectionKey: string; submissionCount: number }[]>
  /**
   * ユーザーの文法の活動を、クライアントが付けた活動の ID（client_activity_id）で引く。無ければ null
   */
  findActivityByClientId(userId: number, clientActivityId: string, tx: TransactionContext): Promise<GrammarActivity | null>
  /**
   * ユーザーの文法の活動のうち、いちばん新しい created_at を返す。kind（答え・節の完了・章末テストの採点）を問わず、活動が無ければ null
   */
  findLatestActivityCreatedAt(userId: number, tx: TransactionContext): Promise<Date | null>
  /**
   * ユーザーの節の進み具合を返す。まだ行が無ければ null
   */
  findProgress(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarSectionProgress | null>
  /**
   * ユーザーの節の進み具合を、全節分 section_key の順で返す
   */
  findProgressList(userId: number, options?: GrammarProgressReadOptions): Promise<GrammarSectionProgress[]>
  /**
   * 節の答え（kind = 'answer' の行）を id の順（答えた順）に返す。created_at はロックを取る前の now なので、同時に届いた答えでロックの順と逆になりうる
   */
  findSectionAnswers(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarAnswerActivity[]>
  /**
   * 節の章末テストの採点（kind = 'test' の行）を id の順（採点した順）に返す
   */
  findTestSubmissions(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarTestSubmission[]>
  /**
   * 文法の活動を 1 行書き、書いた活動を返す
   */
  insertActivity(input: InsertGrammarActivityInput, tx: TransactionContext): Promise<GrammarActivity>
  /**
   * 節の進み具合の行を、未完了で作る。同じユーザー・同じ節の行が既にあれば何もしない
   */
  insertProgressIfAbsent(input: Pick<GrammarSectionProgress, "exerciseCount" | "sectionKey" | "userId">, tx: TransactionContext): Promise<void>
  /**
   * 節の進み具合を完了にする。completed_at が NULL の行だけを更新し、行が無ければ完了の状態で作る。書いたら true、既に完了していれば false
   */
  markCompleted(input: MarkGrammarSectionCompletedInput, tx: TransactionContext): Promise<boolean>
  /**
   * 章末テストの採点を節の進み具合に書く。行が無ければ完了として入れる（completed_* は activityId・completedAt・studyDate）。
   * あれば completed_* を変えず、correct_count と exercise_count を渡した最高点の値にする
   */
  saveTestProgress(input: SaveGrammarTestProgressInput, tx: TransactionContext): Promise<void>
}
