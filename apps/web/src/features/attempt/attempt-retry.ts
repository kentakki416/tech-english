import type { AttemptPassage, ExpiredAttempt } from "@repo/api-schema"

/**
 * 公開中でない問題は開始確認が 404 になるので、もう一度解く先を作らない
 */
export const buildRetryHref = (passage: Pick<AttemptPassage, "id" | "is_published">): string | null =>
  passage.is_published ? `/passages/${passage.id}` : null

export type ExpiredAttemptGuide = {
  canRetry: boolean
  message: string
  nextHref: string
  nextLabel: string
}

const EXPIRED_REASON = "開始から 24 時間が過ぎたため、この挑戦は提出できません。"

export const buildExpiredAttemptGuide = (passage: Pick<AttemptPassage, "id" | "is_published">): ExpiredAttemptGuide => {
  const retryHref = buildRetryHref(passage)
  return retryHref === null
    ? { canRetry: false, message: `${EXPIRED_REASON}この問題は公開を終了したので、問題一覧からほかの問題を選んでください。`, nextHref: "/passages", nextLabel: "ほかの問題を選ぶ" }
    : { canRetry: true, message: `${EXPIRED_REASON}問題を開くと、新しく挑戦できます。`, nextHref: retryHref, nextLabel: "問題を開く" }
}

/**
 * 公開を終了した問題は、問題一覧へ直接送らず、期限切れと公開の終了を伝える解答の URL（知らせ）へ送る。一覧に着くだけでは結果が見られない理由が分からないため
 */
export const buildExpiredResultRedirectHref = (attempt: Pick<ExpiredAttempt, "id" | "passage">): string =>
  buildRetryHref(attempt.passage) ?? `/attempts/${attempt.id}`
