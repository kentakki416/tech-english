import { z } from "zod"

import { GOAL_METRICS, MAX_SERIAL_ID, QUESTION_TYPES, WEEKLY_MISSION_KINDS } from "@repo/domain"

// ========================================================
// 共通: 学習記録の部品
// ========================================================

/**
 * 正答率。設問が 0 問なら accuracy_percent は null（四捨五入した整数 %）
 */
const accuracySchema = z.object({
  accuracy_percent: z.number().int().nullable(),
  correct_count: z.number().int(),
  question_count: z.number().int(),
})

/**
 * 提出した挑戦の一覧の 1 行（stats の recent_attempts と attempts で共通）
 */
const learningRecordAttemptSchema = z.object({
  id: z.number().int(),
  correct_count: z.number().int(),
  elapsed_seconds: z.number().int(),
  is_overtime: z.boolean(),
  passage_id: z.number().int(),
  question_count: z.number().int(),
  /**
   * 学習した日（提出時のユーザーのタイムゾーンでの日付。YYYY-MM-DD）
   */
  study_date: z.string(),
  submitted_at: z.string(),
  /**
   * 提出時刻 `HH:mm`（リクエスト時点の users.timezone）
   */
  submitted_time: z.string(),
  title: z.string(),
  /**
   * 段落の和訳・設問の和訳・単語の意味・読み上げのどれかを 1 回以上使った
   */
  used_assist: z.boolean(),
})

export type LearningRecordAttemptResponse = z.infer<typeof learningRecordAttemptSchema>

// ========================================================
// GET /api/user/stats - マイページの統計
// ========================================================

/**
 * マイページの統計のレスポンススキーマ。数えるのは提出した挑戦だけ。today はユーザーのタイムゾーンでの今日
 */
export const getUserStatsResponseSchema = z.object({
  /**
   * 目標が未設定なら null
   */
  goal: z
    .object({
      /**
       * target_date − 今日。過ぎていれば負、目標日が無ければ null
       */
      days_left: z.number().int().nullable(),
      goal_text: z.string().nullable(),
      is_weekly_achieved: z.boolean(),
      target_date: z.string().nullable(),
      /**
       * 週の目標は予定から出すので minutes（予定の曜日の数 × 1 日の分数）。予定が無ければ null
       */
      weekly_metric: z.enum(GOAL_METRICS).nullable(),
      /**
       * 今週の学習秒数 ÷ 60 の切り捨て。予定が無ければ null
       */
      weekly_progress: z.number().int().nullable(),
      weekly_target: z.number().int().nullable(),
    })
    .nullable(),
  /**
   * 学習した日が 1 日でもあるか（読解の提出・単語帳の答え・文法の活動のどれか）。
   * web・mobile を api より先に出しても読めるように、この項目の無い（古い api の）返事は、記録のある人に初めての人の案内を出さないよう true として読む
   */
  has_study_record: z.boolean().default(true),
  /**
   * アシスト（訳・単語の意味・読み上げ）を一度も使わなかった挑戦だけの正答率
   */
  no_assist: accuracySchema,
  /**
   * 直近 5 件（新しい順）
   */
  recent_attempts: z.array(learningRecordAttemptSchema),
  streak: z.object({
    /**
     * 救済の日（使った日と、今日学べば使われる見込みの日）は連続をつなぐが日数に数えない。longest も同じ
     */
    current: z.number().int(),
    longest: z.number().int(),
    /**
     * 連続日数の節目（STREAK_MILESTONES の順）ごとに、取ったか（is_achieved。longest が days 以上か）と、今の連続からあと何日で届くか（remaining_days。取っていれば 0）。
     * api はいつも全部の節目を返す。web・mobile を api より先に出しても読めるように、この項目の無い（古い api の）返事は空の配列として読む
     */
    milestones: z
      .array(
        z.object({
          days: z.number().int(),
          is_achieved: z.boolean(),
          remaining_days: z.number().int(),
        }),
      )
      .default([]),
    /**
     * 直近 14 日（今日が末尾）。is_rescued は救済でお休みにした日（学んだ日は false）
     */
    recent_days: z.array(z.object({ date: z.string(), has_studied: z.boolean(), is_rescued: z.boolean() })),
    /**
     * 救済が 1 つ増える連続日数の間隔（日）
     */
    rescue_earn_interval_days: z.number().int(),
    /**
     * 今使える救済の数（見込みの分を引いた数）
     */
    rescues_available: z.number().int(),
    rescues_max: z.number().int(),
  }),
  today: z.string(),
  totals: accuracySchema.extend({
    attempt_count: z.number().int(),
    /**
     * 解いた問題の数（重複なし）
     */
    passage_count: z.number().int(),
    study_seconds: z.number().int(),
  }),
  /**
   * 設問の種類ごとの正答率（QUESTION_TYPES の順。設問の無い種類も含める）
   */
  type_accuracy: z.array(accuracySchema.extend({ type: z.enum(QUESTION_TYPES) })),
  /**
   * 正答率が一番低い種類（設問のある種類だけで比べる。設問のある種類が 2 つ未満・すべて同率〈すべて 100% を含む〉なら null）
   */
  weakest_question_type: z.enum(QUESTION_TYPES).nullable(),
  /**
   * 今週の週のミッション。今週の課題が決まっていればその数、まだなら今の予定から出した数。予定も今週の課題も無ければ null。
   * web・mobile を api より先に出しても読めるように、この項目の無い（古い api の）返事も null として読む
   */
  weekly_mission: z
    .object({
      /**
       * 今週の課題を達成したか。今週の課題がまだ決まっていない週は、進みが全部の課題に届いていても false（達成は次の活動で書く）
       */
      is_completed: z.boolean(),
      /**
       * 今週の数が全部の課題の数に届いたか。今週の課題がまだ決まっていない週は、is_completed が false でも true になりうる。
       * web・mobile を api より先に出しても読めるように、この項目の無い（古い api の）返事は false として読む
       */
      is_reached: z.boolean().default(false),
      /**
       * WEEKLY_MISSION_KINDS の順。課題の数が 0 の種類（文法の残りが無い週の文法）は入れない
       */
      missions: z.array(
        z.object({
          kind: z.enum(WEEKLY_MISSION_KINDS),
          /**
           * 今週の数。target で止める
           */
          progress: z.number().int(),
          target: z.number().int(),
        }),
      ),
      /**
       * 達成で救済が 1 つ増えたか。未達成なら false
       */
      rescue_earned: z.boolean(),
    })
    .nullable()
    .default(null),
  /**
   * 今週（月曜〜日曜）の予定と実績。予定が無ければ null
   */
  weekly_plan: z
    .object({
      daily_minutes: z.number().int(),
      /**
       * 月曜〜日曜の 7 日
       */
      days: z.array(
        z.object({
          date: z.string(),
          has_studied: z.boolean(),
          is_planned: z.boolean(),
          /**
           * 予定した日に 1 日の分数に届いたか。予定していない日は false
           */
          is_reached: z.boolean(),
          /**
           * 学習秒数 ÷ 60 の切り捨て
           */
          study_minutes: z.number().int(),
        }),
      ),
    })
    .nullable(),
  /**
   * this_week は study_date が今週（月曜〜日曜）の活動の XP、total は全期間の XP
   */
  xp: z.object({
    /**
     * total から決めたレベル。current は 1 から、progress_xp は今のレベルに届いてから貯めた XP、remaining_xp は次のレベルまでの XP。
     * api はいつも値を返す。web・mobile を api より先に出しても読めるように、この項目の無い（古い api の）返事は null として読む
     */
    level: z
      .object({
        current: z.number().int(),
        progress_xp: z.number().int(),
        remaining_xp: z.number().int(),
      })
      .nullable()
      .default(null),
    this_week: z.number().int(),
    total: z.number().int(),
  }),
})

