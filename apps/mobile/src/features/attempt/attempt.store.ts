import { create } from "zustand"

import type { GetAttemptResponse } from "@repo/api-schema"

type AttemptState = {
  attemptsById: Record<number, GetAttemptResponse>
  /**
   * 持っている挑戦をすべて捨てる
   */
  clearStoreAttempts: () => void
  /**
   * 挑戦を、その挑戦 ID のところに入れる（同じ ID の挑戦があれば置き換える）
   */
  setStoreAttempt: (attempt: GetAttemptResponse) => void
}

/**
 * 開始・提出のレスポンスを挑戦 ID ごとに持つ store。解答・結果の画面を、開いた直後に通信を待たずに描画するために持つ。
 * ユーザーごとのデータなので、次にログインした別のユーザーに見せないよう、ログアウト・強制ログアウト・アカウント削除のときに空にする
 */
export const useAttemptStore = create<AttemptState>((set) => ({
  attemptsById: {},
  clearStoreAttempts: () => set({ attemptsById: {} }),
  setStoreAttempt: (attempt) => set((state) => ({ attemptsById: { ...state.attemptsById, [attempt.id]: attempt } })),
}))
