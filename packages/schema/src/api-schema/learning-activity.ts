import { z } from "zod"

import { XP_BREAKDOWN_KINDS } from "@repo/domain"

// ========================================================
// 共通: 学習を 1 つ終えたときの報酬（読解の結果・単語帳の答えに含める）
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
 * その活動で得たもの。保存されなかった単語帳の答え（今日の分でないカード）は xp.earned が 0・breakdown が空・is_first_of_day が false
 */
export const learningActivityRewardsSchema = z.object({
  streak: z.object({
    current: z.number().int(),
    /**
     * この活動がユーザーのタイムゾーンの今日の最初の学習か。今日の活動でなければ false
     */
    is_first_of_day: z.boolean(),
  }),
  xp: z.object({
    breakdown: z.array(xpBreakdownItemSchema),
    earned: z.number().int(),
  }),
})

export type LearningActivityRewards = z.infer<typeof learningActivityRewardsSchema>
export type XpBreakdownItemResponse = z.infer<typeof xpBreakdownItemSchema>
