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
 * 日付だけ（UTC のその日の 0 時）か、時差の付いた日時だけを受ける。時差の無い日時は、new Date() が動かしたマシンのタイムゾーンで読む
 */
const UNTIL_PATTERN = /^(\d{4}-\d{2}-\d{2})(T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d))?$/

/**
 * new Date() は 2027-02-30 を 03-02 に繰り上げて読むので、書いた日付のまま読めるかを確かめる
 */
const isExistingDate = (date: string): boolean => {
  const parsed = new Date(`${date}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

const parseUntil = (value: string): Date | null => {
  const match = UNTIL_PATTERN.exec(value)
  if (!match || !isExistingDate(match[1])) return null
  const until = new Date(value)
  return Number.isNaN(until.getTime()) ? null : until
}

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
 * 不正なら null。--until は now より後でなければならず、--plan free には付けられない
 */
export const parseSetUserPlanArgs = (args: string[], now: Date): SetUserPlanArgs | null => {
  const values = readOptions(args)
  if (!values?.email || !EMAIL_PATTERN.test(values.email) || !values.plan || !isPlan(values.plan)) return null
  const endsAt = values.until === undefined ? null : parseUntil(values.until)
  if (values.until !== undefined && (endsAt === null || endsAt <= now)) return null
  if (values.plan === "free" && endsAt !== null) return null
  return { email: normalizeEmail(values.email), endsAt, note: values.note ?? null, plan: values.plan }
}
