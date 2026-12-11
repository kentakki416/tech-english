/**
 * 進み（0〜1）を、整数に丸めた百分率（0〜100）にする。0〜1 の外の値は 0 か 100 に収め、数でない値（0 件で割った NaN など）と無限大は 0 にする
 */
export const convertProgressToPercent = (value: number): number =>
  Math.round(Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 1) * 100)
