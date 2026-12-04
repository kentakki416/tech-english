import { z } from "zod"

import {
  GRAMMAR_CHAPTER_KEY_PATTERN,
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_LEVELS,
  GRAMMAR_SECTION_KEY_PATTERN,
  PLANS,
} from "@repo/domain"

import { addContentIssue, findDuplicates, requiredText, testExerciseSchema } from "./exercise"

const chapterKeySchema = z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN)

export const chapterSchema = z
  .object({
    description: requiredText,
    goals_ja: z.array(requiredText).min(3).max(6),
    key: chapterKeySchema,
    required_plan: z.enum(PLANS),
    sections: z.array(z.string().regex(GRAMMAR_SECTION_KEY_PATTERN)).min(3).max(5),
    title: requiredText,
  })
  .strict()

export const testSchema = z
  .object({
    exercises: z.array(testExerciseSchema).min(8).max(10),
    key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_SECTION_KEY_PATTERN),
    minutes: z.number().int().min(5).max(20),
    status: z.enum(GRAMMAR_CONTENT_STATUSES),
    title: requiredText,
  })
  .strict()
  .superRefine((test, ctx) => {
    findDuplicates(test.exercises.map((exercise) => exercise.key))
      .forEach((key) => addContentIssue(ctx, "duplicate_key", `設問のキーが重複: ${key}`, ["exercises"]))
  })

export const bookSchema = z
  .object({
    parts: z
      .array(
        z.object({
          chapters: z.array(chapterKeySchema).min(1),
          key: chapterKeySchema,
          level: z.enum(GRAMMAR_LEVELS),
          title: requiredText,
        }).strict(),
      )
      .min(1),
  })
  .strict()

export type BookInput = z.infer<typeof bookSchema>
export type ChapterInput = z.infer<typeof chapterSchema>
export type TestInput = z.infer<typeof testSchema>
