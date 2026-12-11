import AsyncStorage from "@react-native-async-storage/async-storage"

import { DELETE_ACCOUNT_CONFIRMATION_TEXT } from "@repo/api-schema"

import { useAttemptStore } from "@/features/attempt/attempt.store"
import { clearStoredTokens, getStoredTokens } from "@/features/auth/auth.storage"
import { useAuthStore } from "@/features/auth/auth.store"
import { clearStudyReminders } from "@/features/study-reminder/study-reminder.sync"

import { userApi } from "./user.api"

/**
 * 端末の後始末の各処理の名前（失敗したときのログに使う）
 */
const DEVICE_CLEANUP_LABELS = ["study reminders", "stored tokens", "async storage"] as const

/**
 * アカウントを api で削除し、この端末に残るもの（挑戦の store・リマインダー・トークン・AsyncStorage）を消す。ログイン状態（useAuthStore）は変えない。
 * api の呼び出しに失敗したら（通信エラーなど）何も消さずに throw する（そのまま再試行できる）
 */
export const deleteAccount = async (): Promise<void> => {
  const tokens = await getStoredTokens()
  await userApi.delete({
    confirmation: DELETE_ACCOUNT_CONFIRMATION_TEXT,
    /**
     * この端末の refresh token は api 側でその場で失効させる
     */
    refresh_token: tokens?.refreshToken,
  })
  /**
   * トークンは消すが、ログイン状態（useAuthStore）はまだ変えない。変えると Stack.Protected がすぐにログイン画面へ移り、完了の表示を出せないため
   */
  await clearDeviceData()
}

/**
 * この端末の挑戦の store・リマインダー・保存したトークン・AsyncStorage をすべて消す。1 つ失敗しても残りは続け、失敗はログに出すだけで投げない
 */
const clearDeviceData = async (): Promise<void> => {
  useAttemptStore.getState().clearStoreAttempts()
  /**
   * サーバー側は削除済みなので、1 つ失敗しても残りは続け、完了の表示に進む
   */
  const cleanupResults = await Promise.allSettled([
    clearStudyReminders(),
    clearStoredTokens(),
    /**
     * 解答途中のデータ（キーは挑戦 ID）と表示設定。キーの命名に依存しないよう全消去する
     */
    AsyncStorage.clear(),
  ])
  cleanupResults.forEach((result, index) => {
    if (result.status === "rejected") console.warn(`Failed to clear ${DEVICE_CLEANUP_LABELS[index]}:`, result.reason)
  })
}

/**
 * アカウントの削除を終え、ログイン状態を未ログインにする（ここで初めてログイン画面に移る）
 */
export const finishAccountDeletion = (): void => {
  useAuthStore.getState().setStatus("signedOut")
}
