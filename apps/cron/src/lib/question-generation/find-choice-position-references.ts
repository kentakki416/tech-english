import { QUESTION_CHOICE_COUNT } from "@repo/domain"

import { convertChoiceIndexToLetter } from "./choice-letter"

const CHOICE_LETTER = `[A-${convertChoiceIndexToLetter(QUESTION_CHOICE_COUNT - 1)}]`

/**
 * 英数字の語の一部ではない選択肢の記号。API の A・4 GB の B には当たらない
 */
const STANDALONE_CHOICE_LETTER = `(?<![A-Za-z0-9_])${CHOICE_LETTER}(?![A-Za-z0-9_])`

const CHOICE_ORDINAL = "(?:\\d+\\s*(?:つ目|番目)|最初|最後)"

const CHOICE_JUDGEMENT = "(?:誤り|不正解|正解|正しい|間違い)"

/**
 * 選択肢を位置で指す語句。順番と記号は、選択肢を指すと分かる語（「の選択肢」・正誤の語）が続くときだけ当てる
 * （「2 つ目の限界」・「4 GB は正しい」は当てない）
 */
const CHOICE_POSITION_REFERENCE_PATTERN = new RegExp([
  // 2 つ目の選択肢・A の選択肢・最後は誤り・B が正解
  `(?:${CHOICE_ORDINAL}|${STANDALONE_CHOICE_LETTER})\\s*(?:の選択肢|[はもが]\\s*${CHOICE_JUDGEMENT})`,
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
