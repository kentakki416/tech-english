import type { ReminderSetting } from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"
import { logger } from "@repo/logger"

import type { ReminderSettingRepository, UpsertReminderSettingInput, UserRepository } from "../repository"

/**
 * API が返すリマインダーの設定（保存済みの値か既定値）
 */
type ReminderSchedule = Pick<ReminderSetting, "isEnabled" | "time" | "weekdays">

const DEFAULT_REMINDER_SCHEDULE: ReminderSchedule = { isEnabled: false, time: "21:00", weekdays: [1, 2, 3, 4, 5, 6, 7] }

/**
 * ユーザーのリマインダーの設定（オン・オフ・時刻・曜日）を返す。保存した設定が無ければ既定値（オフ・21:00・毎日）を返す
 */
export const getReminderSetting = async (
  userId: number,
  repo: { reminderSettingRepository: ReminderSettingRepository },
): Promise<Result<ReminderSchedule>> => {
  /**
   * 読み取りなのでユーザーの存在は確かめない（削除済みなら行が無く既定値になる）
   */
  const setting = await repo.reminderSettingRepository.findByUserId(userId)
  if (!setting) {
    /**
     * 既定値の配列を呼び出し側に共有させない
     */
    return ok({ ...DEFAULT_REMINDER_SCHEDULE, weekdays: [...DEFAULT_REMINDER_SCHEDULE.weekdays] })
  }
  return ok({ isEnabled: setting.isEnabled, time: setting.time, weekdays: setting.weekdays })
}

/**
 * ユーザーのリマインダーの設定を、曜日を昇順に並べて保存し、保存した設定を返す。ユーザーが居なければ 401。
 * 値域（曜日 1〜7・重複なし・時刻の 15 分刻み）は検証しない
 */
export const saveReminderSetting = async (
  input: { data: UpsertReminderSettingInput; userId: number },
  repo: { reminderSettingRepository: ReminderSettingRepository; userRepository: UserRepository },
): Promise<Result<ReminderSchedule>> => {
  const { data, userId } = input
  /**
   * 削除済みユーザーの access token（JWT なので最長 15 分は残る）で書き込まれないよう、先にユーザーの存在を確かめて 401 にする
   * （外部キー違反の 500 にしない）
   */
  const user = await repo.userRepository.findById(userId)
  if (!user) {
    logger.debug("ReminderService: User not found", {
      userId,
    })
    return err(unauthorizedError("User not found"))
  }

  const weekdays = [...data.weekdays].sort((a, b) => a - b)
  const setting = await repo.reminderSettingRepository.upsertByUserId(userId, { ...data, weekdays })
  logger.info("ReminderService: Reminder setting saved", {
    userId,
  })
  return ok({ isEnabled: setting.isEnabled, time: setting.time, weekdays: setting.weekdays })
}
