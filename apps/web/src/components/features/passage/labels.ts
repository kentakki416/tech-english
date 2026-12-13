import type { AttemptQuestion, PassageListItemResponse } from "@repo/api-schema"

import type { PassageListSort } from "@/features/passage/passage-query"

/**
 * Client Component からも使うので `server-only` を付けない。
 * 値の集合は `@repo/api-schema` の型で網羅を検査する（Zod のスキーマは bundle に入れないため import しない）
 */

export type PassageDifficulty = PassageListItemResponse["difficulty"]

export type QuestionType = AttemptQuestion["type"]

export const DIFFICULTY_LABELS: Record<PassageDifficulty, string> = {
  1: "Easy",
  2: "Normal",
  3: "Hard",
}

export const DIFFICULTY_ORDER = [1, 2, 3] as const satisfies readonly PassageDifficulty[]

export const PASSAGE_LIST_SORT_LABELS: Record<PassageListSort, string> = {
  easiest: "易しい順",
  newest: "新しい順",
  shortest: "語数の少ない順",
}

export const PASSAGE_LIST_SORT_ORDER = ["newest", "easiest", "shortest"] as const satisfies readonly PassageListSort[]

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  detail: "詳細",
  inference: "推論",
  main_idea: "要旨",
  purpose: "意図",
  vocabulary: "語義",
}
