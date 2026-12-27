/**
 * 進み（0〜1）を整数の百分率（0〜100）にする。100 になるのは 1 に届いたときだけで、届くまでは丸めても 99 で止める。
 * 0〜1 の外の値は 0 か 100 に収め、数でない値（0 件で割った NaN など）と無限大は 0 にする
 */
export const convertProgressToPercent = (value: number): number => {
  const ratio = Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 1)
  return ratio === 1 ? 100 : Math.min(Math.round(ratio * 100), 99)
}