export type GetUserStatsResponse = z.infer<typeof getUserStatsResponseSchema>

// ========================================================
// GET /api/user/calendar - 学習カレンダー
// ========================================================

/**
 * 学習カレンダーのクエリ文字列スキーマ。from / to は両方指定するか両方省略する（省略すると年表示の範囲）。
 * 期間は最大 366 日。両方の指定・from <= to・日数の上限は service で検証する
 */
export const getUserCalendarQueryStringSchema = z.object({
  from: z.string().date().optional(),
  to: z.string().date().optional(),
})

export type GetUserCalendarQueryString = z.infer<typeof getUserCalendarQueryStringSchema>

/**
 * 学習カレンダーのレスポンススキーマ
 */
export const getUserCalendarResponseSchema = z.object({
  /**
   * from〜to の全日（日付の昇順。学習していない日も level 0 で含める）
   */
  days: z.array(
    z.object({
      attempt_count: z.number().int(),
      /**
       * 単語帳で答えた枚数
       */
      card_count: z.number().int(),
      correct_count: z.number().int(),
      date: z.string(),
      /**
       * 文法で答えた・完了した節の数（章末テストは数えない）
       */
      grammar_section_count: z.number().int(),
      /**
       * 章末テストを採点した回数
       */
      grammar_test_count: z.number().int(),
      /**
       * 今の予定の曜日の日。予定の履歴は持たないので、予定を最後に変えた週より前の日は false
       */
      is_planned: z.boolean(),
      /**
       * 色の段階（0 = 学習なし / 1 = 〜5 分 / 2 = 〜15 分 / 3 = 〜30 分 / 4 = 30 分超）。学習時間は単語帳と文法の時間を含む
       */
      level: z.number().int().min(0).max(4),
      question_count: z.number().int(),
      /**
       * 単語帳で「覚えた」を付けた数
       */
      remembered_count: z.number().int(),
      /**
       * 挑戦と単語帳と文法の合計（秒）
       */
      study_seconds: z.number().int(),
    }),
  ),
  from: z.string(),
  to: z.string(),
  today: z.string(),
})

