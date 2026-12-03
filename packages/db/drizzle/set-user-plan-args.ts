import { parseArgs } from "node:util"

import { isPlan, normalizeEmail, type Plan } from "@repo/domain"

import { EMAIL_PATTERN } from "./email-pattern"

export type SetUserPlanArgs = {
  email: string
  endsAt: Date | null
  note: string | null
  plan: Plan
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
 * 不正なら null。--until は new Date() で読める日時（日付だけなら UTC のその日の 0 時）で、now より後でなければならない。--plan free には付けられない
 */
export const parseSetUserPlanArgs = (args: string[], now: Date): SetUserPlanArgs | null => {
  const values = readOptions(args)
  if (!values?.email || !EMAIL_PATTERN.test(values.email) || !values.plan || !isPlan(values.plan)) return null
  const endsAt = values.until === undefined ? null : new Date(values.until)
  if (endsAt !== null && (Number.isNaN(endsAt.getTime()) || endsAt <= now)) return null
  if (values.plan === "free" && endsAt !== null) return null
  return { email: normalizeEmail(values.email), endsAt, note: values.note ?? null, plan: values.plan }
}
