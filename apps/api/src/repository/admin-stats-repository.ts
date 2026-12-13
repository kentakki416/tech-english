import type { AdminPassageStatsSort, PassageDifficulty, PassageStatus, QuestionType } from "@repo/domain"

/**
 * 期間。from が null なら最初から、to は今（どちらも UTC の時刻）
 */
export type StatsTimeRange = { from: Date | null; to: Date }

/**
 * 解いた（提出した）挑戦の合計。比率は Service で求める
 */
export type AttemptTotals = {
  correctCount: number
  elapsedSecondsSum: number
  listenedAttempts: number
  lookedUpAttempts: number
  overtimeAttempts: number
  questionCount: number
  solvedAttempts: number
  solvedUsers: number
  translatedAttempts: number
  /**
   * 設問の和訳を 1 つ以上出した挑戦の数
   */
  translatedQuestionAttempts: number
}

/**
 * totalUsers だけは期間に関係しない今の総数
 */
export type OverviewTotals = AttemptTotals & {
  activeUsers: number
  newUsers: number
  totalUsers: number
}

/**
 * date は日本時間の日（週ごとなら、その週の月曜）
 */
export type SeriesPoint = {
  activeUsers: number
  date: string
  newUsers: number
  solvedAttempts: number
}

/**
 * 解かれていなければ合計はすべて 0
 */
export type PassageStatsRow = AttemptTotals & {
  id: number
  difficulty: PassageDifficulty | null
  publishedAt: Date | null
  source: { id: number; name: string }
  status: PassageStatus
  timeLimitSeconds: number | null
  title: string
}

/**
 * 設問 1 つの、期間内の提出済みの挑戦での解答の集計
 */
export type QuestionStatsRow = {
  id: number
  /**
   * この設問の解答の数（未回答を含む）
   */
  answerCount: number
  /**
   * choices と同じ長さ。その選択肢を選んだ解答の数
   */
  choiceCounts: number[]
  choices: string[]
  correctChoiceIndex: number
  /**
   * 提出したときに正解だった解答の数（後から正解を直しても変わらない）
   */
  correctCount: number
  orderIndex: number
  prompt: string
  type: QuestionType
  unansweredCount: number
}

export type FindPassageStatsQuery = StatsTimeRange & {
  limit: number
  offset: number
  order: "asc" | "desc"
  /**
   * タイトルの部分一致
   */
  q?: string
  sort: AdminPassageStatsSort
}

/**
 * admin のダッシュボードの集計（読み取りだけ）。Postgres の学習の記録をその場で集計する
 */
export interface AdminStatsRepository {
  /**
   * 一番早く登録したユーザーの登録日時を返す。ユーザーがいなければ null
   */
  findFirstUserCreatedAt(): Promise<Date | null>
  /**
   * 日本時間の日（週）ごとに、提出された挑戦の数・学習したユーザー（提出・単語帳の答え・文法の活動のどれかがある）の数・登録したユーザーの数を返す。
   * fromDate〜toDate のすべての日（週）を日付の順に、無い日（週）も 0 で返す。週ごとのときは fromDate・toDate を月曜にそろえて渡す
   */
  findOverviewSeries(range: { bucket: "day" | "week"; fromDate: string; toDate: string }): Promise<SeriesPoint[]>
  /**
   * 公開中の問題と期間内に解かれた問題の、期間内の成績の一覧の 1 ページ分を返す。q でタイトルを絞り込み、sort・order で並べ
   * （値の無い問題は最後、同じなら id の順）、offset・limit で切り出す。total は絞り込んだ全体の件数
   */
  findPassageStats(query: FindPassageStatsQuery): Promise<{ items: PassageStatsRow[]; total: number }>
  /**
   * 1 つの問題の、期間内の成績を返す（問題の状態を問わない）。問題が無ければ null
   */
  findPassageStatsById(passageId: number, range: StatsTimeRange): Promise<PassageStatsRow | null>
  /**
   * 1 つの問題の設問ごとに、期間内に提出された挑戦での解答を集計して order_index の順に返す。解かれていない設問も 0 で返す
   */
  findQuestionStats(passageId: number, range: StatsTimeRange): Promise<QuestionStatsRow[]>
  /**
   * 期間内に提出された挑戦の合計と、期間内に学習したユーザー（提出・単語帳の答え・文法の活動のどれかがある）・登録したユーザーの数、今のユーザーの総数を返す
   */
  summarizeOverview(range: StatsTimeRange): Promise<OverviewTotals>
}
