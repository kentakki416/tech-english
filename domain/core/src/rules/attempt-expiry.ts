import { ATTEMPT_EXPIRY_SECONDS } from "../const/attempt"

/**
 * 挑戦の期限の時刻を求める。開始時刻に ATTEMPT_EXPIRY_SECONDS を足した時刻を返す
 */
export const calculateExpiresAt = (startedAt: Date): Date => new Date(startedAt.getTime() + ATTEMPT_EXPIRY_SECONDS * 1000)

/**
 * 期限内の挑戦を絞り込む境目の時刻を求める。now から ATTEMPT_EXPIRY_SECONDS 前の時刻を返し、これより後に開始した in_progress の挑戦だけが期限内
 */
export const calculateAliveSince = (now: Date): Date => new Date(now.getTime() - ATTEMPT_EXPIRY_SECONDS * 1000)

/**
 * 挑戦が期限切れかを判定する。開始から ATTEMPT_EXPIRY_SECONDS 以上たっていれば true
 */
export const isAttemptExpired = (startedAt: Date, now: Date): boolean =>
  now.getTime() >= calculateExpiresAt(startedAt).getTime()
