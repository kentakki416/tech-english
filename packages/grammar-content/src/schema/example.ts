import { z } from "zod"

import { GRAMMAR_EXAMPLE_SOURCES } from "@repo/domain"

import { splitHighlightedText } from "../markdown/split-highlighted-text"

import { addContentIssue, LOCAL_ID_PATTERN, requiredText } from "./exercise"

const BRACKET_PAIR_PATTERN = /\[\[|\]\]/

const findHighlightProblem = (en: string): string | null => {
  const segments = splitHighlightedText(en)
  if (segments.some((segment) => !segment.highlight && BRACKET_PAIR_PATTERN.test(segment.text))) {
    return "[[ と ]] の対応が取れていない（[[...]] の中に [ と ] は書けない）"
  }
  if (!segments.some((segment) => segment.highlight)) return "英文に [[...]] が無い"
  if (segments.some((segment) => segment.highlight && segment.text.trim() === "")) return "[[ ]] の中が空"
  return null
}

export const exampleSchema = z
  .object({
    id: z.string().regex(LOCAL_ID_PATTERN),
    code: requiredText.optional(),
    context_ja: requiredText.optional(),
    en: requiredText,
    ja: requiredText,
    source: z.enum(GRAMMAR_EXAMPLE_SOURCES),
  })
  .strict()
  .superRefine((example, ctx) => {
    const problem = findHighlightProblem(example.en)
    if (problem) addContentIssue(ctx, "highlight_invalid", problem, ["en"])
  })

export type ExampleInput = z.infer<typeof exampleSchema>
