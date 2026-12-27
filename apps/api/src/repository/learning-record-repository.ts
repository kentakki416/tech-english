import type {
  AccuracyCount,
  DailyXpActivityCounts,
  GrammarActivityKind,
  GrammarStudyRecord,
  GrammarTestSubmissionSummary,
  MissedQuestion,
  PassageDifficulty,
  PathCompletion,
  QuestionType,
  ReadingCount,
  ReadingSpeedAttempt,
  SubmittedReadingAttempt,
  TagAccuracyCount,
  VocabularyReview,
  VocabularyStudyDay,
  WeeklyMissionCounts,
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
  /**
   * 文法で答えた・完了した節の数（章末テストは数えない）
   */
  grammarSectionCount: number
  /**
   * 章末テストを採点した回数
   */
  grammarTestCount: number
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

export type QuestionTypeAccuracyCount = AccuracyCount & { type: QuestionType }

/**
 * 難易度の無い問題は difficulty が null
 */
export type ReadingDifficultySummary = ReadingCount & { difficulty: PassageDifficulty | null }

export type SubmittedAttempt = Pick<
  SubmittedReadingAttempt,
  | "id"
  | "correctCount"
  | "elapsedSeconds"
  | "isOvertime"
  | "listenedBlockCount"
  | "passageId"
  | "questionCount"
  | "studyDate"
  | "submittedAt"
  | "translatedBlockCount"
  | "translatedQuestionCount"
  | "wordLookupCount"
> & { passageTitle: string }

/**
 * cursor はその id の挑戦より後ろ（古い側）を返す。range は学習した日（from と to を含む）で絞る。limit を省くと全件
 */
export type FindSubmittedAttemptsOptions = { cursor?: number; date?: string; limit?: number; range?: { from: string; to: string } }

/**
 * ユニットの完了は学習パスの記録から数えるので、ここでは持たない
 */
export type XpActivityCounts = Omit<XpSourceCounts, "completedUnitCount">

export type ReadingSubmissionFacts = Pick<SubmittedReadingAttempt, "correctCount" | "studyDate" | "submittedAt"> & {
  isFirstSubmission: boolean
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
   * XP の元になる活動（読解の初めての提出と解き直し・単語帳の答え・文法の節の完了・章末テストの採点）を数える。range を省くと全期間。
   * 読解の「初めて」は問題ごとに (submitted_at, id) が一番早い提出で、全期間で決めてから range（study_date。from と to を含む）で絞る。
   * そのため range の前に初めて解いた問題を range の中で解き直した提出は、解き直しに数える
   * 文法の節は完了した日（completed_study_date）で range に入れ、章末テストの行（{章のキー}.test）は数えない。
   * 章末テストは採点の行を全期間で読み、初めてか・最高点の伸びを決めてから study_date で絞る
   */
  countXpActivities(userId: number, range?: { from: string; to: string }, options?: ReadOptions): Promise<XpActivityCounts>
  /**
   * countXpActivities と同じ数え方で、until 以前（until ちょうどを含む）の XP の元になる活動を全期間から数える。
   * 比べる時刻は、読解は submitted_at、単語帳の答えは created_at、文法の節は完了の時刻（completed_at）、章末テストは採点の created_at
   */
  countXpActivitiesUntil(userId: number, until: Date, options?: ReadOptions): Promise<XpActivityCounts>
  /**
   * countXpActivities と同じ数え方で、range（from と to を含む）の XP の元になる活動を日ごとに数え、活動のある日だけを日付の昇順で返す。
   * 日は、読解と単語帳と章末テストは study_date、文法の節は完了した日（completed_study_date）
   */
  countXpActivitiesByDate(userId: number, range: { from: string; to: string }): Promise<DailyXpActivityCounts[]>
  /**
   * 週のミッションで数える活動を range（from と to を含む）について数える。読解は study_date が range の提出（初めての提出と解き直しの両方）、
   * 単語は study_date が range の単語帳の答え、文法は完了した日（completed_study_date）が range の節と章末テストの行（初めての完了と初めての採点）
   */
  countWeeklyMissionActivities(userId: number, range: { from: string; to: string }, options?: TransactionReadOptions): Promise<WeeklyMissionCounts>
  /**
   * 問題ごとの初めての提出（countXpActivities と同じ順で決める）のうち、学習した日が range（from と to を含む）のものを 1 件ずつ、
   * かかった秒数・本文の語数（`passages` テーブルの `word_count` カラム）・答えなかった設問の数（`attempt_answers` テーブルの `selected_choice_index` カラムが NULL の行の数）と一緒に、学習した日の昇順で返す
   */
  findFirstReadingSpeedAttempts(userId: number, range: { from: string; to: string }): Promise<ReadingSpeedAttempt[]>
  /**
   * クライアントが付けた活動の ID の文法の活動の、種類・節・学習した日と、節を完了させた活動ならその節の 1 回目の正解の数を返す。
   * 他のユーザーの活動・存在しない ID なら null
   */
  findGrammarActivityFacts(userId: number, clientActivityId: string, options?: ReadOptions): Promise<GrammarActivityFacts | null>
  /**
   * クライアントが付けた活動の ID の章末テストの採点の、正答数と、初めての採点か・それより前の最高点を返す。同じ章の採点を id の順に並べ、それより前の最高点と初めてかを求める。kind = 'test' でない・他のユーザーの ID なら null
   */
  findGrammarTestSubmissionFacts(userId: number, clientActivityId: string, options?: ReadOptions): Promise<GrammarTestSubmissionFacts | null>
  /**
   * 学習した日（study_date）が range（from と to を含む）の文法の活動（答え・節の完了・章末テストの採点）を、作った順（created_at, id）に返す
   */
  findGrammarStudyRecords(userId: number, range: { from: string; to: string }): Promise<GrammarStudyRecord[]>
  /**
   * 間違えたままの設問（設問ごとに、提出した挑戦の回答のうち一番後の提出〈(submitted_at, id) の順〉の回答が不正解の設問）を、
   * その提出の新しい順（submitted_at desc, 挑戦の id desc, 設問の順）に limit 件と、全部の数を返す
   */
  findMissedQuestions(userId: number, limit: number): Promise<{ items: MissedQuestion[]; totalCount: number }>
  /**
   * ユーザーが学習パスで埋めたマス（マスのキーと埋めた日時）を全部返す。順は決めない
   */
  findPathCompletions(userId: number, options?: ReadOptions): Promise<PathCompletion[]>
  /**
   * 提出した挑戦の正答数・学習した日・提出日時と、その問題の初めての提出かを返す。同じ問題のそれより (submitted_at, id) が前の提出が無ければ初めて（countXpActivities と同じ順）。
   * 提出済みでない・他のユーザーの挑戦なら null
   */
  findReadingSubmissionFacts(userId: number, attemptId: number, options?: ReadOptions): Promise<ReadingSubmissionFacts | null>
  /**
   * 学習した日（挑戦を提出した日・単語帳で答えた日・文法の活動の日。重複なし。日付の昇順）
   */
  findStudyDates(userId: number, options?: TransactionReadOptions): Promise<string[]>
  /**
   * 提出した挑戦を新しい順（submitted_at desc, id desc）に limit 件（省くと全件）。date を指定するとその日（学習した日）だけ、range を指定するとその期間だけ。
   * cursor が他のユーザーの挑戦・存在しない id なら 0 件
   */
  findSubmittedAttempts(userId: number, options: FindSubmittedAttemptsOptions): Promise<SubmittedAttempt[]>
  /**
   * クライアントが付けた答えの ID の単語帳の答えの、学習した日と作った日時を返す。他のユーザーの答え・存在しない ID なら null
   */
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
   * ユーザーの提出した挑戦の回答（attempt_answers）の正答数と設問数を、設問の種類ごとに数える。設問の無い種類は返さない
   */
  summarizeAccuracyByQuestionType(userId: number): Promise<QuestionTypeAccuracyCount[]>
  /**
   * ユーザーの提出した挑戦の回答（attempt_answers）の正答数と設問数を、問題のソースに付いた技術タグ（source_tags）ごとに数える。
   * タグが 2 つ付いたソースの問題の回答は両方に数え、タグの無いソースの問題は数えない。設問の無いタグは返さない。順は決めない
   */
  summarizeAccuracyByTag(userId: number): Promise<TagAccuracyCount[]>
  /**
   * 期間内（from と to を含む）の日ごとの集計。学習した日（単語帳だけの日・文法だけの日を含む）だけを日付の昇順で返す
   */
  summarizeByDate(userId: number, range: { from: string; to: string }): Promise<DailyStudySummary[]>
  /**
   * 期間内（from と to を含む）の単語帳の答えを日ごとにまとめ（答えた枚数・覚えた数・見ていた秒数・その日の最後の答えの時刻）、答えた日だけを日付の昇順で返す
   */
  summarizeVocabularyByDate(userId: number, range: { from: string; to: string }): Promise<VocabularyStudyDay[]>
  /**
   * 補助を使わずに解いた挑戦の正答数と設問数を合計する。補助を使わない挑戦は、段落の和訳・設問の和訳・単語・読み上げをどれも使っていない
   * （translated_block_count = 0 かつ translated_question_count = 0 かつ word_lookup_count = 0 かつ listened_block_count = 0）
   * 提出した挑戦
   */
  summarizeNoAssistAccuracy(userId: number): Promise<AccuracyCount>
  /**
   * 提出した挑戦の解いた問題の数・正答数・設問数を、問題の難易度ごとに難易度の昇順（難易度の無い問題は最後）で返す。挑戦の無い難易度は返さない
   */
  summarizeReadingByDifficulty(userId: number): Promise<ReadingDifficultySummary[]>
  /**
   * ユーザーの学習の累計（挑戦の数・解いた問題の数・正答数・設問数・学習時間）を返す。studySeconds だけ単語帳と文法の秒数を含み、他は提出した挑戦だけ
   */
  summarizeTotals(userId: number): Promise<StudyTotals>
}
