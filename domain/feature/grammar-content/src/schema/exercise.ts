import { z } from "zod"

import {
  GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN,
  GRAMMAR_ANSWER_TEXT_MAX_LENGTH,
  GRAMMAR_ANSWER_TOKEN_MAX_COUNT,
  GRAMMAR_ANSWER_TOKEN_MAX_LENGTH,
  GRAMMAR_EXAMPLE_SOURCES,
  type GrammarExerciseType,
  normalizeGrammarAnswerText,
} from "@repo/domain"

import type { ContentIssueCode } from "../builder/content-issue"

export const LOCAL_ID_PATTERN = /^[a-z0-9-]+$/

export const BLANK = "____"

export const requiredText = z.string().trim().min(1)

/**
 * Zod の検査に、教材の検査のエラーのコード（params.code）を付けた custom の issue を足す
 */
export const addContentIssue = (ctx: z.RefinementCtx, code: ContentIssueCode, message: string, path: (number | string)[]): void => {
  ctx.addIssue({ code: z.ZodIssueCode.custom, message, params: { code }, path })
}

const exerciseBaseShape = {
  context_ja: requiredText.optional(),
  explanation_ja: requiredText,
  hint_ja: requiredText.optional(),
  key: z.string().regex(LOCAL_ID_PATTERN),
  mistake_ja: requiredText,
  prompt_ja: requiredText,
  source: z.enum(GRAMMAR_EXAMPLE_SOURCES),
}

/**
 * 文の中の空所（`____`）の数を数える
 */
const countBlanks = (sentence: string): number => sentence.split(BLANK).length - 1

/**
 * 4 択の選択肢を `/` で区切り、前後の空白を除いた語の並びを返す
 */
const splitChoiceAtSlashes = (choice: string): string[] => choice.split("/").map((word) => word.trim())

/**
 * answer が tokens の並べ替え（同じ語を同じ数ずつ含む）かを判定する
 */
const isPermutation = (tokens: readonly string[], answer: readonly string[]): boolean =>
  tokens.length === answer.length && [...tokens].sort().join("\n") === [...answer].sort().join("\n")

/**
 * 値の並びに同じ値が 2 つ以上あるかを判定する
 */
const hasDuplicates = (values: readonly string[]): boolean => new Set(values).size !== values.length

/**
 * 値の並びのうち、前に同じ値があるもの（2 つめ以降）を並べる
 */
export const findDuplicates = (values: readonly string[]): string[] =>
  values.filter((value, index) => values.indexOf(value) !== index)

const choiceExerciseSchema = z.object({
  ...exerciseBaseShape,
  answer: z.number().int().min(0).max(3),
  choices: z.array(requiredText).length(4),
  sentence: requiredText,
  type: z.literal("choice" satisfies GrammarExerciseType),
}).strict()

const reorderExerciseSchema = z.object({
  ...exerciseBaseShape,
  answers: z.array(z.array(z.string().min(1))).min(1),
  tokens: z.array(z.string().min(1).max(GRAMMAR_ANSWER_TOKEN_MAX_LENGTH)).min(3).max(GRAMMAR_ANSWER_TOKEN_MAX_COUNT),
  type: z.literal("reorder" satisfies GrammarExerciseType),
}).strict()

const fillBlankExerciseSchema = z.object({
  ...exerciseBaseShape,
  accepted: z.array(requiredText.max(GRAMMAR_ANSWER_TEXT_MAX_LENGTH)).min(1),
  sentence: requiredText,
  type: z.literal("fill_blank" satisfies GrammarExerciseType),
}).strict()

const exerciseUnionSchema = z.discriminatedUnion("type", [choiceExerciseSchema, reorderExerciseSchema, fillBlankExerciseSchema])

export type ExerciseInput = z.infer<typeof exerciseUnionSchema>

