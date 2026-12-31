import type { StudyHistoryEntryResponse } from "@repo/api-schema"

import { buildGrammarSectionHref } from "@/features/grammar/grammar-toc"

/**
 * 学習履歴の行の種類の名前（ナビの項目の名前とそろえる）
 */
const STUDY_HISTORY_KIND_LABELS: Record<StudyHistoryEntryResponse["kind"], string> = {
  grammar_section: "文法",
  grammar_test: "文法",
  reading: "読解",
  vocabulary: "単語",
}

/**
 * 学習履歴の行の種類の名前（読解・文法・単語）を返す
 */
export const getStudyHistoryKindLabel = (entry: StudyHistoryEntryResponse): string => STUDY_HISTORY_KIND_LABELS[entry.kind]

/**
 * 学習履歴の行の、React の key にする文字列を返す。日の中で一意（節は節のキー、単語帳は 1 日 1 行）
 */
export const getStudyHistoryEntryKey = (entry: StudyHistoryEntryResponse): string => {
  switch (entry.kind) {
  case "reading":
  case "grammar_test":
    return `${entry.kind}-${entry.id}`
  case "grammar_section":
    return `${entry.kind}-${entry.section_key}`
  case "vocabulary":
    return entry.kind
  }
}

/**
 * 学習履歴の行の時刻 `HH:mm`（読解は提出、文法は最後の活動、単語帳はその日の最後の答え）を返す
 */
export const getStudyHistoryEntryTime = (entry: StudyHistoryEntryResponse): string =>
  entry.kind === "reading" ? entry.submitted_time : entry.time

/**
 * 学習履歴の行の学習時間（秒）を返す
 */
export const getStudyHistoryEntrySeconds = (entry: StudyHistoryEntryResponse): number =>
  entry.kind === "reading" ? entry.elapsed_seconds : entry.study_seconds

/**
 * 学習履歴の行の題名を返す。今は見えない章の文法の行（title が null）は、題名の代わりに公開を終えた節・章末テストであることを書く
 */
export const getStudyHistoryEntryTitle = (entry: StudyHistoryEntryResponse): string => {
  switch (entry.kind) {
  case "reading":
    return entry.title
  case "grammar_section":
    return entry.title ?? "公開を終えた節"
  case "grammar_test":
    return entry.title ?? "公開を終えた章の章末テスト"
  case "vocabulary":
    return "単語帳"
  }
}

/**
 * 学習履歴の行を押したときの行き先を返す。読解は結果、文法は節か章末テスト、単語帳は単語帳のトップ。今は見えない章の文法の行は null（押せない）
 */
export const buildStudyHistoryEntryHref = (entry: StudyHistoryEntryResponse): string | null => {
  switch (entry.kind) {
  case "reading":
    return `/attempts/${entry.id}/result`
  case "grammar_section":
  case "grammar_test":
    return entry.title === null ? null : buildGrammarSectionHref(entry.section_key)
  case "vocabulary":
    return "/vocabulary"
  }
}

/**
 * 学習履歴の行の結果の文（文法の節は「正解 1 / 2」、章末テストは「正解 7 / 9」、単語帳は「6 枚（覚えた 4）」）を返す。
 * 読解（正誤のマスで出す）と、答えずに完了だけした日の文法の節は空文字
 */
export const formatStudyHistoryEntryResult = (entry: StudyHistoryEntryResponse): string => {
  switch (entry.kind) {
  case "reading":
    return ""
  case "grammar_section":
    return entry.answer_count === 0 ? "" : `正解 ${entry.correct_answer_count} / ${entry.answer_count}`
  case "grammar_test":
    return `正解 ${entry.correct_count} / ${entry.exercise_count}`
  case "vocabulary":
    return `${entry.card_count} 枚（覚えた ${entry.remembered_count}）`
  }
}

/**
 * 学習履歴の行の補足（読解はアシストの有無、文法の節はその日に完了したら「完了」、章末テストは合格したら「合格」）を返す。無ければ空文字
 */
export const formatStudyHistoryEntryNote = (entry: StudyHistoryEntryResponse): string => {
  switch (entry.kind) {
  case "reading":
    return entry.used_assist ? "アシストあり" : "アシストなし"
  case "grammar_section":
    return entry.is_completed ? "完了" : ""
  case "grammar_test":
    return entry.is_passed ? "合格" : ""
  case "vocabulary":
    return ""
  }
}
