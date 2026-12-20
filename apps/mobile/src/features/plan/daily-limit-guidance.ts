import { isAxiosError } from "axios"

import { errorResponseSchema, type StartAttemptLimitErrorDetail, startAttemptLimitErrorDetailSchema } from "@repo/api-schema"

import { env } from "@/env"

/**
 * プランの画面は mobile に無いので web の画面を開く。from は web の plan_page_viewed の from（上限の案内から開いた）
 */
export const DAILY_LIMIT_PLAN_PAGE_URL = `${env.EXPO_PUBLIC_WEB_URL}/settings/plan?from=daily_limit_wall`

/**
 * 挑戦の開始の失敗から、Free の 1 日の上限に当たったことの details[0] を取り出す。403 でない失敗・上限でない 403・読めない本文は null
 */
export const findStartAttemptLimitDetail = (error: unknown): StartAttemptLimitErrorDetail | null => {
  if (!isAxiosError(error) || error.response?.status !== 403) return null
  const parsedBody = errorResponseSchema.safeParse(error.response.data)
  if (!parsedBody.success) return null
  const parsedDetail = startAttemptLimitErrorDetailSchema.safeParse(parsedBody.data.details?.[0])
  return parsedDetail.success ? parsedDetail.data : null
}

/**
 * 1 日の上限（limit 問）に当たったときの案内の見出しとひとことを作る（web の上限の案内と同じ文）
 */
export const buildDailyLimitGuidanceText = (limit: number): { heading: string, message: string } => ({
  heading: `今日の新しい問題は ${limit} 問まで`,
  message: `明日また ${limit} 問解けます。それまでは、解いた問題と単語帳で復習しましょう`,
})
