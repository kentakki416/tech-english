import { parseArgs } from "node:util"

import { passageIdSchema } from "../passage-id"

export type ExportPassagesArgs = {
  /**
   * 書き出す JSON のパス
   */
  outPath: string
  /**
   * 書き出す問題の id。null は公開中の問題すべて
   */
  passageIds: number[] | null
}

export type ImportPassagesArgs = {
  /**
   * false は計画を表示するだけで書き込まない
   */
  apply: boolean
  /**
   * 読む JSON のパス
   */
  filePath: string
  /**
   * 書き込む先として指定した接続先（user@host:port/db）。apply のときは必ずある
   */
  target: string | null
}

/**
 * export:passages の引数（`--out=<path>` と、任意の `--passage-ids=1,2,3`）を読む。
 * `--out` が無い・未知のフラグ・位置引数・正の整数でない id は throw する
 */
export const parseExportPassagesArgs = (argv: string[]): ExportPassagesArgs => {
  const { values } = parseArgs({
    allowPositionals: false,
    args: argv,
    options: {
      "out": { type: "string" },
      "passage-ids": { type: "string" },
    },
    strict: true,
  })
  if (!values.out) throw new Error("--out=<path> is required")
  const rawPassageIds = values["passage-ids"]
  if (rawPassageIds === undefined) return { outPath: values.out, passageIds: null }
  const passageIds = rawPassageIds.split(",").map((rawId) => {
    const parsed = passageIdSchema.safeParse(rawId.trim())
    if (!parsed.success) throw new Error(`--passage-ids must be comma-separated positive integers: ${rawPassageIds}`)
    return parsed.data
  })
  return { outPath: values.out, passageIds: [...new Set(passageIds)] }
}

/**
 * import:passages の引数（`--file=<path>`、書き込むときの `--apply` と `--target=<user@host:port/db>`）を読む。
 * `--file` が無い・`--target` の無い `--apply`・未知のフラグ・位置引数は throw する
 */
export const parseImportPassagesArgs = (argv: string[]): ImportPassagesArgs => {
  const { values } = parseArgs({
    allowPositionals: false,
    args: argv,
    options: {
      apply: { type: "boolean" },
      file: { type: "string" },
      target: { type: "string" },
    },
    strict: true,
  })
  if (!values.file) throw new Error("--file=<path> is required")
  const apply = values.apply ?? false
  if (apply && !values.target) {
    throw new Error("--apply needs --target=<user@host:port/db>. Run without --apply first; the dry run prints the value to pass")
  }
  return { apply, filePath: values.file, target: values.target || null }
}
