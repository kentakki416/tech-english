export const CONTENT_ISSUE_CODES = [
  "category_mismatch",
  "file_name_invalid",
  "lemma_duplicated",
  "lemma_similar",
  "meaning_too_long",
  "note_missing",
  "schema_invalid",
  "sentence_duplicated",
  "sentence_too_long",
  "surface_in_code",
  "surface_not_found",
  "yaml_invalid",
] as const

export type ContentIssueCode = (typeof CONTENT_ISSUE_CODES)[number]

export type ContentIssue = {
  code: ContentIssueCode
  level: "error" | "warning"
  message: string
  where: string
}

/**
 * 教材の検査のエラー（level が error。1 つでもあればカタログを作らない）を作る
 */
export const createContentError = (code: ContentIssueCode, where: string, message: string): ContentIssue =>
  ({ code, level: "error", message, where })

/**
 * 教材の検査の注意（level が warning。カタログは作る）を作る
 */
export const createContentWarning = (code: ContentIssueCode, where: string, message: string): ContentIssue =>
  ({ code, level: "warning", message, where })

/**
 * 検査の結果にエラー（level が error）が 1 つでもあるかを判定する
 */
export const hasContentError = (issues: readonly ContentIssue[]): boolean =>
  issues.some((issue) => issue.level === "error")

/**
 * 検査のエラー・注意を、`[ERROR] {場所}: {文}（{コード}）` の 1 行の文字列にする
 */
export const formatContentIssue = (issue: ContentIssue): string =>
  `[${issue.level === "error" ? "ERROR" : "WARN"}] ${issue.where}: ${issue.message}（${issue.code}）`
