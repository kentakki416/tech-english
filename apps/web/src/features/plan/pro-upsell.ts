import { PLAN_LIMIT_ERROR_CODES } from "@repo/api-schema"

import type { LumiReactionContent } from "@/features/learning-reward/completion-reaction"

import type { PlanPageEntryPoint } from "./plan-page"

/**
 * Pro の案内。surface は出した場所（upsell_impression・upsell_click の surface。プランの画面の ?from= にも使う）、
 * feature は鍵のかかった機能、text は Pro でできることの文（事実だけ）
 */
export type ProUpsell = {
  feature: string
  surface: Extract<PlanPageEntryPoint, "analytics_teaser" | "daily_limit_wall" | "locked_chapter" | "playback_rate" | "vocabulary_limit">
  text: string
}

export const DAILY_LIMIT_UPSELL: ProUpsell = {
  feature: PLAN_LIMIT_ERROR_CODES.dailyNewPassages,
  surface: "daily_limit_wall",
  text: "Pro なら 1 日に何問でも解けます",
}

export const LOCKED_CHAPTER_UPSELL: ProUpsell = {
  feature: PLAN_LIMIT_ERROR_CODES.grammarChapter,
  surface: "locked_chapter",
  text: "Pro なら、この章の確認問題と章末テストを解けます",
}

/**
 * 単語帳のトップの上限の案内は、どの上限もその場所（vocabulary_limit）に出し、feature を止めている上限のコードで分ける
 */
export const VOCABULARY_CARD_LIMIT_UPSELL: ProUpsell = {
  feature: PLAN_LIMIT_ERROR_CODES.vocabularyCards,
  surface: "vocabulary_limit",
  text: "Pro なら単語帳のカードを何枚でも増やせます",
}

export const VOCABULARY_DAILY_REVIEW_LIMIT_UPSELL: ProUpsell = {
  feature: PLAN_LIMIT_ERROR_CODES.vocabularyDailyReviews,
  surface: "vocabulary_limit",
  text: "Pro なら 1 日に何枚でも復習できます",
}

/**
 * 読み上げの鍵は、どれも読み上げの操作の場所（playback_rate）に出し、feature を api のできることの項目の名前で分ける
 */
export const PLAYBACK_RATE_UPSELL: ProUpsell = {
  feature: "can_change_playback_rate",
  surface: "playback_rate",
  text: "Pro なら、読み上げの速さを変えられます",
}

export const PARAGRAPH_PLAYBACK_UPSELL: ProUpsell = {
  feature: "can_play_by_paragraph",
  surface: "playback_rate",
  text: "Pro なら、段落ごとに読み上げられます",
}

/**
 * 進捗の詳しい分析のぼかした見本に重ねる案内。feature は api のできることの項目の名前
 */
export const DETAILED_ANALYTICS_UPSELL: ProUpsell = {
  feature: "can_see_detailed_analytics",
  surface: "analytics_teaser",
  text: "Pro なら、技術タグ別の正答率・読む速さの推移・間違えたままの設問を見られます",
}

export const PRO_UPSELL_CTA = "plan_page"

/**
 * 鍵のかかった章の案内の、ルミの動き（励ます）・見出し・ひとこと・画像の代わりの文を作る
 */
export const buildLockedChapterReaction = (): LumiReactionContent => ({
  alt: "うなずいて手を握り、励ますルミ",
  heading: "この章の問題は Pro で解けます",
  /**
   * 行き止まりにしないよう、Free でも読める解説と、この章を飛ばして進むボードを伝える
   */
  message: "解説は Free でも読めます。ホームのボードは、この章を飛ばして次の章へ進みます",
  motion: "encourage",
})
