import {
  calculateQuestionCount,
  CORRECT_CHOICE_LENGTH_MARGIN_PERCENT,
  findSurfaceRange,
  isCorrectChoiceConspicuouslyLong,
  type PassageBlock,
} from "@repo/domain"

import {
  type GeneratedQuestion,
  type GenerateQuestionsOutput,
  generateQuestionsOutputSchema,
  MAX_SHARED_WORDS_IN_DETAIL_ANSWER,
} from "../../prompt"

import { findLongestSharedWordRun } from "./find-longest-shared-word-run"

export type ValidateGeneratedOutputResult =
  | { ok: true; output: GenerateQuestionsOutput }
  | { errors: string[]; ok: false }

/**
 * Zod の検証の問題を `path: message` の 1 行にする（path が無ければ message だけ）
 */
const formatIssue = (issue: { message: string; path: PropertyKey[] }): string =>
  issue.path.length === 0 ? issue.message : `${issue.path.map(String).join(".")}: ${issue.message}`

/**
 * 選択肢に、前後の空白を除いて小文字にすると同じになるものがあるかを判定する
 */
const hasDuplicateChoices = (choices: string[]): boolean =>
  new Set(choices.map((choice) => choice.trim().toLowerCase())).size !== choices.length

/**
 * blockIndex が本文のブロックを指していて、code ブロックでないかを検査し、不合格の理由を返す（合格なら null）
 */
const checkProseBlockIndex = (path: string, blockIndex: number, blocks: PassageBlock[]): string | null => {
  const block: PassageBlock | undefined = blocks[blockIndex]
  if (!block) {
    return `${path}: block ${blockIndex} does not exist (the passage has blocks 0-${blocks.length - 1})`
  }
  if (block.type === "code") return `${path}: block ${blockIndex} is a code block; refer to a block of prose`
  return null
}

/**
 * 詳細の設問の正解が、本文と同じ単語の並びを MAX_SHARED_WORDS_IN_DETAIL_ANSWER 語より長く含んでいないかを検査し、不合格の理由を返す（合格なら null）
 */
const checkDetailAnswerParaphrased = (path: string, question: GeneratedQuestion, blocks: PassageBlock[]): string | null => {
  const run = findLongestSharedWordRun(question.choices[question.correctChoiceIndex], blocks)
  if (!run || run.words.length <= MAX_SHARED_WORDS_IN_DETAIL_ANSWER) return null
  return `${path}: the correct choice repeats ${run.words.length} consecutive words of block ${run.blockIndex} ("${run.words.join(" ")}"); restate the fact in different words`
}

/**
 * 語義以外の設問の正解が、ほかのどの選択肢よりも CORRECT_CHOICE_LENGTH_MARGIN_PERCENT % 以上長くないかを検査し、不合格の理由を返す（合格なら null）
 */
const checkCorrectChoiceNotConspicuouslyLong = (path: string, question: GeneratedQuestion): string | null => {
  if (!isCorrectChoiceConspicuouslyLong(question)) return null
  const correctLength = question.choices[question.correctChoiceIndex].trim().length
  const longestWrongLength = Math.max(
    ...question.choices.filter((_, index) => index !== question.correctChoiceIndex).map((choice) => choice.trim().length),
  )
  return `${path}: the correct choice (${correctLength} characters) is at least ${CORRECT_CHOICE_LENGTH_MARGIN_PERCENT}% longer than every wrong choice (the longest has ${longestWrongLength}), so its length gives the answer away; give the wrong choices as many conditions and details as the correct one`
}

/**
 * 語義の設問の対象の語句が対象のブロックにあり、根拠が同じブロックを指し、引用が対象の語句を含むかを、この順に検査する。
 * 最初に見つかった不合格の理由を、questionPath（questions.N）に欄の名前を続けて返す（合格なら null）
 */
