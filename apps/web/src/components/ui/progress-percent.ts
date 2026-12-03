/**
 * 0〜1 の外の値は 0 か 100 に収める。数でない値（0 件で割った NaN など）と無限大は 0 にする
 */
export const convertProgressToPercent = (value: number): number =>
  Math.round(Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 1) * 100)
