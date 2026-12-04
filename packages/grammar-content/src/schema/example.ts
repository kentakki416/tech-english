import { z } from "zod"

import { GRAMMAR_EXAMPLE_SOURCES } from "@repo/domain"

import { addContentIssue, LOCAL_ID_PATTERN, requiredText } from "./exercise"

const findHighlightProblem = (en: string): string | null => {
  const openCount = en.split("[[").length - 1
  const closeCount = en.split("]]").length - 1
  if (openCount === 0) return "英文に [[...]] が無い"
  if (openCount !== closeCount) return "[[ と ]] の数が合わない"
  if (/\[\[[^\]]*\[\[/.test(en)) return "[[ が入れ子になっている"
  if (/\[\[\s*\]\]/.test(en)) return "[[ ]] の中が空"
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
