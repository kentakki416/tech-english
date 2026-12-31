/**
 * admin への通知 1 件
 */
export type AdminNotification = {
  id: string
  /**
   * 通知を出した人などのアイコン。無ければベルのアイコンを出す
   */
  avatarUrl?: string
  body: string
  /**
   * 無ければ遷移しない
   */
  href?: string
  isRead: boolean
  createdAt: string
}
