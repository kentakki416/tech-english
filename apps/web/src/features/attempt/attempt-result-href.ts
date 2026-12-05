/**
 * 結果の画面を提出の直後にだけ動かすための URL の印（?from=submit）。学習履歴から開いたとき・再読み込みでは付かない
 */
const JUST_SUBMITTED_FROM = "submit"

export const buildJustSubmittedResultHref = (attemptId: number): string => `/attempts/${attemptId}/result?from=${JUST_SUBMITTED_FROM}`

export const isJustSubmittedResult = (from: string | string[] | undefined): boolean => from === JUST_SUBMITTED_FROM
