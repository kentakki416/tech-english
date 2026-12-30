import { REDIRECT_PARAM } from "@/libs/sign-in-redirect"

/**
 * ログイン画面に失敗の理由を渡す、クエリの名前
 */
export const SIGN_IN_ERROR_PARAM = "error"

/**
 * ログイン画面の error のクエリの値と、画面に出す文
 */
export const SIGN_IN_ERROR_MESSAGES = {
  auth_failed: "認証に失敗しました。もう一度お試しください。",
  invalid_request: "リクエストが不正です。",
  oauth_denied: "GitHub アカウントへのアクセスが拒否されました。",
  state_mismatch: "セッションが切れました。もう一度お試しください。",
} as const

export type SignInError = keyof typeof SIGN_IN_ERROR_MESSAGES

/**
 * requestUrl と同じ origin のログイン画面の URL に、失敗の理由を error のクエリで、ログインの後に戻るパス（null なら付けない）を redirect のクエリで付けて返す
 */
export const buildSignInErrorUrl = (requestUrl: string, error: SignInError, redirectPath: string | null): URL => {
  const signInUrl = new URL("/sign-in", requestUrl)
  signInUrl.searchParams.set(SIGN_IN_ERROR_PARAM, error)
  if (redirectPath !== null) signInUrl.searchParams.set(REDIRECT_PARAM, redirectPath)
  return signInUrl
}
