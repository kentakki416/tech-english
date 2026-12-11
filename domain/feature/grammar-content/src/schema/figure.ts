import { z } from "zod"

import { GRAMMAR_FIGURE_ROLES, type GrammarFigureKind } from "@repo/domain"

import { addContentIssue, LOCAL_ID_PATTERN, requiredText } from "./exercise"

const ILLUSTRATION_SRC_PATTERN = /^\/grammar\/illustrations\/[a-z0-9-]+\.(png|svg|webp)$/

/**
 * 文の末尾のピリオドを 1 つ除く
 */
const trimFinalPeriod = (sentence: string): string => sentence.replace(/\.$/, "")

export const figureSchema = z
  .discriminatedUnion("kind", [
    z.object({
      id: z.string().regex(LOCAL_ID_PATTERN),
      caption_ja: requiredText,
      kind: z.literal("sentence_diagram" satisfies GrammarFigureKind),
      segments: z
        .array(z.object({ label_ja: requiredText, role: z.enum(GRAMMAR_FIGURE_ROLES), text: requiredText }).strict())
        .min(2),
      sentence: requiredText,
    }).strict(),
    z.object({
      id: z.string().regex(LOCAL_ID_PATTERN),
      alt: requiredText,
      caption_ja: requiredText.optional(),
      height: z.number().int().positive(),
      kind: z.literal("illustration" satisfies GrammarFigureKind),
      src: z.string().regex(ILLUSTRATION_SRC_PATTERN),
      width: z.number().int().positive(),
    }).strict(),
  ])
  .superRefine((figure, ctx) => {
    if (figure.kind !== "sentence_diagram") return
    const joined = figure.segments.map((segment) => segment.text).join(" ")
    if (trimFinalPeriod(joined) !== trimFinalPeriod(figure.sentence)) {
      addContentIssue(ctx, "figure_segments_mismatch", `segments をつないだ文が sentence と合わない: '${joined}'`, ["segments"])
    }
  })

export type FigureInput = z.infer<typeof figureSchema>
