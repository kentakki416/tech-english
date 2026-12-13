/**
 * 試せる問題の候補（公開中の Easy の問題の id の昇順）
 */
export const CANDIDATE_IDS = [1, 5, 9]

/**
 * 東京の 2026-12-13 09:00（1970-01-01 から 20800 日目なので、候補の 2 番目の 5 が今日の問題、前日は 1、2 日前は 9）
 */
export const TOKYO_DEC_13 = new Date("2026-12-13T00:00:00.000Z")

export const TODAY_PASSAGE_ID = 5

export const YESTERDAY_PASSAGE_ID = 1

export const TWO_DAYS_AGO_PASSAGE_ID = 9

export const TRIAL_FILTER = { difficulties: [1], tags: [], unattemptedByUserId: null }
