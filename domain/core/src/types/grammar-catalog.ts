import type {
  GrammarContentStatus,
  GrammarExampleSource,
  GrammarExerciseType,
  GrammarFigureKind,
  GrammarFigureRole,
  GrammarLevel,
  GrammarNoteTone,
  GrammarSectionKind,
} from "./grammar"
import type { Plan } from "./plan"

export type GrammarCatalogRun = {
  bold: boolean
  code: boolean
  text: string
}

export type GrammarCatalogExample = {
  id: string
  code: string | null
  contextJa: string | null
  en: string
  enSegments: { highlight: boolean, text: string }[]
  ja: string
  source: GrammarExampleSource
}

export type GrammarCatalogSentenceDiagram = {
  id: string
  captionJa: string
  kind: Extract<GrammarFigureKind, "sentence_diagram">
  segments: { labelJa: string, role: GrammarFigureRole, text: string }[]
  sentence: string
}

export type GrammarCatalogIllustration = {
  id: string
  alt: string
  captionJa: string | null
  height: number
  kind: Extract<GrammarFigureKind, "illustration">
  src: string
  width: number
}

export type GrammarCatalogFigure = GrammarCatalogIllustration | GrammarCatalogSentenceDiagram

export type GrammarCatalogInlineBlock =
  | { runs: GrammarCatalogRun[], type: "paragraph" }
  | { items: GrammarCatalogRun[][], ordered: boolean, type: "list" }

export type GrammarCatalogBlock =
  | GrammarCatalogInlineBlock
  | { anchor: string, level: 2 | 3, text: string, type: "heading" }
  | { header: GrammarCatalogRun[][], rows: GrammarCatalogRun[][][], type: "table" }
  | { lang: string | null, text: string, type: "code" }
  | { example: GrammarCatalogExample, type: "example" }
  | { figure: GrammarCatalogFigure, type: "figure" }
  | { blocks: GrammarCatalogInlineBlock[], tone: GrammarNoteTone, type: "note" }

type GrammarCatalogExerciseBase = {
  contextJa: string | null
  explanationJa: string
  hintJa: string | null
  key: string
  mistakeJa: string
  promptJa: string
  source: GrammarExampleSource
}

export type GrammarCatalogChoiceExercise = GrammarCatalogExerciseBase & {
  answer: number
  choices: string[]
  sentence: string
  type: Extract<GrammarExerciseType, "choice">
}

export type GrammarCatalogReorderExercise = GrammarCatalogExerciseBase & {
  answers: string[][]
  tokens: string[]
  type: Extract<GrammarExerciseType, "reorder">
}

export type GrammarCatalogFillBlankExercise = GrammarCatalogExerciseBase & {
  accepted: string[]
  sentence: string
  type: Extract<GrammarExerciseType, "fill_blank">
}

export type GrammarCatalogExercise = GrammarCatalogChoiceExercise | GrammarCatalogFillBlankExercise | GrammarCatalogReorderExercise

export type GrammarCatalogSection = {
  blocks: GrammarCatalogBlock[]
  chapterKey: string
  examples: GrammarCatalogExample[]
  exercises: GrammarCatalogExercise[]
  figures: GrammarCatalogFigure[]
  key: string
  kind: GrammarSectionKind
  minutes: number
  name: string
  number: number
  status: GrammarContentStatus
  summary: string
  title: string
}

export type GrammarCatalogTest = {
  chapterKey: string
  exercises: GrammarCatalogExercise[]
  key: string
  minutes: number
  status: GrammarContentStatus
  title: string
}

export type GrammarCatalogChapter = {
  description: string
  goalsJa: string[]
  key: string
  number: number
  requiredPlan: Plan
  sections: GrammarCatalogSection[]
  /**
   * 章の中でそろえた節と章末テストの status
   */
  status: GrammarContentStatus
  test: GrammarCatalogTest
  title: string
}

export type GrammarCatalogPart = {
  chapters: GrammarCatalogChapter[]
  key: string
  level: GrammarLevel
  title: string
}

/**
 * 正解（answer・answers・accepted）と解説を含む。api の中だけで使い、正解を除いてから返す
 */
export type GrammarCatalog = {
  parts: GrammarCatalogPart[]
}

/**
 * 設問のうち、採点に要る項目
 */
export type GradableGrammarExercise =
  | Pick<GrammarCatalogChoiceExercise, "answer" | "choices" | "type">
  | Pick<GrammarCatalogFillBlankExercise, "accepted" | "type">
  | Pick<GrammarCatalogReorderExercise, "answers" | "tokens" | "type">
