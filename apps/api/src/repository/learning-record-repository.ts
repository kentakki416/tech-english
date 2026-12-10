import type {
  GrammarActivityKind,
  GrammarTestSubmissionSummary,
  PathCompletion,
  QuestionType,
  ReadingAttempt,
  VocabularyReview,
  XpSourceCounts,
} from "@repo/domain"

import type { ReadOptions, TransactionReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

/**
 * 1 日（学習した日）の集計。学習した日は挑戦を提出した日か、単語帳で答えた日か、文法の活動（答え・節の完了・章末テストの採点）をした日
 */
export type DailyStudySummary = {
  attemptCount: number
  /**
   * 単語帳で答えた枚数（同じカードに 2 回答えれば 2）
   */
  cardCount: number
  correctCount: number
  /**
   * 学習した日（YYYY-MM-DD）
   */
  date: string
  questionCount: number
  /**
   * 単語帳で「覚えた」を付けた数
   */
  rememberedCount: number
  /**
   * 挑戦のかかった時間と、単語帳でカードを見ていた時間と、文法の活動の時間の合計（秒）
   */
  studySeconds: number
}

export type StudyTotals = {
  attemptCount: number
  correctCount: number
  /**
   * 解いた問題の数（同じ問題を 2 回解いても 1）
   */
  passageCount: number
  questionCount: number
  studySeconds: number
}

export type AccuracyCount = { correctCount: number; questionCount: number }

export type QuestionTypeAccuracyCount = AccuracyCount & { type: QuestionType }

export type SubmittedAttempt = Pick<ReadingAttempt, "id" | "listenedBlockCount" | "passageId" | "translatedBlockCount" | "translatedQuestionCount" | "wordLookupCount"> & {
  correctCount: number
  elapsedSeconds: number
  isOvertime: boolean
  passageTitle: string
  questionCount: number
  /**
   * 学習した日（YYYY-MM-DD）
   */
  studyDate: string
  submittedAt: Date
}

/**
 * cursor はその id の挑戦より後ろ（古い側）を返す
 */
export type FindSubmittedAttemptsOptions = { cursor?: number; date?: string; limit: number }

/**
 * ユニットの完了は学習パスの記録から数えるので、ここでは持たない
 */
export type XpActivityCounts = Omit<XpSourceCounts, "completedUnitCount">

export type ReadingSubmissionFacts = {
  correctCount: number
  isFirstSubmission: boolean
  studyDate: string
  submittedAt: Date
}

export type VocabularyReviewFacts = Pick<VocabularyReview, "studyDate" | "createdAt">

export type GrammarActivityFacts = {
  activityId: number
  /**
   * この活動が節を完了させたとき（grammar_section_progress.completed_activity_id がこの活動）だけ、その節の 1 回目の正解の数。ほかは null
   */
  completedCorrectCount: number | null
  kind: GrammarActivityKind
  sectionKey: string
  studyDate: string
  createdAt: Date
}

export type GrammarTestSubmissionFacts = Pick<GrammarTestSubmissionSummary, "correctCount" | "isFirstSubmission" | "previousBestCorrectCount" | "studyDate"> & {
  activityId: number
  createdAt: Date
}

/**
 * 学習記録の集計（読み取りのみ）のリポジトリ。数えるのは status = 'submitted' の挑戦と、単語帳の答え（vocabulary_reviews）と、
 * 文法の活動（grammar_activities）だけで、他のユーザーの行は含めない。
 *
 * reading_attempts・vocabulary_reviews・grammar_activities から都度集計し、日付で合わせる。遅くなったら日ごとの集計テーブルに
 * 切り替える想定で、そのときはこの実装だけを差し替える（API の形は変えない）
 */
export interface LearningRecordRepository {
  /**
   * 読解の「初めて」は問題ごとに (submitted_at, id) が一番早い提出で、全期間で決めてから range（study_date。from と to を含む）で絞る。
   * そのため range の前に初めて解いた問題を range の中で解き直した提出は、解き直しに数える
   * 文法の節は完了した日（completed_study_date）で range に入れ、章末テストの行（{章のキー}.test）は数えない。
   * 章末テストは採点の行を全期間で読み、初めてか・最高点の伸びを決めてから study_date で絞る
   */
  countXpActivities(userId: number, range?: { from: string; to: string }, options?: ReadOptions): Promise<XpActivityCounts>
  /**
   * 他のユーザーの活動なら null
   */
  findGrammarActivityFacts(userId: number, clientActivityId: string, options?: ReadOptions): Promise<GrammarActivityFacts | null>
  /**
   * 同じ章の採点を id の順に並べ、それより前の最高点と初めてかを求める。kind = 'test' でない・他のユーザーの ID なら null
   */
  findGrammarTestSubmissionFacts(userId: number, clientActivityId: string, options?: ReadOptions): Promise<GrammarTestSubmissionFacts | null>
  /**
   * 順は決めない
   */
  findPathCompletions(userId: number): Promise<PathCompletion[]>
  /**
   * 同じ問題のそれより (submitted_at, id) が前の提出が無ければ初めて（countXpActivities と同じ順）。
   * 提出済みでない・他のユーザーの挑戦なら null
   */
  findReadingSubmissionFacts(userId: number, attemptId: number, options?: ReadOptions): Promise<ReadingSubmissionFacts | null>
  /**
   * 学習した日（挑戦を提出した日・単語帳で答えた日・文法の活動の日。重複なし。日付の昇順）
   */
  findStudyDates(userId: number, options?: TransactionReadOptions): Promise<string[]>
  /**
   * 提出した挑戦を新しい順（submitted_at desc, id desc）に limit 件。date を指定するとその日（学習した日）だけ。
   * cursor が他のユーザーの挑戦・存在しない id なら 0 件
   */
  findSubmittedAttempts(userId: number, options: FindSubmittedAttemptsOptions): Promise<SubmittedAttempt[]>
  findVocabularyReviewFacts(userId: number, clientReviewId: string, options?: ReadOptions): Promise<VocabularyReviewFacts | null>
  /**
   * study_date の日に、before より前の提出（submitted_at）か単語帳の答え（created_at）か、文法の節の完了・章末テストの採点（created_at。答えは比べない）があるか。
   * before ちょうどの活動は含めない
   */
  hasActivityBefore(userId: number, at: { before: Date; studyDate: string }, options?: ReadOptions): Promise<boolean>
  /**
   * study_date の日の活動（提出した挑戦・単語帳の答え・文法の活動）の行が 2 つ以上あるか。表ごとに 2 行までしか読まない。
   * 同じトランザクション（tx）で書いた、まだコミットしていない行も数える
   */
  hasMultipleActivitiesOn(userId: number, studyDate: string, tx: TransactionContext): Promise<boolean>
  /**
   * attempt_answers を設問の種類でまとめる。設問の無い種類は返さない
   */
  summarizeAccuracyByQuestionType(userId: number): Promise<QuestionTypeAccuracyCount[]>
  /**
   * 期間内（from と to を含む）の日ごとの集計。学習した日（単語帳だけの日・文法だけの日を含む）だけを日付の昇順で返す
   */
  summarizeByDate(userId: number, range: { from: string; to: string }): Promise<DailyStudySummary[]>
  /**
   * 段落の和訳・設問の和訳・単語・読み上げをどれも使っていない
   * （translated_block_count = 0 かつ translated_question_count = 0 かつ word_lookup_count = 0 かつ listened_block_count = 0）
   * 挑戦だけの正答数と設問数
   */
  summarizeNoAssistAccuracy(userId: number): Promise<AccuracyCount>
  /**
   * 累計。studySeconds だけ単語帳と文法の秒数を含み、他は挑戦だけ
   */
  summarizeTotals(userId: number): Promise<StudyTotals>
}
