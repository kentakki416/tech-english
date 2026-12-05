/**
 * 提出の直後に開いた結果の画面だけに付ける URL の印
 */
const JUST_SUBMITTED_FROM = "submit"

export const buildJustSubmittedResultHref = (attemptId: number): string => `/attempts/${attemptId}/result?from=${JUST_SUBMITTED_FROM}`

export const isJustSubmittedResult = (from: string | string[] | undefined): boolean => from === JUST_SUBMITTED_FROM