const checkVocabularyTargetAndEvidence = (
  questionPath: string,
  question: GeneratedQuestion,
  target: NonNullable<GeneratedQuestion["vocabularyTarget"]>,
  blocks: PassageBlock[],
): string | null => {
  if (findSurfaceRange(blocks[target.blockIndex].text, target.surface) === null) {
    return `${questionPath}.vocabularyTarget.surface: "${target.surface}" is not in block ${target.blockIndex}; copy the target exactly as written in the block`
  }
  if (question.evidence.blockIndex !== target.blockIndex) {
    return `${questionPath}.evidence.blockIndex: block ${question.evidence.blockIndex} is not the block of vocabularyTarget (block ${target.blockIndex}); quote the sentence that contains the target`
  }
  if (findSurfaceRange(question.evidence.quote, target.surface) === null) {
    return `${questionPath}.evidence.quote: the quote does not contain vocabularyTarget "${target.surface}"; quote the sentence that contains the target`
  }
  return null
}

/**
 * LLM の出力が保存できる形かを検査し、合格なら出力を、不合格なら英語の理由を返す。
 *
 * - Zod（`generateQuestionsOutputSchema`）に合う
 * - `isSuitable = false` なら以降を検査せず合格
 * - 設問数が `calculateQuestionCount(wordCount)` と一致する
 * - 各設問の選択肢が、前後の空白を除いて小文字にしても重複しない
 * - 根拠と `vocabularyTarget` の blockIndex が範囲内で、code ブロックでない
 * - 詳細の設問の正解が、本文と同じ単語の並びを MAX_SHARED_WORDS_IN_DETAIL_ANSWER 語より長く含まない
 * - 語義以外の設問の正解が、ほかのどの選択肢よりも CORRECT_CHOICE_LENGTH_MARGIN_PERCENT % 以上長くない
 * - 語義の設問の対象の語句が対象のブロックにあり、根拠が同じブロックを指し、引用が対象の語句を含む（対象のブロックが正しいときだけ見る）
 *
 * 根拠の引用が本文に無い・和訳の欠け・用語集の語句が見つからないなどは不合格にしない
 */
export const validateGeneratedOutput = (
  json: unknown,
  passage: { blocks: PassageBlock[]; wordCount: number },
): ValidateGeneratedOutputResult => {
  const parsed = generateQuestionsOutputSchema.safeParse(json)
  if (!parsed.success) return { errors: parsed.error.issues.map(formatIssue), ok: false }
  const output = parsed.data
  if (!output.isSuitable) return { ok: true, output }

  const errors: string[] = []
  const expectedQuestionCount = calculateQuestionCount(passage.wordCount)
  if (output.questions.length !== expectedQuestionCount) {
    errors.push(`questions: expected ${expectedQuestionCount} questions but got ${output.questions.length}`)
  }
  output.questions.forEach((question, index) => {
    if (hasDuplicateChoices(question.choices)) {
      errors.push(`questions.${index}.choices: choices must be distinct (ignoring case and surrounding spaces)`)
    }
    const evidenceError = checkProseBlockIndex(
      `questions.${index}.evidence.blockIndex`,
      question.evidence.blockIndex,
      passage.blocks,
    )
    if (evidenceError) errors.push(evidenceError)
    if (question.type === "detail") {
      const paraphraseError = checkDetailAnswerParaphrased(`questions.${index}.choices`, question, passage.blocks)
      if (paraphraseError) errors.push(paraphraseError)
    }
    const choiceLengthError = checkCorrectChoiceNotConspicuouslyLong(`questions.${index}.choices`, question)
    if (choiceLengthError) errors.push(choiceLengthError)
    if (question.vocabularyTarget) {
      const targetError = checkProseBlockIndex(
        `questions.${index}.vocabularyTarget.blockIndex`,
        question.vocabularyTarget.blockIndex,
        passage.blocks,
      )
      const vocabularyError = targetError
        ? null
        : checkVocabularyTargetAndEvidence(`questions.${index}`, question, question.vocabularyTarget, passage.blocks)
      if (targetError) errors.push(targetError)
      if (vocabularyError) errors.push(vocabularyError)
    }
  })
  return errors.length === 0 ? { ok: true, output } : { errors, ok: false }
}
