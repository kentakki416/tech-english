/**
 * Postgres の unique 制約違反の SQLSTATE
 */
const UNIQUE_VIOLATION = "23505"

/**
 * Drizzle が投げたエラーが、Postgres の unique 制約違反によるものかを判定する。どの制約に違反したかは見ない
 */
export const isUniqueViolation = (error: unknown): boolean => {
  /**
   * Drizzle は pg のエラーを DrizzleQueryError の cause に入れる
   */
  const cause = typeof error === "object" && error !== null && "cause" in error ? error.cause : undefined
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === UNIQUE_VIOLATION
}

/**
 * Postgres の外部キー制約違反の SQLSTATE
 */
const FOREIGN_KEY_VIOLATION = "23503"

/**
 * Drizzle が投げたエラーが、Postgres の外部キー制約違反によるものかを判定する。どの制約に違反したかは見ない
 */
export const isForeignKeyViolation = (error: unknown): boolean => {
  const cause = typeof error === "object" && error !== null && "cause" in error ? error.cause : undefined
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === FOREIGN_KEY_VIOLATION
}
