import { parseArgs } from "node:util"

import { passageIdSchema } from "../passage-id"

export type GenerateQuestionsArgs = {
  /**
   * 指定があればその 1 件だけを生成する（下書きの上限を見ない）。無ければ collected を古い順に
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
