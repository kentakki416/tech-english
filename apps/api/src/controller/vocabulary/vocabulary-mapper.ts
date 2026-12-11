import type { GetVocabularySummaryResponse } from "@repo/api-schema"

import type { VocabularyCounts } from "../../repository"

/**
 * 単語のカードの段階ごとの数と、今日復習する数・次に出す日（無ければ null）を API のレスポンスの形にする
 */
export const convertVocabularySummaryToResponse = (counts: VocabularyCounts): GetVocabularySummaryResponse => ({
  due_count: counts.dueCount,
  learning_count: counts.learningCount,
  mastered_count: counts.masteredCount,
  new_count: counts.newCount,
  next_due_date: counts.nextDueDate,
})
