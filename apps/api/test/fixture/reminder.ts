import { eq, reminderSettings } from "@repo/db"

import { testDb } from "../controller/setup"

/**
 * ユーザーのリマインダーの設定（`reminder_settings` テーブルの行）を入れ、入れた行を返す。既定は有効・21:15・weekdays [1, 3, 5]。
 * time は Postgres の time 型にそのまま渡すので "21:15" の形でよい
 */
export const insertReminderSetting = async (
  userId: number,
  overrides: Partial<typeof reminderSettings.$inferInsert> = {},
) => {
  const [row] = await testDb
    .insert(reminderSettings)
    .values({
      isEnabled: true,
      time: "21:15",
      weekdays: [1, 3, 5],
      ...overrides,
      userId,
    })
    .returning()
  return row
}

/**
 * ユーザーのリマインダーの設定の行を DB から読む（Drizzle の行のまま。time は "21:15:00" の形で返る）
 */
export const selectReminderSettingRows = async (userId: number) =>
  testDb.select().from(reminderSettings).where(eq(reminderSettings.userId, userId))
