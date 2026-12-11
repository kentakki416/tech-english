import { create } from "zustand"

/**
 * ログイン状態。loading は起動直後に secure-store を読み終えるまで
 */
export type AuthStatus = "loading" | "signedIn" | "signedOut"

type AuthState = {
  /**
   * ログイン状態を status に置き換える
   */
  setStatus: (status: AuthStatus) => void
  status: AuthStatus
}

/**
 * この端末のログイン状態を持つ store。起動直後は loading で始まる
 */
export const useAuthStore = create<AuthState>((set) => ({
  setStatus: (status) => set({ status }),
  status: "loading",
}))
