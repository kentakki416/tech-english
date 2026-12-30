/**
 * 提出の直後に開いた結果の画面だけに付ける URL の印
 */
const JUST_SUBMITTED_FROM = "submit"

/**
 * 挑戦の結果の画面の URL を、提出の直後に開いた印（`from=submit`）を付けて作る
 */
export const buildJustSubmittedResultHref = (attemptId: number): string => `/attempts/${attemptId}/result?from=${JUST_SUBMITTED_FROM}`

/**
 * 結果の画面の `from` クエリが、提出の直後に開いた印（`submit`）かを返す
 */
export const isJustSubmittedResult = (from: string | string[] | undefined): boolean => from === JUST_SUBMITTED_FROM
