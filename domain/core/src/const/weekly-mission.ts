/**
 * 週のミッションの課題の種類。並びが課題を並べる順を決める
 */
export const WEEKLY_MISSION_KINDS = ["reading", "vocabulary", "grammar"] as const

/**
 * 予定の 1 週間の分数をこの分数ごとに 1 段上げる（50 分までが段 1）
 */
export const WEEKLY_MISSION_MINUTES_PER_LEVEL = 50

export const WEEKLY_MISSION_MAX_LEVEL = 4

/**
 * 1 段あたりの単語カードの枚数（読解と文法は 1 段あたり 1 つ）
 */
export const WEEKLY_MISSION_VOCABULARY_CARDS_PER_LEVEL = 10
