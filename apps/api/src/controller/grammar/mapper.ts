import type {
  GetGrammarCatalogResponse,
  GetGrammarSectionResponse,
  GetGrammarTestResponse,
  GrammarBlock,
  GrammarFigure,
  GrammarPublicExercise,
} from "@repo/api-schema"
import {
  countGrammarSectionExercises,
  findTopGrammarExampleSources,
  type GrammarCatalog,
  type GrammarCatalogBlock,
  type GrammarCatalogExercise,
  type GrammarCatalogFigure,
  type GrammarCatalogSection,
  type GrammarCatalogTest,
  sumGrammarSectionMinutes,
} from "@repo/domain"

/**
 * 確認問題を、答える前に出してよい項目（問い・場面の説明・ヒント・選択肢や並べ替える語）だけの API のレスポンスの形にする。正しい答え・解説は載せない
 */
const convertExerciseToPublicResponse = (exercise: GrammarCatalogExercise): GrammarPublicExercise => {
  const base = {
    context_ja: exercise.contextJa,
    /**
     * ヒントは答えを明かさないので写す
     */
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

/**
 * 本文の図（文の構造の図かイラスト）を API のレスポンスの形にする
 */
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

/**
 * 文法の節の本文の 1 ブロック（見出し・段落・リスト・表・コード・例文・図・注意）を、種類ごとの API のレスポンスの形にする
 */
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

/**
 * 文法の教材の目次を API のレスポンスの形にする。章ごとに設問の数・かかる分数・例文のおもな出典を、節と章末テストごとに設問の数を数えて載せる
 */
export const convertGrammarCatalogToResponse = (catalog: GrammarCatalog): GetGrammarCatalogResponse => ({
  parts: catalog.parts.map((part) => ({
    chapters: part.chapters.map((chapter) => ({
      description: chapter.description,
      exercise_count: countGrammarSectionExercises(chapter),
      goals_ja: [...chapter.goalsJa],
      key: chapter.key,
      minutes: sumGrammarSectionMinutes(chapter),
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

/**
 * 文法の節（本文のブロックと、正解を除いた確認問題）を API のレスポンスの形にする
 */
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

/**
 * 章末テスト（正解を除いた確認問題）を API のレスポンスの形にする
 */
export const convertGrammarTestToResponse = (test: GrammarCatalogTest): GetGrammarTestResponse => ({
  chapter_key: test.chapterKey,
  exercises: test.exercises.map(convertExerciseToPublicResponse),
  key: test.key,
  minutes: test.minutes,
  title: test.title,
})
