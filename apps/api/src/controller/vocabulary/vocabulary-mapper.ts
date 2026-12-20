import type { GetVocabularySummaryResponse } from "@repo/api-schema"

import type { VocabularySummary } from "../../service/vocabulary-service"

/**
 * 単語のカードの段階ごとの数と、今日復習する数・今日出す復習と新しい単語の数・次に出す日（無ければ null）、単語帳の上限と使った数と残り、
 * 上限で今日止めているもの・新しい単語が明日また出るかを API のレスポンスの形にする
 */
export const convertVocabularySummaryToResponse = (summary: VocabularySummary): GetVocabularySummaryResponse => ({
  blocking_limits: {
    vocabulary_cards: summary.blockingLimits.vocabularyCards,
    vocabulary_daily_reviews: summary.blockingLimits.vocabularyDailyReviews,
  },
  due_count: summary.dueCount,
  learning_count: summary.learningCount,
  mastered_count: summary.masteredCount,
  new_count: summary.newCount,
  new_words_resume_tomorrow: summary.newWordsResumeTomorrow,
  next_due_date: summary.nextDueDate,
  today_new_count: summary.todayNewCount,
  today_review_count: summary.todayReviewCount,
  usage: {
    vocabulary_cards: {
      limit: summary.usage.vocabularyCards.limit,
      remaining: summary.usage.vocabularyCards.remaining,
      used: summary.usage.vocabularyCards.used,
    },
    vocabulary_daily_reviews: {
      limit: summary.usage.vocabularyDailyReviews.limit,
      remaining: summary.usage.vocabularyDailyReviews.remaining,
      used: summary.usage.vocabularyDailyReviews.used,
    },
  },
})
