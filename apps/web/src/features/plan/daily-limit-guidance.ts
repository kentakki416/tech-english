import { errorResponseSchema, type StartAttemptLimitErrorDetail, startAttemptLimitErrorDetailSchema } from "@repo/api-schema"

import type { LumiReactionContent } from "@/features/learning-reward/completion-reaction"

/**
 * Pro の案内の先。決済が無い間は Pro でできることの説明（プランの画面）にする
 */
export const PRO_PLAN_PATH = "/settings/plan"

export const DAILY_LIMIT_UPSELL_SURFACE = "daily_limit_wall"

export const DAILY_LIMIT_UPSELL_CTA = "plan_page"

/**
 * 挑戦の開始の 403 の本文（body）から、Free の 1 日の上限に当たったことの details[0] を取り出す。上限でない 403 と、読めない本文は null
 */
export const findStartAttemptLimitDetail = (body: unknown): StartAttemptLimitErrorDetail | null => {
  const parsedBody = errorResponseSchema.safeParse(body)
  if (!parsedBody.success) return null
  const parsedDetail = startAttemptLimitErrorDetailSchema.safeParse(parsedBody.data.details?.[0])
  return parsedDetail.success ? parsedDetail.data : null
}

/**
 * 1 日の上限（limit 問）に当たったときの案内の、ルミの動き（励ます）・見出し・ひとこと・画像の代わりの文を作る
 */
export const buildDailyLimitReaction = (limit: number): LumiReactionContent => ({
  alt: "うなずいて手を握り、励ますルミ",
  heading: `今日の新しい問題は ${limit} 問まで`,
  /**
   * 行き止まりにしないよう、明日また解けることと、上限の無い復習を伝える
   */
  message: `明日また ${limit} 問解けます。それまでは、解いた問題と単語帳で復習しましょう`,
  motion: "encourage",
})
