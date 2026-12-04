import { z } from "zod"

import {
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_SECTION_KEY_PATTERN,
  GRAMMAR_SECTION_KINDS,
} from "@repo/domain"

import { exampleSchema } from "./example"
import { addContentIssue, exerciseSchema, findDuplicates, requiredText } from "./exercise"
import { figureSchema } from "./figure"

/**
 * 品質ゲートの G6（1 節に 3〜5 問）。解く節は 4 問以上
 */
const SECTION_EXERCISE_RANGE = { max: 5, min: 3 } as const

const PRACTICE_MIN_EXERCISES = 4

export const sectionFrontmatterSchema = z
  .object({
    examples: z.array(exampleSchema).min(4).max(6),
    exercises: z.array(exerciseSchema),
    figures: z.array(figureSchema).default([]),
    key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_SECTION_KEY_PATTERN),
    kind: z.enum(GRAMMAR_SECTION_KINDS),
    minutes: z.number().int().min(3).max(15),
    status: z.enum(GRAMMAR_CONTENT_STATUSES),
    summary: requiredText,
    title: requiredText,
  })
  .strict()
  .superRefine((section, ctx) => {
    const minExercises = section.kind === "practice" ? PRACTICE_MIN_EXERCISES : SECTION_EXERCISE_RANGE.min
    if (section.exercises.length < minExercises || section.exercises.length > SECTION_EXERCISE_RANGE.max) {
      addContentIssue(ctx, "section_exercise_count", `確認問題は ${minExercises}〜${SECTION_EXERCISE_RANGE.max} 問: ${section.exercises.length}`, ["exercises"])
    }
    if (new Set(section.exercises.map((exercise) => exercise.type)).size < 2) {
      addContentIssue(ctx, "section_exercise_types", "確認問題の形式が 1 種類だけ", ["exercises"])
    }
    const duplicated = [
      ...findDuplicates(section.exercises.map((exercise) => exercise.key)),
      ...findDuplicates(section.examples.map((example) => example.id)),
      ...findDuplicates(section.figures.map((figure) => figure.id)),
    ]
    duplicated.forEach((key) => addContentIssue(ctx, "duplicate_key", `キーか id が重複: ${key}`, []))
  })

export type SectionFrontmatterInput = z.infer<typeof sectionFrontmatterSchema>
