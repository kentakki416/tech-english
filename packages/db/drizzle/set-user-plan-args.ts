import { parseArgs } from "node:util"

import { isPlan, normalizeEmail, type Plan } from "@repo/domain"

import { EMAIL_PATTERN } from "./email-pattern"

export type SetUserPlanArgs = {
  email: string
  endsAt: Date | null
  note: string | null
  plan: Plan
}

/**
 * 時差の付いた日時だけを受ける。日付だけは new Date() が UTC の 0 時と読み（日本時間では 9 時に切れる）、
 * 時差の無い日時は動かしたマシンのタイムゾーンで読むので、どちらも期限を取り違えやすい
 */
const UNTIL_PATTERN = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/

/**
 * `YYYY-MM-DD` の日付が実在する日付かを判定する
 */
const isExistingDate = (date: string): boolean => {
  const parsedDate = new Date(`${date}T00:00:00.000Z`)
  /**
   * new Date() は 2027-02-30 を 03-02 に繰り上げて読むので、書いた日付のまま読めるかを確かめる
   */
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === date
}

/**
 * --until の値を期限の日時として読む。時差の付いた日時（UNTIL_PATTERN）で、実在する日付でなければ null
 */
const parseUntil = (value: string): Date | null => {
  const match = UNTIL_PATTERN.exec(value)
  if (!match || !isExistingDate(match[1])) return null
  const until = new Date(value)
  return Number.isNaN(until.getTime()) ? null : until
}

/**
 * コマンドの引数から --email・--note・--plan・--until の値を読む。知らないオプション・値の無いオプションがあれば null
 */
const readOptions = (args: string[]) => {
  try {
    return parseArgs({
      args,
      options: {
        email: { type: "string" },
        note: { type: "string" },
        plan: { type: "string" },
        until: { type: "string" },
      },
    }).values
  } catch {
    /**
     * 知らないオプション・値の無いオプションは parseArgs が throw するので、ほかの不正な引数と同じく null にする
     */
    return null
  }
}

/**
 * user:set-plan の引数を読み、正規化した email・プラン・期限・メモを返す。不正なら null。
 * --until は now より後でなければならず、--plan free には付けられない
 */
export const parseSetUserPlanArgs = (args: string[], now: Date): SetUserPlanArgs | null => {
  const values = readOptions(args)
  if (!values?.email || !EMAIL_PATTERN.test(values.email) || !values.plan || !isPlan(values.plan)) return null
  const endsAt = values.until === undefined ? null : parseUntil(values.until)
  if (values.until !== undefined && (endsAt === null || endsAt <= now)) return null
  if (values.plan === "free" && endsAt !== null) return null
  return { email: normalizeEmail(values.email), endsAt, note: values.note ?? null, plan: values.plan }
}
