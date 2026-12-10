export const CONTENT_ISSUE_CODES = [
  "accepted_duplicated",
  "accepted_japanese",
  "chapter_exercise_types",
  "chapter_key_mismatch",
  "chapter_missing",
  "chapter_status_mixed",
  "choices_duplicated",
  "code_without_sentence",
  "duplicate_key",
  "figure_segments_mismatch",
  "fill_blank_blank_count",
  "frontmatter_missing",
  "highlight_in_body",
  "highlight_invalid",
  "illustration_missing",
  "illustration_too_large",
  "note_unbalanced",
  "reference_not_found",
  "reference_unused",
  "reorder_answer_not_permutation",
  "reorder_answers_duplicated",
  "reorder_tokens_solved",
  "schema_invalid",
  "section_exercise_count",
  "section_exercise_types",
  "section_key_mismatch",
  "section_name_reserved",
  "section_order_mismatch",
  "test_exercise_types",
  "test_key_mismatch",
  "unsupported_syntax",
  "yaml_invalid",
] as const

export type ContentIssueCode = (typeof CONTENT_ISSUE_CODES)[number]

export type ContentIssue = {
  code: ContentIssueCode
  level: "error" | "warning"
  message: string
  where: string
}

export const isContentIssueCode = (value: unknown): value is ContentIssueCode =>
  (CONTENT_ISSUE_CODES as readonly unknown[]).includes(value)

export const createContentError = (code: ContentIssueCode, where: string, message: string): ContentIssue =>
  ({ code, level: "error", message, where })

export const createContentWarning = (code: ContentIssueCode, where: string, message: string): ContentIssue =>
  ({ code, level: "warning", message, where })

export const hasContentError = (issues: readonly ContentIssue[]): boolean =>
  issues.some((issue) => issue.level === "error")

export const formatContentIssue = (issue: ContentIssue): string =>
  `[${issue.level === "error" ? "ERROR" : "WARN"}] ${issue.where}: ${issue.message}（${issue.code}）`
