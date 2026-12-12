import { WORD_LOOKUP_SOURCES } from "./attempt"

/**
 * - remembered: 覚えた
 * - forgot: まだ
 */
export const VOCABULARY_GRADES = ["remembered", "forgot"] as const

/**
 * 答えた後の段階ごとの、次に出すまでの日数（添字が段階）。
 * 0 = まだ → 翌日、1 → 3 日後、2 → 7 日後、3 → 30 日後。段階 4（覚えた単語）はもう出さないので無い
 */
export const VOCABULARY_REVIEW_INTERVAL_DAYS = [1, 3, 7, 30] as const

/**
 * 覚えた単語の段階。この段階のカードは出題しない
 */
export const VOCABULARY_MASTERED_STAGE = 4

/**
 * 単語の一覧の区分
 * - new: まだ出ていない（カードが無い）
 * - learning: 復習中（段階が VOCABULARY_MASTERED_STAGE より前）
 * - mastered: 覚えた（段階が VOCABULARY_MASTERED_STAGE）
 */
export const VOCABULARY_WORD_STATUSES = ["new", "learning", "mastered"] as const

/**
 * 1 回の最大枚数
 */
export const VOCABULARY_SESSION_SIZE = 10

/**
 * 1 枚の見ていた秒数の上限。これを超えた申告は切り詰める
 */
export const VOCABULARY_MAX_CARD_SECONDS = 60

/**
 * カードの意味の出どころ。単語を引いた先（用語集・英和辞書）に、最初の束（starter。問題を解く前から出す単語）を足したもの
 */
export const VOCABULARY_MEANING_SOURCES = [...WORD_LOOKUP_SOURCES, "starter"] as const

/**
 * 最初の束の語の品詞
 */
export const VOCABULARY_PARTS_OF_SPEECH = ["名詞", "動詞", "形容詞", "副詞", "前置詞", "接続詞", "句動詞", "熟語"] as const
