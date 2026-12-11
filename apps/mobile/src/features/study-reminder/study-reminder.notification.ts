import * as Notifications from "expo-notifications"
import { Platform } from "react-native"

import type { GetUserReminderResponse } from "@repo/api-schema"

import { buildStudyReminderRequests, isStudyReminderIdentifier, STUDY_REMINDER_CHANNEL_ID } from "./study-reminder.schedule"

export type NotificationPermission = Pick<Notifications.NotificationPermissionsStatus, "canAskAgain" | "status">

/**
 * web 表示（開発時の確認用）ではローカル通知を予約できない（expo-notifications が UnavailabilityError を投げる）。
 * web では OS の通知に触れず、設定の保存だけを行う（権限は null として扱い、案内も出さない）
 */
const IS_LOCAL_NOTIFICATION_SUPPORTED = Platform.OS !== "web"

/**
 * OS から読んだ通知の権限を、許可の状態ともう一度求められるかだけの形にする。iOS の provisional は許可（granted）にする
 */
const convertToNotificationPermission = (result: Notifications.NotificationPermissionsStatus): NotificationPermission => ({
  canAskAgain: result.canAskAgain,
  /**
   * iOS の provisional（通知センターにだけ静かに届く）も届くので許可とみなす。この app からは provisional を求めない
   */
  status: result.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ? Notifications.PermissionStatus.GRANTED : result.status,
})

/**
 * 通知が許可されているかを判定する。権限が null（web 表示）なら false を返す
 */
export const isNotificationPermissionGranted = (permission: NotificationPermission | null): boolean =>
  permission?.status === Notifications.PermissionStatus.GRANTED

/**
 * 学習のリマインダーを届ける Android の通知チャンネルを作る。Android でなければ何もしない
 */
export const ensureStudyReminderChannel = async (): Promise<void> => {
  if (Platform.OS !== "android") return
  await Notifications.setNotificationChannelAsync(STUDY_REMINDER_CHANNEL_ID, {
    importance: Notifications.AndroidImportance.DEFAULT,
    name: "学習のリマインダー",
  })
}

/**
 * 今の通知の権限を OS から読む（許可のダイアログは出さない）。web 表示では null を返す
 */
export const fetchNotificationPermission = async (): Promise<NotificationPermission | null> => {
  if (!IS_LOCAL_NOTIFICATION_SUPPORTED) return null
  return convertToNotificationPermission(await Notifications.getPermissionsAsync())
}

/**
 * 通知の許可を求め、求めた後の権限を返す（まだ決めていなければ OS のダイアログが出る）。web 表示では null を返す
 */
export const requestNotificationPermission = async (): Promise<NotificationPermission | null> => {
  if (!IS_LOCAL_NOTIFICATION_SUPPORTED) return null
  return convertToNotificationPermission(await Notifications.requestPermissionsAsync())
}

/**
 * この端末の study-reminder-* の予約をすべて取り消す（他の通知には触れない）
 */
export const cancelScheduledStudyReminders = async (): Promise<void> => {
  if (!IS_LOCAL_NOTIFICATION_SUPPORTED) return
  const requests = await Notifications.getAllScheduledNotificationsAsync()
  await Promise.all(
    requests
      .filter(request => isStudyReminderIdentifier(request.identifier))
      .map(async request => Notifications.cancelScheduledNotificationAsync(request.identifier)),
  )
}

/**
 * 通知センターに届いている study-reminder-* の通知をすべて消す（他の通知には触れない）。
 * 届いた通知の識別子は予約したときの識別子のまま（iOS は UNNotificationRequest、Android は通知の tag）
 */
export const dismissPresentedStudyReminders = async (): Promise<void> => {
  if (!IS_LOCAL_NOTIFICATION_SUPPORTED) return
  const notifications = await Notifications.getPresentedNotificationsAsync()
  await Promise.all(
    notifications
      .filter(notification => isStudyReminderIdentifier(notification.request.identifier))
      .map(async notification => Notifications.dismissNotificationAsync(notification.request.identifier)),
  )
}

/**
 * この端末の学習のリマインダーの予約をすべて取り消してから、設定の曜日・時刻で予約し直す（冪等）。
 * オフ、または通知が許可されていなければ取り消すだけにする
 */
export const rescheduleStudyReminders = async (setting: GetUserReminderResponse, permission: NotificationPermission | null): Promise<void> => {
  await cancelScheduledStudyReminders()
  /**
   * オフ、または許可されていなければ作らない。あとから許可されたら、前面に戻したときの同期で作られる
   */
  if (!setting.is_enabled || !isNotificationPermissionGranted(permission)) return
  for (const request of buildStudyReminderRequests(setting)) {
    await Notifications.scheduleNotificationAsync(request)
  }
}
