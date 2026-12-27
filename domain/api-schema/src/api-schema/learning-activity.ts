import { z } from "zod"

import { XP_BREAKDOWN_KINDS } from "@repo/domain"

// ========================================================
// 共通: 学習を 1 つ終えたときの報酬（読解の結果・単語帳の答え・文法の節の完了に含める）
// ========================================================

/**
 * XP の内訳の 1 行。count は正解の数・枚数（それ以外は 1）
 */
export const xpBreakdownItemSchema = z.object({
  amount: z.number().int(),
  count: z.number().int(),
  kind: z.enum(XP_BREAKDOWN_KINDS),
})

/**
 * その活動で埋まった学習パスのマス。ユニットを終えたマスは is_unit_completed が true で、XP の内訳にユニットごとに unit_completed が入る。
 * was_stranded は、活動の前は取り残し（現在地より前のまだのマス）だったか。取り残しのマスを埋めても現在地は進まない
 */
export const completedPathTileSchema = z.object({
  is_unit_completed: z.boolean(),
  key: z.string(),
  title: z.string(),
  unit_title: z.string(),
  /**
   * web を api より先に出しても返事を読めるように、無ければ false にする
   */
  was_stranded: z.boolean().default(false),
})

/**
 * その活動で得たもの。保存されなかった単語帳の答え（今日の分でないカード）は xp.earned が 0・breakdown が空・is_first_of_day が false・
 * path.completed_tiles が空・weekly_mission と level_up が null
 */
export const learningActivityRewardsSchema = z.object({
  /**
   * この活動で上がった先のレベル（2 つ以上上がったら一番上）。上がらなければ null。この活動までの記録の累計 XP で決めるので、同じ活動の報酬は何度読んでも同じ。
   * web・mobile を api より先に出しても読めるように、この項目の無い（古い api の）返事も null として読む
   */
  level_up: z.number().int().nullable().default(null),
  path: z.object({
    /**
     * この活動で埋めたマス（1 つの活動で続けて埋めたマスを含む）を、マスの順に並べる。
     * 同じユニットを終えたマスが複数あれば、最後のマスだけが is_unit_completed
     */
    completed_tiles: z.array(completedPathTileSchema),
  }),
  streak: z.object({
    current: z.number().int(),
    /**
     * この活動の日に救済が 1 つ増えたか。is_first_of_day が false なら false
     */
    earned_rescue: z.boolean(),
    /**
     * この活動がユーザーのタイムゾーンの今日の最初の学習か。今日の活動でなければ false
     */
    is_first_of_day: z.boolean(),
    /**
     * この活動で達した節目の日数（`STREAK_MILESTONES` のどれか）。is_first_of_day が false なら null
     */
    milestone: z.number().int().nullable(),
    /**
     * この活動の日の直前に続く、救済でお休みにした日（古い順）。is_first_of_day が false なら空
     */
    rescued_dates: z.array(z.string()),
  }),
  /**
   * この活動で今週の週のミッションを達成したときだけ値（rescue_earned は達成で救済が 1 つ増えたか）、ほかは null。
   * 週は活動の学習日で決めるので、同じ活動の報酬は何度読んでも同じ。web・mobile を api より先に出しても読めるように、この項目の無い（古い api の）返事も null として読む
   */
  weekly_mission: z.object({ rescue_earned: z.boolean() }).nullable().default(null),
  xp: z.object({
    breakdown: z.array(xpBreakdownItemSchema),
    earned: z.number().int(),
  }),
})

export type CompletedPathTile = z.infer<typeof completedPathTileSchema>
export type LearningActivityRewards = z.infer<typeof learningActivityRewardsSchema>
export type XpBreakdownItemResponse = z.infer<typeof xpBreakdownItemSchema>
