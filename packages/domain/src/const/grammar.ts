export const GRAMMAR_ACTIVITY_KINDS = ["answer", "complete", "test"] as const

/**
 * 答えの入力の上限。教材の決まり（穴埋めは数語、並べ替えは 1 文）より十分大きくし、教材の穴埋めの候補と並べ替えの語もこの中に収める（超えると学習者が正解を送れない）
 */
export const GRAMMAR_ANSWER_TEXT_MAX_LENGTH = 200

export const GRAMMAR_ANSWER_TOKEN_MAX_COUNT = 50

export const GRAMMAR_ANSWER_TOKEN_MAX_LENGTH = 100

export const GRAMMAR_CHAPTER_KEY_PATTERN = /^[a-z0-9-]+$/

export const GRAMMAR_CONTENT_STATUSES = ["draft", "published"] as const

export const GRAMMAR_EXAMPLE_SOURCES = [
  "api_reference",
  "changelog",
  "chat",
  "cli",
  "code_comment",
  "code_review",
  "commit_message",
  "docs",
  "error_message",
  "issue",
  "log",
  "pull_request",
] as const

export const GRAMMAR_EXERCISE_TYPES = ["choice", "fill_blank", "reorder"] as const

export const GRAMMAR_FIGURE_KINDS = ["illustration", "sentence_diagram"] as const

export const GRAMMAR_FIGURE_ROLES = [
  "agent",
  "auxiliary",
  "base_verb",
  "be",
  "complement",
  "connector",
  "determiner",
  "head",
  "modal",
  "modifier",
  "not",
  "object",
  "particle",
  "past_participle",
  "preposition",
  "subject",
  "there",
  "verb",
] as const

export const GRAMMAR_KEY_MAX_LENGTH = 100

export const GRAMMAR_LEVELS = ["basic", "intermediate"] as const

/**
 * 答え・完了・採点のたびに、前に送ってからの秒数を受ける。本文を読んでいた時間も入るので、単語帳の 1 枚（60 秒）より長くする
 */
export const GRAMMAR_MAX_ACTIVITY_SECONDS = 1800

export const GRAMMAR_NOTE_TONES = ["pitfall", "tip"] as const

/**
 * 節のキーは `{章のキー}.{節の名前}`。章末テストは `{章のキー}.test`。
 * 一度公開したら変えない（進捗の記録と学習パスのマスがキーで引く）
 */
export const GRAMMAR_SECTION_KEY_PATTERN = /^[a-z0-9-]+\.[a-z0-9-]+$/

export const GRAMMAR_SECTION_KINDS = ["practice", "read"] as const

export const GRAMMAR_TEST_PASS_RATIO = 0.7

export const GRAMMAR_TEST_SECTION_NAME = "test"
