import "server-only"

import type { AdminNotification } from "./notification.entity"

/**
 * tech-english には今は通知の元が無いため、api を呼ばないスタブにしている。
 * 通知を作るときは、ここを API の呼び出しに差し替える（画面側は変えなくてよい）
 */
export const notificationApi = {
  /**
   * admin への通知の一覧を返す。今は常に空の配列
   */
  getList: async (): Promise<AdminNotification[]> => [],

  /**
   * admin への通知をすべて既読にする。今は何もしない
   */
  markAllAsRead: async (): Promise<void> => Promise.resolve(),
}
