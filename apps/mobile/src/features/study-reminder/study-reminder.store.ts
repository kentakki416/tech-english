import { create } from "zustand"

import type { GetUserReminderResponse } from "@repo/api-schema"

import type { NotificationPermission } from "./study-reminder.notification"
import type { StudyReminderHref } from "./study-reminder.schedule"

type StudyReminderState = {
  /**
   * 取得した設定と権限を反映する。isEditing（まだ送っていない変更がある）なら画面の値は変えない
   */
  applyFetchedSetting: (setting: GetUserReminderResponse, permission: NotificationPermission | null, isEditing: boolean) => void
  /**
   * 保存できた設定を反映する。isEditing（まだ送っていない変更がある）なら画面の値は変えない
   */
  applySavedSetting: (setting: GetUserReminderResponse, isEditing: boolean) => void
  /**
   * 設定と権限を空にする。通知のタップの遷移待ち（pendingHref）は残す
   */
  clearSetting: () => void
  /**
   * 画面に出す値（setting）だけを変える。最後に API と一致した値（savedSetting）は変えない
   */
  editSetting: (setting: GetUserReminderResponse) => void
  /**
   * 通知のタップ後、ログインを待っている遷移先
   */
  pendingHref: StudyReminderHref | null
  permission: NotificationPermission | null
  /**
   * 設定・権限・通知のタップの遷移待ちをすべて null に戻す
   */
  reset: () => void
  /**
   * 画面に出す値を、最後に API と一致した値（savedSetting）へ戻す
   */
  revertSetting: () => void
  /**
   * 最後に API と一致した値
   */
  savedSetting: GetUserReminderResponse | null
  /**
   * 通知のタップ後にログインを待つ遷移先を置き換える（null で消す）
   */
  setPendingHref: (href: StudyReminderHref | null) => void
  /**
   * 通知の権限を置き換える
   */
  setPermission: (permission: NotificationPermission | null) => void
  /**
   * 画面に出す値。取得前は null
   */
  setting: GetUserReminderResponse | null
}

const INITIAL_STATE = {
  pendingHref: null,
  permission: null,
  savedSetting: null,
  setting: null,
} satisfies Partial<StudyReminderState>

/**
 * 学習のリマインダーの設定・通知の権限・通知のタップ後の遷移待ちを持つ store
 */
export const useStudyReminderStore = create<StudyReminderState>((set) => ({
  ...INITIAL_STATE,
  applyFetchedSetting: (setting, permission, isEditing) => set((state) => ({
    permission,
    savedSetting: setting,
    setting: isEditing ? state.setting : setting,
  })),
  applySavedSetting: (setting, isEditing) => set((state) => ({
    savedSetting: setting,
    setting: isEditing ? state.setting : setting,
  })),
  clearSetting: () => set({ permission: null, savedSetting: null, setting: null }),
  editSetting: (setting) => set({ setting }),
  reset: () => set(INITIAL_STATE),
  revertSetting: () => set((state) => ({ setting: state.savedSetting })),
  setPendingHref: (pendingHref) => set({ pendingHref }),
  setPermission: (permission) => set({ permission }),
}))
