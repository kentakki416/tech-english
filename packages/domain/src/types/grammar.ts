import type {
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_EXAMPLE_SOURCES,
  GRAMMAR_EXERCISE_TYPES,
  GRAMMAR_FIGURE_KINDS,
  GRAMMAR_FIGURE_ROLES,
  GRAMMAR_LEVELS,
  GRAMMAR_NOTE_TONES,
  GRAMMAR_SECTION_KINDS,
} from "../const/grammar"

export type GrammarContentStatus = (typeof GRAMMAR_CONTENT_STATUSES)[number]

export type GrammarExampleSource = (typeof GRAMMAR_EXAMPLE_SOURCES)[number]

export type GrammarExerciseType = (typeof GRAMMAR_EXERCISE_TYPES)[number]

export type GrammarFigureKind = (typeof GRAMMAR_FIGURE_KINDS)[number]

export type GrammarFigureRole = (typeof GRAMMAR_FIGURE_ROLES)[number]

export type GrammarLevel = (typeof GRAMMAR_LEVELS)[number]

export type GrammarNoteTone = (typeof GRAMMAR_NOTE_TONES)[number]

export type GrammarSectionKind = (typeof GRAMMAR_SECTION_KINDS)[number]
