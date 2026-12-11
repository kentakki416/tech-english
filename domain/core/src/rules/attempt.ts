import { ATTEMPT_STATUSES, WORD_LOOKUP_SOURCES } from "../const/attempt"
import type { AttemptStatus, WordLookupSource } from "../types/attempt"

/**
 * 文字列が挑戦の状態（ATTEMPT_STATUSES）のどれかかを判定し、AttemptStatus に絞り込む
 */
export const isAttemptStatus = (value: string): value is AttemptStatus =>
  (ATTEMPT_STATUSES as readonly string[]).includes(value)

/**
 * 文字列が単語を引いた先（WORD_LOOKUP_SOURCES の用語集・英和辞書）のどれかかを判定し、WordLookupSource に絞り込む
 */
export const isWordLookupSource = (value: string): value is WordLookupSource =>
  (WORD_LOOKUP_SOURCES as readonly string[]).includes(value)
