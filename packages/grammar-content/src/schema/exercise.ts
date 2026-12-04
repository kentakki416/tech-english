import { z } from "zod"

import { GRAMMAR_EXAMPLE_SOURCES, type GrammarExerciseType } from "@repo/domain"

import type { ContentIssueCode } from "../builder/content-issue"

export const LOCAL_ID_PATTERN = /^[a-z0-9-]+$/

export const BLANK = "____"

export const requiredText = z.string().trim().min(1)

/**
 * 選択肢と正解の候補の重複を見るためのならし。採点で同じ答えとみなす候補を重複として止めるため、採点のならしができたらそれに置き換える
 */
export const normalizeForComparison = (value: string): string =>
  value.replace(/[’‘]/g, "'").replace(/　/g, " ").trim().toLowerCase().replace(/\s+/g, " ")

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

const countBlanks = (sentence: string): number => sentence.split(BLANK).length - 1

const isPermutation = (tokens: readonly string[], answer: readonly string[]): boolean =>
  tokens.length === answer.length && [...tokens].sort().join("\n") === [...answer].sort().join("\n")

const hasDuplicates = (values: readonly string[]): boolean => new Set(values).size !== values.length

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
  tokens: z.array(z.string().min(1)).min(3),
  type: z.literal("reorder" satisfies GrammarExerciseType),
}).strict()

const fillBlankExerciseSchema = z.object({
  ...exerciseBaseShape,
  accepted: z.array(requiredText).min(1),
  sentence: requiredText,
  type: z.literal("fill_blank" satisfies GrammarExerciseType),
}).strict()

const exerciseUnionSchema = z.discriminatedUnion("type", [choiceExerciseSchema, reorderExerciseSchema, fillBlankExerciseSchema])

export type ExerciseInput = z.infer<typeof exerciseUnionSchema>

const refineExercise = (exercise: ExerciseInput, ctx: z.RefinementCtx): void => {
  switch (exercise.type) {
  case "choice":
    if (hasDuplicates(exercise.choices.map(normalizeForComparison))) {
      addContentIssue(ctx, "choices_duplicated", "choices に重複がある", ["choices"])
    }
    return
  case "reorder":
    exercise.answers.forEach((answer, index) => {
      if (!isPermutation(exercise.tokens, answer)) {
        addContentIssue(ctx, "reorder_answer_not_permutation", `answers[${index}] が tokens の並べ替えになっていない`, ["answers", index])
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
    if (hasDuplicates(exercise.accepted.map(normalizeForComparison))) {
      addContentIssue(ctx, "accepted_duplicated", "accepted がならすと重複する", ["accepted"])
    }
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
