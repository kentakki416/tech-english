import type { ReminderSetting } from "@repo/domain"

/**
 * すべての項目を上書きする。
 * time は "HH:mm"、weekdays は ISO の曜日番号（1〜7）の配列（値域・並び順は呼び出し側で整える）
 */
export type UpsertReminderSettingInput = Pick<ReminderSetting, "isEnabled" | "time" | "weekdays">

/**
 * リマインダーの設定（reminder_settings。1 ユーザー 1 行）のリポジトリ
 */
export interface ReminderSettingRepository {
  /**
   * そのユーザーのリマインダーの設定を返す。未保存なら null
   */
  findByUserId(userId: number): Promise<ReminderSetting | null>
  /**
   * user_id の行があれば全項目を上書き、無ければ作る。存在しない userId は外部キー違反で throw する
   */
  upsertByUserId(userId: number, data: UpsertReminderSettingInput): Promise<ReminderSetting>
}
