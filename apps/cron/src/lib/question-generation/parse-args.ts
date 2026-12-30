import { parseArgs } from "node:util"

import { passageIdSchema } from "../passage-id"

export type GenerateQuestionsArgs = {
  /**
   * 生成する 1 件の問題の id。無ければ collected の問題を古い順に生成する
   */
  passageId?: number
}

/**
 * generate:questions の引数（`--passage-id=42`）を読む。未知のフラグ・位置引数・正の整数でない passage-id は throw する
 */
export const parseGenerateQuestionsArgs = (argv: string[]): GenerateQuestionsArgs => {
  const { values } = parseArgs({
    allowPositionals: false,
    args: argv,
    options: {
      "passage-id": { type: "string" },
    },
    strict: true,
  })
  const rawPassageId = values["passage-id"]
  if (rawPassageId === undefined) return {}
  const parsed = passageIdSchema.safeParse(rawPassageId)
  if (!parsed.success) throw new Error(`--passage-id must be a positive integer: ${rawPassageId}`)
  return { passageId: parsed.data }
}
