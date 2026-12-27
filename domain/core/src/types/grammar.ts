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
 * 採点の結果。matchedCandidateIndex は、正解のときに答えが合った正解の候補の位置（選択は 0）で、不正解なら null
 */
export type GrammarGradeResult =
  | { isCorrect: true; kind: "graded"; matchedCandidateIndex: number }
  | { isCorrect: false; kind: "graded"; matchedCandidateIndex: null }
  | { kind: "invalid"; reason: "choice_out_of_range" | "empty_text" | "not_permutation" | "type_mismatch" }

export type GrammarCorrectAnswers = {
  correctAnswer: GrammarAnswer
  otherAnswers: GrammarAnswer[]
}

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
  sectionKey: string
  studyDate: string
  createdAt: Date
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

export type GrammarActivity = {
  id: number
  activeSeconds: number
  answer: GrammarActivityAnswerValue | null
  clientActivityId: string
  correctCount: number | null
  exerciseCount: number | null
  exerciseKey: string | null
  isCorrect: boolean | null
  kind: GrammarActivityKind
  sectionKey: string
  studyDate: string
  userId: number
  createdAt: Date
  updatedAt: Date
}

export type GrammarSectionProgress = {
  id: number
  completedActivityId: number | null
  completedAt: Date | null
  completedStudyDate: string | null
  correctCount: number | null
  exerciseCount: number
  sectionKey: string
  userId: number
  createdAt: Date
  updatedAt: Date
}