export type GetUserCalendarResponse = z.infer<typeof getUserCalendarResponseSchema>

// ========================================================
// GET /api/user/attempts - 提出した挑戦の一覧
// ========================================================

/**
 * 提出した挑戦の一覧のクエリ文字列スキーマ。並び順は提出日時の新しい順（同時刻は id の降順）
 */
export const getUserAttemptsQueryStringSchema = z.object({
  /**
   * 前のページの next_cursor（最後に返した挑戦の id）
   */
  cursor: z.coerce.number().int().positive().max(MAX_SERIAL_ID).optional(),
  /**
   * 指定するとその日（学習した日）の挑戦だけ
   */
  date: z.string().date().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export type GetUserAttemptsQueryString = z.infer<typeof getUserAttemptsQueryStringSchema>

/**
 * 提出した挑戦の一覧のレスポンススキーマ。続きが無ければ next_cursor は null
 */
export const getUserAttemptsResponseSchema = z.object({
  attempts: z.array(learningRecordAttemptSchema),
  next_cursor: z.number().int().nullable(),
})

export type GetUserAttemptsResponse = z.infer<typeof getUserAttemptsResponseSchema>

// ========================================================
// GET /api/user/history - 学習履歴（読解・文法・単語帳）
// ========================================================

/**
 * 学習履歴のクエリ文字列スキーマ。学習した日を新しい順に limit 日ずつ返す。before と date は同時に指定できない
 */
export const getUserHistoryQueryStringSchema = z
  .object({
    /**
     * 前のページの next_cursor（最後に返した日）。この日より前の学習した日を返す
     */
    before: z.string().date().optional(),
    /**
     * 指定するとその日だけ（学習していない日なら days は空）
     */
    date: z.string().date().optional(),
    limit: z.coerce.number().int().min(1).max(31).default(10),
  })
  .refine((query) => query.before === undefined || query.date === undefined, { message: "before and date cannot be specified together" })

export type GetUserHistoryQueryString = z.infer<typeof getUserHistoryQueryStringSchema>

/**
 * 学習履歴の 1 行。読解は提出ごと、文法の節は日と節ごと、章末テストは採点ごと、単語帳はその日の答えをまとめて 1 行。
 * 文法・単語帳の time はその行の最後の活動の時刻 `HH:mm`（リクエスト時点の users.timezone。読解は submitted_time）
 */
export const studyHistoryEntrySchema = z.discriminatedUnion("kind", [
  learningRecordAttemptSchema.extend({ kind: z.literal("reading") }),
  z.object({
    /**
     * その日の答えの数（解き直しも数える）
     */
    answer_count: z.number().int(),
    correct_answer_count: z.number().int(),
    /**
     * その日に節の完了を押した
     */
    is_completed: z.boolean(),
    kind: z.literal("grammar_section"),
    section_key: z.string(),
    study_seconds: z.number().int(),
    time: z.string(),
    /**
     * 節の題名。今は見えない章の節なら null
     */
    title: z.string().nullable(),
  }),
  z.object({
    /**
     * 採点（文法の活動）の id
     */
    id: z.number().int(),
    correct_count: z.number().int(),
    exercise_count: z.number().int(),
    /**
     * 正解の割合が合格の基準（GRAMMAR_TEST_PASS_RATIO）以上
     */
    is_passed: z.boolean(),
    kind: z.literal("grammar_test"),
    /**
     * `{章のキー}.test`
     */
    section_key: z.string(),
    study_seconds: z.number().int(),
    time: z.string(),
    /**
     * 章末テストの題名。今は見えない章なら null
     */
    title: z.string().nullable(),
  }),
  z.object({
    /**
     * 答えた枚数（同じカードに 2 回答えれば 2）
     */
    card_count: z.number().int(),
    kind: z.literal("vocabulary"),
    remembered_count: z.number().int(),
    study_seconds: z.number().int(),
    time: z.string(),
  }),
])

export type StudyHistoryEntryResponse = z.infer<typeof studyHistoryEntrySchema>

/**
 * 学習履歴のレスポンススキーマ。続きが無ければ next_cursor は null
 */
export const getUserHistoryResponseSchema = z.object({
  /**
   * 学習した日（日付の新しい順）
   */
  days: z.array(
    z.object({
      /**
       * 学習した日（活動の時点のユーザーのタイムゾーンでの日付。YYYY-MM-DD）
       */
      date: z.string(),
      /**
       * 時刻の新しい順
       */
      entries: z.array(studyHistoryEntrySchema),
      /**
       * 読解・文法・単語帳の合計（秒）
       */
      study_seconds: z.number().int(),
    }),
  ),
  next_cursor: z.string().nullable(),
})

export type GetUserHistoryResponse = z.infer<typeof getUserHistoryResponseSchema>
