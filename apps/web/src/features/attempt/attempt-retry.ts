import type { AttemptPassage, ExpiredAttempt } from "@repo/api-schema"

/**
 * 問題をもう一度解く先（問題の画面 `/passages/{id}`）を返す。公開中でない問題は null を返す
 */
export const buildRetryHref = (passage: Pick<AttemptPassage, "id" | "is_published">): string | null =>
  // 公開中でない問題は開始確認が 404 になるので、行き先を作らない
  passage.is_published ? `/passages/${passage.id}` : null

export type ExpiredAttemptGuide = {
  canRetry: boolean
  message: string
  nextHref: string
  nextLabel: string
}

const EXPIRED_REASON = "開始から 24 時間が過ぎたため、この挑戦は提出できません。"

/**
 * 期限切れの挑戦の画面に出す、知らせの文と次の行き先を作る。問題が公開中なら問題を開くリンク、公開を終えていれば読解の一覧へのリンクにする
 */
export const buildExpiredAttemptGuide = (passage: Pick<AttemptPassage, "id" | "is_published">): ExpiredAttemptGuide => {
  const retryHref = buildRetryHref(passage)
  return retryHref === null
    ? { canRetry: false, message: `${EXPIRED_REASON}この問題は公開を終了したので、読解の一覧からほかの問題を選んでください。`, nextHref: "/passages", nextLabel: "ほかの問題を選ぶ" }
    : { canRetry: true, message: `${EXPIRED_REASON}問題を開くと、新しく挑戦できます。`, nextHref: retryHref, nextLabel: "問題を開く" }
}

/**
 * 期限切れの挑戦の結果を開こうとしたときの移し先を返す。問題が公開中なら問題の画面、公開を終えていれば、期限切れと公開の終了を伝える解答の画面（`/attempts/{id}`）
 */
export const buildExpiredResultRedirectHref = (attempt: Pick<ExpiredAttempt, "id" | "passage">): string =>
  // 公開を終えた問題で読解の一覧へ直接送ると、着くだけでは結果が見られない理由が分からないので、解答の画面へ送る
  buildRetryHref(attempt.passage) ?? `/attempts/${attempt.id}`
