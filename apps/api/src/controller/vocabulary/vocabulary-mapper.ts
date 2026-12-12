import type { GetVocabularySummaryResponse } from "@repo/api-schema"

import type { VocabularySummary } from "../../service/vocabulary-service"

/**
 * 単語のカードの段階ごとの数と、今日復習する数・今日出す新しい単語の数・次に出す日（無ければ null）を API のレスポンスの形にする
 */
export const convertVocabularySummaryToResponse = (summary: VocabularySummary): GetVocabularySummaryResponse => ({
  due_count: summary.dueCount,
  learning_count: summary.learningCount,
  mastered_count: summary.masteredCount,
  new_count: summary.newCount,
  next_due_date: summary.nextDueDate,
  today_new_count: summary.todayNewCount,
})
