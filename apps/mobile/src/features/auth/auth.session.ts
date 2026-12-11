import * as Localization from "expo-localization"

import { useAttemptStore } from "@/features/attempt/attempt.store"
import { cancelStudyRemindersOnSignIn, clearStudyReminders } from "@/features/study-reminder/study-reminder.sync"

import { authApi } from "./auth.api"
import { clearStoredTokens, getStoredTokens, saveTokens } from "./auth.storage"
import { useAuthStore } from "./auth.store"
import { GITHUB_MOBILE_REDIRECT_URI, openGitHubAuthSession } from "./github-oauth"

export type SignInResult = "cancelled" | "failed" | "signedIn"

/**
 * 起動時にログイン状態を決める。トークンがあればログイン中とし、access token の期限切れは api client の refresh に任せる
 */
export const restoreSession = async (): Promise<void> => {
  try {
    const tokens = await getStoredTokens()
    useAuthStore.getState().setStatus(tokens ? "signedIn" : "signedOut")
  } catch (error) {
    /**
     * secure-store を読めない（端末の Keystore の不具合など）ときはログインし直してもらう
     */
    console.warn("Failed to restore session:", error)
    useAuthStore.getState().setStatus("signedOut")
  }
}

/**
 * GitHub でログインする。認可画面で得た code をトークンに交換して保存し、この端末のリマインダーの予約を取り消してからログイン中にする。
 * 認可画面を閉じられたら cancelled、交換・保存に失敗したら failed を返す
 */
export const signInWithGitHub = async (): Promise<SignInResult> => {
  try {
    const session = await openGitHubAuthSession()
    if (session.kind !== "success") return session.kind

    const response = await authApi.signInWithGitHub({
      code: session.code,
      code_verifier: session.codeVerifier,
      redirect_uri: GITHUB_MOBILE_REDIRECT_URI,
      timezone: Localization.getCalendars()[0]?.timeZone ?? undefined,
    })
    await saveTokens({ accessToken: response.access_token, refreshToken: response.refresh_token })
  } catch (error) {
    console.warn("Failed to sign in with GitHub:", error)
    return "failed"
  }

  await cancelStudyRemindersBeforeSync()
  useAuthStore.getState().setStatus("signedIn")
  return "signedIn"
}

/**
 * 開発用に、seed 済みの dev ユーザーとしてログインする。api の dev-login で受け取ったトークンを GitHub でログインしたときと同じく保存し、
 * リマインダーの予約を取り消してからログイン中にする。`__DEV__` でなければ何もせずに failed を返す
 */
export const signInAsDevUser = async (email: string): Promise<SignInResult> => {
  if (!__DEV__) return "failed"
  try {
    const response = await authApi.devLogin({ email })
    await saveTokens({ accessToken: response.access_token, refreshToken: response.refresh_token })
  } catch (error) {
    console.warn("Failed to sign in as dev user:", error)
    return "failed"
  }

  await cancelStudyRemindersBeforeSync()
  useAuthStore.getState().setStatus("signedIn")
  return "signedIn"
}

/**
 * この端末からログアウトする。refresh token を api 側で失効させ、リマインダーの予約・通知センターに届き済みのリマインダー・保存したトークン・
 * 挑戦の store を消してから未ログインにする（他の端末はログインしたまま）
 */
export const signOut = async (): Promise<void> => {
  await revokeRefreshToken()
  await cancelStudyReminders()
  await clearStoredTokens()
  useAttemptStore.getState().clearStoreAttempts()
  useAuthStore.getState().setStatus("signedOut")
}

/**
 * この端末のリマインダーの予約と、通知センターに届き済みのリマインダーを消し、リマインダーの store を空にする。失敗しても投げずに警告を出す
 */
const cancelStudyReminders = async (): Promise<void> => {
  try {
    await clearStudyReminders()
  } catch (error) {
    /**
     * 失敗してもログアウトは続ける（次にログインしたときの同期で、そのユーザーの設定に作り直される）
     */
    console.warn("Failed to cancel study reminders:", error)
  }
}

/**
 * ログインしたユーザーのリマインダーを同期する前に、この端末に残っているリマインダーの予約を取り消す。失敗しても投げずに警告を出す
 */
const cancelStudyRemindersBeforeSync = async (): Promise<void> => {
  try {
    await cancelStudyRemindersOnSignIn()
  } catch (error) {
    console.warn("Failed to cancel study reminders:", error)
  }
}

/**
 * この端末に保存した refresh token を api 側で失効させる。トークンが保存されていなければ何もせず、失敗しても投げずに警告を出す
 */
const revokeRefreshToken = async (): Promise<void> => {
  const tokens = await getStoredTokens()
  if (!tokens) return
  try {
    await authApi.logout(tokens.refreshToken)
    /**
     * access token の期限切れで途中に refresh が挟まると、送った refresh token はローテーションで失効済みになり、
     * 新しい refresh token が api 側に残る。その場合は新しい方も失効させる
     */
    const latestTokens = await getStoredTokens()
    if (latestTokens && latestTokens.refreshToken !== tokens.refreshToken) await authApi.logout(latestTokens.refreshToken)
  } catch (error) {
    console.warn("Failed to revoke refresh token:", error)
  }
}
