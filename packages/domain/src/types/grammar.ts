import type {
  GRAMMAR_ACTIVITY_KINDS,
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_EXAMPLE_SOURCES,
  GRAMMAR_EXERCISE_TYPES,
  GRAMMAR_FIGURE_KINDS,
  GRAMMAR_FIGURE_ROLES,
  GRAMMAR_LEVELS,
  GRAMMAR_NOTE_TONES,
  GRAMMAR_SECTION_KINDS,
} from "../const/grammar"

export type GrammarActivityKind = (typeof GRAMMAR_ACTIVITY_KINDS)[number]

export type GrammarContentStatus = (typeof GRAMMAR_CONTENT_STATUSES)[number]

export type GrammarExampleSource = (typeof GRAMMAR_EXAMPLE_SOURCES)[number]

export type GrammarExerciseType = (typeof GRAMMAR_EXERCISE_TYPES)[number]

export type GrammarFigureKind = (typeof GRAMMAR_FIGURE_KINDS)[number]

export type GrammarFigureRole = (typeof GRAMMAR_FIGURE_ROLES)[number]

export type GrammarLevel = (typeof GRAMMAR_LEVELS)[number]

export type GrammarNoteTone = (typeof GRAMMAR_NOTE_TONES)[number]

export type GrammarSectionKind = (typeof GRAMMAR_SECTION_KINDS)[number]

export type GrammarAnswer =
  | { choiceIndex: number; type: "choice" }
  | { text: string; type: "fill_blank" }
  | { tokens: string[]; type: "reorder" }

/**
 * @repo/grammar-content の設問（answer・answers・accepted を持つ）に構造で合う。domain は package に依存しないので、採点に要る項目だけを持つ
 */
export type GradableGrammarExercise =
  | { answer: number; choices: readonly string[]; type: "choice" }
  | { accepted: readonly string[]; type: "fill_blank" }
  | { answers: readonly (readonly string[])[]; tokens: readonly string[]; type: "reorder" }

export type GrammarGradeResult =
  | { isCorrect: boolean; kind: "graded" }
  | { kind: "invalid"; reason: "choice_out_of_range" | "empty_text" | "not_permutation" | "type_mismatch" }

export type GrammarAnswerRecord = {
  exerciseKey: string
  isCorrect: boolean
}

export type GrammarSectionCompletion = {
  canComplete: boolean
  firstCorrectCount: number
  retryExerciseKeys: string[]
  unansweredExerciseKeys: string[]
}

export type GrammarTestAnswerItem = {
  answer: GrammarAnswer
  exerciseKey: string
  isCorrect: boolean
}

export type GrammarTestSubmissionRecord = {
  id: number
  correctCount: number
  createdAt: Date
  sectionKey: string
  studyDate: string
}

/**
 * previousBestCorrectCount は同じ章のそれより前の採点の最高点（初めての採点は null）
 */
export type GrammarTestSubmissionSummary = {
  id: number
  correctCount: number
  gainedCorrectCount: number
  isFirstSubmission: boolean
  previousBestCorrectCount: number | null
  sectionKey: string
  studyDate: string
}

export type GrammarActivityAnswerValue = GrammarAnswer | { items: GrammarTestAnswerItem[] }
