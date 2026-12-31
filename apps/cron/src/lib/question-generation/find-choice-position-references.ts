import { QUESTION_CHOICE_COUNT } from "@repo/domain"

import { convertChoiceIndexToLetter } from "./choice-letter"

const CHOICE_LETTER = `[A-${convertChoiceIndexToLetter(QUESTION_CHOICE_COUNT - 1)}]`

/**
 * 英数字の語の一部ではない選択肢の記号。API の A・4 GB の B には当たらない
 */
const STANDALONE_CHOICE_LETTER = `(?<![A-Za-z0-9_])${CHOICE_LETTER}(?![A-Za-z0-9_])`

const CHOICE_ORDINAL = "(?:\\d+\\s*(?:つ目|番目)|最初|最後)"

/**
 * 選択肢の正誤を言う語の語幹（誤り・誤っている・正しくない・間違い・不適切など）
 */
const CHOICE_JUDGEMENT_STEM = "(?:誤|不正解|正解|正し|間違|不適切|適切)"

/**
 * 選択肢を位置で指す語句。順番と記号は、選択肢を指すと分かる語（「の選択肢」・正誤の語）が続くときだけ当てる
 * （「2 つ目の限界」・「4 GB は正しい」は当てない）
 */
const CHOICE_POSITION_REFERENCE_PATTERN = new RegExp([
  // 2 つ目の選択肢・A の選択肢と、最後（は誤り）・B（が正解）。正誤の語は先読みにし、返す語句に語幹だけを残さない
  `(?:${CHOICE_ORDINAL}|${STANDALONE_CHOICE_LETTER})(?:\\s*の選択肢|(?=\\s*[はもが]\\s*${CHOICE_JUDGEMENT_STEM}))`,
  // 選択肢 A・選択肢 2。「選択肢 4 つ」「選択肢 3 個」のような数は除く
  `選択肢\\s*(?:${CHOICE_LETTER}|\\d+)(?![A-Za-z0-9]|\\s*(?:つ(?!目)|個))`,
  // (A)・（B）
  `[（(]${CHOICE_LETTER}[)）]`,
  // 正解は B・正解は 2 つ目
  `正解は\\s*(?:${CHOICE_ORDINAL}|${STANDALONE_CHOICE_LETTER})`,
].join("|"), "g")

/**
 * 解説の中で選択肢を位置で指す語句（「2 つ目の選択肢」「選択肢 A」「（B）」「正解は C」など）を、出てきた順に重複なく返す（無ければ []）
 */
export const findChoicePositionReferences = (explanationJa: string): string[] =>
  [...new Set(explanationJa.match(CHOICE_POSITION_REFERENCE_PATTERN) ?? [])]
