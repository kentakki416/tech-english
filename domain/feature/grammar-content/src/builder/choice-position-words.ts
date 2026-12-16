import type { GrammarCatalog, GrammarCatalogExercise } from "@repo/domain"

import { type ContentIssue, createContentWarning } from "./content-issue"

/**
 * 選択肢を位置で指す言葉（「2 つめ」「3 番目」「選択肢 A」「最初の選択肢」「最後の選択肢」など）。
 * 「N つめ」「N 番目」のうち、後ろが「の空所」「の文」「の手順」「の引数」のものは選択肢でないものの番号なので除く。
 * 「選択肢 4 つ」のように後ろが「つ」「個」のものは数を言っているので除く
 */
const CHOICE_POSITION_WORD_PATTERN = /(?:[0-9０-９]+|[一二三四])\s*(?:つ|個|番)[め目](?!\s*の\s*(?:空所|文|手順|引数))|選択肢\s*[A-DＡ-Ｄ1-4１-４](?![0-9０-９A-Za-z]|\s*[つ個])|(?:最初|最後)の選択肢/g

/**
 * 文の中の、選択肢を位置で指す言葉を、出てくる順に重複なく並べて返す
 */
const findChoicePositionWords = (text: string): string[] => [...new Set(text.match(CHOICE_POSITION_WORD_PATTERN) ?? [])]

/**
 * 設問のうち 4 択の解説（explanation_ja）・よくある間違い（mistake_ja）・ヒント（hint_ja）について、選択肢を位置で指す言葉がある欄ごとに choice_position_word の注意を作る。
 * where は設問を含む節か章末テストのキー
 */
const findExercisePositionWordIssues = (exercises: readonly GrammarCatalogExercise[], where: string): ContentIssue[] =>
  exercises
    .filter((exercise) => exercise.type === "choice")
    .flatMap((exercise) => [
      { field: "explanation_ja", text: exercise.explanationJa },
      { field: "mistake_ja", text: exercise.mistakeJa },
      { field: "hint_ja", text: exercise.hintJa ?? "" },
    ].flatMap(({ field, text }) => {
      const words = findChoicePositionWords(text)
      if (words.length === 0) return []
      return [createContentWarning(
        "choice_position_word",
        `${where}#${exercise.key}`,
        `${field} が選択肢を位置で指している（${words.map((word) => `「${word}」`).join("")}）。`
          + "画面は選択肢を並べ替えて出すので、選択肢の文（またはその一部）を「」で引いて指す",
      )]
    }))

/**
 * カタログの全部の節と章末テストの 4 択について、解説・よくある間違い・ヒントで選択肢を位置で指している欄の注意を集める
 */
export const findChoicePositionWordIssues = (catalog: GrammarCatalog): ContentIssue[] =>
  catalog.parts
    .flatMap((part) => part.chapters)
    .flatMap((chapter) => [
      ...chapter.sections.flatMap((section) => findExercisePositionWordIssues(section.exercises, section.key)),
      ...findExercisePositionWordIssues(chapter.test.exercises, chapter.test.key),
    ])

export const forTesting = { findChoicePositionWords }
