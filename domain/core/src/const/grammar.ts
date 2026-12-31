export const GRAMMAR_ACTIVITY_KINDS = ["answer", "complete", "test"] as const

/**
 * かな・漢字・和文の記号（U+3001〜U+30FF・U+3400〜U+9FFF）。NFKC でならした後に当てるので、全角の空白（U+3000）は空白になって当たらず、半角カナはかなになって当たる
 */
export const GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN = /[\u3001-\u30FF\u3400-\u9FFF]/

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
 * 答え・完了・採点の 1 回に数える秒数（前に送ってからの秒数）の上限。本文を読んでいた時間も入るので、単語帳の 1 枚の上限（VOCABULARY_MAX_CARD_SECONDS）より長くする
 */
export const GRAMMAR_MAX_ACTIVITY_SECONDS = 1800

export const GRAMMAR_NOTE_TONES = ["pitfall", "tip"] as const

/**
 * 注意書きの見出しに出す名前。教材のヒントが「「気をつけること」を見直し」のようにこの名前で本文を指すので、教材の言葉として 1 か所に置く
 */
export const GRAMMAR_NOTE_TONE_TITLES = {
  pitfall: "気をつけること",
  tip: "ポイント",
} as const satisfies Record<(typeof GRAMMAR_NOTE_TONES)[number], string>

/**
 * 節のキーは `{章のキー}.{節の名前}`。章末テストは `{章のキー}.test`。
 * 一度公開したら変えない（進捗の記録と学習パスのマスがキーで引く）
 */
export const GRAMMAR_SECTION_KEY_PATTERN = /^[a-z0-9-]+\.[a-z0-9-]+$/

export const GRAMMAR_SECTION_KINDS = ["practice", "read"] as const

export const GRAMMAR_TEST_PASS_RATIO = 0.7

export const GRAMMAR_TEST_SECTION_NAME = "test"
