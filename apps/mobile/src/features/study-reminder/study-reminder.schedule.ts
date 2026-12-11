import * as Notifications from "expo-notifications"

import type { GetUserReminderResponse } from "@repo/api-schema"

export const STUDY_REMINDER_CHANNEL_ID = "study-reminder"
export const STUDY_REMINDER_URL = "techenglish://passages/random"
export const STUDY_REMINDER_HREF = "/passages/random"
const STUDY_REMINDER_ID_PREFIX = "study-reminder-"
const MINUTES_PER_DAY = 24 * 60

export type StudyReminderHref = typeof STUDY_REMINDER_HREF

const STUDY_REMINDER_MESSAGES = [
  { body: "5 分で読める技術英語を 1 問解きませんか？", title: "今日の 1 問" },
  { body: "公式ドキュメントの英文で、今日も少しだけ。", title: "英語のドキュメント、読んでますか？" },
  { body: "1 問解くと、学習カレンダーの今日のマスが灯ります。", title: "今日のマスを灯そう" },
] as const

/**
 * ISO の曜日番号（1 = 月 〜 7 = 日）を、expo の週次トリガーの曜日番号（1 = 日 〜 7 = 土）にする
 */
export const convertIsoWeekdayToExpoWeekday = (isoWeekday: number): number => (isoWeekday % 7) + 1

/**
 * 学習のリマインダーの予約の識別子を、ISO の曜日番号から作る（study-reminder-1 = 月曜）
 */
export const buildStudyReminderIdentifier = (isoWeekday: number): string => `${STUDY_REMINDER_ID_PREFIX}${isoWeekday}`

/**
 * 通知の識別子が、学習のリマインダーとして予約したもの（study-reminder-*）かを判定する
 */
export const isStudyReminderIdentifier = (identifier: string): boolean => identifier.startsWith(STUDY_REMINDER_ID_PREFIX)

/**
 * リマインダーの時刻 "HH:mm" を minutes 分ずらした時刻を返す（0:00 をまたいで循環する）
 */
export const shiftReminderTime = (time: string, minutes: number): string => {
  const [hour, minute] = time.split(":").map(Number)
  const shiftedMinutesOfDay = (((hour * 60 + minute + minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  return `${String(Math.floor(shiftedMinutesOfDay / 60)).padStart(2, "0")}:${String(shiftedMinutesOfDay % 60).padStart(2, "0")}`
}

/**
 * リマインダーの曜日の選択を、isoWeekday の分だけ付け外しした配列を返す。選択中なら外し、未選択なら足して昇順にする。
 * 最後の 1 つは外さない（その場合は受け取った配列をそのまま返す）
 */
export const toggleWeekday = (weekdays: number[], isoWeekday: number): number[] => {
  if (!weekdays.includes(isoWeekday)) return [...weekdays, isoWeekday].sort((a, b) => a - b)
  if (weekdays.length <= 1) return weekdays
  return weekdays.filter(weekday => weekday !== isoWeekday)
}

/**
 * 通知の data.url から、タップしたときに開く画面のパスを決める。学習のリマインダーの URL でなければ null を返す
 */
export const convertNotificationUrlToHref = (url: unknown): StudyReminderHref | null =>
  url === STUDY_REMINDER_URL ? STUDY_REMINDER_HREF : null

/**
 * 学習のリマインダーの設定から、選んだ曜日ごとに設定の時刻に届く毎週の通知の予約を 1 つずつ組み立てる。
 * 文言は昇順に並べた曜日の中での順番で割り当てる
 */
export const buildStudyReminderRequests = (setting: GetUserReminderResponse): Notifications.NotificationRequestInput[] => {
  const [hour, minute] = setting.time.split(":").map(Number)
  return [...setting.weekdays]
    .sort((a, b) => a - b)
    .map((isoWeekday, index) => {
      /**
       * 設定が同じなら毎週同じ曜日に同じ文言になり、月・木のような選び方でも同じ文言が続かない
       */
      const message = STUDY_REMINDER_MESSAGES[index % STUDY_REMINDER_MESSAGES.length]
      return {
        content: {
          body: message.body,
          data: { url: STUDY_REMINDER_URL },
          title: message.title,
        },
        identifier: buildStudyReminderIdentifier(isoWeekday),
        trigger: {
          channelId: STUDY_REMINDER_CHANNEL_ID,
          hour,
          minute,
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: convertIsoWeekdayToExpoWeekday(isoWeekday),
        },
      }
    })
}