/**
 * 設問の形式ごとに、フィールドをまたぐ書き方を検査して issue を足す。選択は選択肢の重複と、空所が 2 つ以上なら選択肢を `/` で区切った語の数が空所の数か、並べ替えは答えが tokens の並べ替えか・答えの重複・
 * tokens が最初から正解か、穴埋めは空所が 1 つか・正解の候補の重複・かなや漢字を含む候補を見る
 */
const refineExercise = (exercise: ExerciseInput, ctx: z.RefinementCtx): void => {
  switch (exercise.type) {
  case "choice": {
    // 4 択は番号で採点するので、同じ語の選択肢が 2 つあると学習者は見分けられず、正解と同じ語を選んでも不正解になることがある。
    // 大文字小文字・空白などだけが違う選択肢も同じ語に見えるので、穴埋めの採点と同じならしで比べる
    if (hasDuplicates(exercise.choices.map(normalizeGrammarAnswerText))) {
      addContentIssue(ctx, "choices_duplicated", "choices に重複がある", ["choices"])
    }
    const blankCount = countBlanks(exercise.sentence)
    // web は空所が 2 つ以上の 4 択で、選択肢を / で区切った語を空所の順に入れ、数が合わない選択肢はどの空所にも入れないので、書き誤りに気づけない
    if (blankCount < 2) return
    exercise.choices.forEach((choice, index) => {
      const blankWords = splitChoiceAtSlashes(choice)
      if (blankWords.length !== blankCount || blankWords.some((word) => word === "")) {
        addContentIssue(ctx, "choice_blank_words_mismatch", `choices の ${index + 1} つめを / で区切った語が、空所の数（${blankCount}）と合わないか空になっている`, ["choices", index])
      }
    })
    return
  }
  case "reorder":
    exercise.answers.forEach((answer, index) => {
      if (!isPermutation(exercise.tokens, answer)) {
        addContentIssue(ctx, "reorder_answer_not_permutation", `answers の ${index + 1} つめが tokens の並べ替えになっていない`, ["answers", index])
      }
    })
    if (hasDuplicates(exercise.answers.map((answer) => answer.join(" ")))) {
      addContentIssue(ctx, "reorder_answers_duplicated", "answers に重複がある", ["answers"])
    }
    if (exercise.answers.some((answer) => answer.join(" ") === exercise.tokens.join(" "))) {
      addContentIssue(ctx, "reorder_tokens_solved", "tokens の並びが最初から正解になっている", ["tokens"])
    }
    return
  case "fill_blank":
    if (countBlanks(exercise.sentence) !== 1) {
      addContentIssue(ctx, "fill_blank_blank_count", "sentence の空所 ____ は 1 つ", ["sentence"])
    }
    // 採点と同じならしで比べ、採点で同じ答えになる候補を重複として止める
    if (hasDuplicates(exercise.accepted.map(normalizeGrammarAnswerText))) {
      addContentIssue(ctx, "accepted_duplicated", "accepted がならすと重複する", ["accepted"])
    }
    exercise.accepted.forEach((accepted, index) => {
      // web は入力の切り替え忘れを止めるため、かな・漢字・和文の記号を含む答えを送らないので、正解に書くと誰も正解できない
      if (GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN.test(normalizeGrammarAnswerText(accepted))) {
        addContentIssue(ctx, "accepted_japanese", `accepted の ${index + 1} つめにかな・漢字・和文の記号がある（英字で書く）`, ["accepted", index])
      }
    })
  }
}

export const exerciseSchema = exerciseUnionSchema.superRefine(refineExercise)

/**
 * 章末テストは力を測るので、ヒント（hint_ja）を書けない。書くと知らない項目と同じエラーになる
 */
export const testExerciseSchema = z
  .discriminatedUnion("type", [
    choiceExerciseSchema.omit({ hint_ja: true }),
    reorderExerciseSchema.omit({ hint_ja: true }),
    fillBlankExerciseSchema.omit({ hint_ja: true }),
  ])
  .superRefine(refineExercise)
