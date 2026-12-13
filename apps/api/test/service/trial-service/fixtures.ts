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

/**
 * 試せる問題の根拠のセグメントの範囲（語義設問 203 の対象語句 escape hatch を用語集から外して分割したとき）。
 * escape hatch が 1 つでなく 3 つのセグメント（escape・空白・hatch）になるので、第 1 段落の範囲は結果の画面（用語集を全件使う）より 2 つ後ろで終わる
 */
export const TRIAL_EVIDENCES = [
  { blockIndex: 1, quote: "Effects are an escape hatch from the React paradigm.", segmentEnd: 33, segmentStart: 15 },
  { blockIndex: 2, quote: "it belongs in an event handler, not in an Effect", segmentEnd: 45, segmentStart: 25 },
  { blockIndex: 1, quote: "Effects are an escape hatch", segmentEnd: 24, segmentStart: 15 },
]
