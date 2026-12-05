import type {
  GetGrammarCatalogResponse,
  GetGrammarSectionResponse,
  GetGrammarTestResponse,
  GrammarBlock,
  GrammarFigure,
  GrammarPublicExercise,
} from "@repo/api-schema"
import type {
  GrammarCatalog,
  GrammarCatalogBlock,
  GrammarCatalogExercise,
  GrammarCatalogFigure,
  GrammarCatalogSection,
  GrammarCatalogTest,
} from "@repo/grammar-content"

import { countGrammarChapterExercises, findTopGrammarExampleSources, sumGrammarChapterMinutes } from "../../lib/grammar-catalog"

/**
 * 正解（answer・answers・accepted）・解説・よくある間違いを写さない。ヒントは答えを明かさないので写す
 */
const convertExerciseToPublicResponse = (exercise: GrammarCatalogExercise): GrammarPublicExercise => {
  const base = {
    context_ja: exercise.contextJa,
    hint_ja: exercise.hintJa,
    key: exercise.key,
    prompt_ja: exercise.promptJa,
    source: exercise.source,
  }
  switch (exercise.type) {
  case "choice":
    return { ...base, choices: [...exercise.choices], sentence: exercise.sentence, type: "choice" }
  case "fill_blank":
    return { ...base, sentence: exercise.sentence, type: "fill_blank" }
  case "reorder":
    return { ...base, tokens: [...exercise.tokens], type: "reorder" }
  }
}

const convertFigureToResponse = (figure: GrammarCatalogFigure): GrammarFigure => {
  if (figure.kind === "sentence_diagram") {
    return {
      id: figure.id,
      caption_ja: figure.captionJa,
      kind: "sentence_diagram",
      segments: figure.segments.map((segment) => ({ label_ja: segment.labelJa, role: segment.role, text: segment.text })),
      sentence: figure.sentence,
    }
  }
  return {
    id: figure.id,
    alt: figure.alt,
    caption_ja: figure.captionJa,
    height: figure.height,
    kind: "illustration",
    src: figure.src,
    width: figure.width,
  }
}

const convertGrammarBlockToResponse = (block: GrammarCatalogBlock): GrammarBlock => {
  switch (block.type) {
  case "code":
    return { lang: block.lang, text: block.text, type: "code" }
  case "example":
    return {
      example: {
        id: block.example.id,
        code: block.example.code,
        context_ja: block.example.contextJa,
        en_segments: block.example.enSegments.map((segment) => ({ highlight: segment.highlight, text: segment.text })),
        ja: block.example.ja,
        source: block.example.source,
      },
      type: "example",
    }
  case "figure":
    return { figure: convertFigureToResponse(block.figure), type: "figure" }
  case "heading":
    return { anchor: block.anchor, level: block.level, text: block.text, type: "heading" }
  case "list":
    return { items: block.items, ordered: block.ordered, type: "list" }
  case "note":
    return {
      blocks: block.blocks.map((child) =>
        child.type === "list"
          ? { items: child.items, ordered: child.ordered, type: "list" }
          : { runs: child.runs, type: "paragraph" }),
      tone: block.tone,
      type: "note",
    }
  case "paragraph":
    return { runs: block.runs, type: "paragraph" }
  case "table":
    return { header: block.header, rows: block.rows, type: "table" }
  }
}

export const convertGrammarCatalogToResponse = (catalog: GrammarCatalog): GetGrammarCatalogResponse => ({
  parts: catalog.parts.map((part) => ({
    chapters: part.chapters.map((chapter) => ({
      description: chapter.description,
      exercise_count: countGrammarChapterExercises(chapter),
      goals_ja: [...chapter.goalsJa],
      key: chapter.key,
      minutes: sumGrammarChapterMinutes(chapter),
      number: chapter.number,
      required_plan: chapter.requiredPlan,
      sections: chapter.sections.map((section) => ({
        exercise_count: section.exercises.length,
        key: section.key,
        kind: section.kind,
        minutes: section.minutes,
        name: section.name,
        number: section.number,
        summary: section.summary,
        title: section.title,
      })),
      test: {
        exercise_count: chapter.test.exercises.length,
        key: chapter.test.key,
        minutes: chapter.test.minutes,
        title: chapter.test.title,
      },
      title: chapter.title,
      top_sources: findTopGrammarExampleSources(chapter),
    })),
    key: part.key,
    level: part.level,
    title: part.title,
  })),
})

export const convertGrammarSectionToResponse = (section: GrammarCatalogSection): GetGrammarSectionResponse => ({
  blocks: section.blocks.map(convertGrammarBlockToResponse),
  chapter_key: section.chapterKey,
  exercises: section.exercises.map(convertExerciseToPublicResponse),
  key: section.key,
  kind: section.kind,
  minutes: section.minutes,
  name: section.name,
  number: section.number,
  summary: section.summary,
  title: section.title,
})

export const convertGrammarTestToResponse = (test: GrammarCatalogTest): GetGrammarTestResponse => ({
  chapter_key: test.chapterKey,
  exercises: test.exercises.map(convertExerciseToPublicResponse),
  key: test.key,
  minutes: test.minutes,
  title: test.title,
})
