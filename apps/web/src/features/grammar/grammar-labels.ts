import type { GetGrammarCatalogResponse, GetGrammarSectionResponse, GrammarExample, GrammarSentenceDiagramSegment } from "@repo/api-schema"

import type { GrammarChapterState, GrammarChapterStateFilter } from "./grammar-toc"

export type GrammarExampleSource = GrammarExample["source"]

export type GrammarSectionKind = GetGrammarSectionResponse["kind"]

export type GrammarFigureRole = GrammarSentenceDiagramSegment["role"]

export type GrammarLevel = GetGrammarCatalogResponse["parts"][number]["level"]

export type GrammarRoleTone = "complement" | "object" | "other" | "subject" | "verb"

/**
 * 「Issue」「PR」は GitHub の物の名前なので英語のまま出す
 */
export const GRAMMAR_SOURCE_LABELS: Record<GrammarExampleSource, string> = {
  api_reference: "API リファレンス",
  changelog: "変更履歴",
  chat: "チャット",
  cli: "コマンド",
  code_comment: "コードのコメント",
  code_review: "PR のレビュー",
  commit_message: "コミットメッセージ",
  docs: "ドキュメント",
  error_message: "エラーメッセージ",
  issue: "Issue",
  log: "ログ",
  pull_request: "PR の説明",
}

export const GRAMMAR_SECTION_KIND_LABELS: Record<GrammarSectionKind, { long: string, short: string }> = {
  practice: { long: "解く節", short: "解く" },
  read: { long: "読む節", short: "読む" },
}

/**
 * 札の文字（letter）は文の要素の S・V・O・C・M だけに付ける。ほかの役割は色の系統だけを寄せ、日本語の名前で伝える
 */
export const GRAMMAR_ROLE_DISPLAY: Record<GrammarFigureRole, { letter: string | null, name: string, tone: GrammarRoleTone }> = {
  agent: { letter: null, name: "する側", tone: "other" },
  auxiliary: { letter: null, name: "助動詞", tone: "verb" },
  base_verb: { letter: null, name: "動詞の原形", tone: "verb" },
  be: { letter: null, name: "be 動詞", tone: "verb" },
  complement: { letter: "C", name: "補語", tone: "complement" },
  connector: { letter: null, name: "つなぐ語", tone: "other" },
  determiner: { letter: null, name: "限定詞", tone: "other" },
  head: { letter: null, name: "中心の名詞", tone: "other" },
  modal: { letter: null, name: "助動詞", tone: "verb" },
  modifier: { letter: "M", name: "修飾", tone: "other" },
  not: { letter: null, name: "否定", tone: "other" },
  object: { letter: "O", name: "目的語", tone: "object" },
  particle: { letter: null, name: "小さな語", tone: "verb" },
  past_participle: { letter: null, name: "過去分詞", tone: "verb" },
  preposition: { letter: null, name: "前置詞", tone: "other" },
  subject: { letter: "S", name: "主語", tone: "subject" },
  there: { letter: null, name: "there", tone: "other" },
  verb: { letter: "V", name: "動詞", tone: "verb" },
}

/**
 * 例文の出どころが、等幅の字で出すもの（コマンド・エラーメッセージ・ログ）かを返す
 */
export const isMonospaceSource = (source: GrammarExampleSource): boolean =>
  source === "cli" || source === "error_message" || source === "log"

/**
 * level は難易度の札の段。features から components の型を読まないので、札の段の型（1〜3）にはここで合わせる
 */
export const GRAMMAR_LEVEL_DISPLAY = {
  basic: { label: "基礎", level: 1 },
  intermediate: { label: "中級", level: 2 },
} as const satisfies Record<GrammarLevel, { label: string, level: 1 | 2 | 3 }>

export const GRAMMAR_CHAPTER_STATE_LABELS: Record<GrammarChapterState, string> = {
  completed: "完了",
  in_progress: "途中",
  not_started: "未着手",
}

export const GRAMMAR_CHAPTER_STATE_FILTER_OPTIONS: readonly { label: string, value: GrammarChapterStateFilter }[] = [
  { label: "すべて", value: "all" },
  { label: "未着手", value: "not_started" },
  { label: "途中", value: "in_progress" },
  { label: "完了", value: "completed" },
]
