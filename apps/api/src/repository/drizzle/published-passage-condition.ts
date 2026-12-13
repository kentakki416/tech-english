import { and, eq, isNotNull, passages } from "@repo/db"

export const PUBLISHED_REQUIRED_COLUMNS = [passages.publishedAt, passages.difficulty, passages.timeLimitSeconds] as const

/**
 * 公開中の問題に当てはまる条件（状態が公開中で、公開日時・難易度・制限時間がどれも NULL でない）を作る
 */
export const buildPublishedPassageCondition = () => and(
  eq(passages.status, "published"),
  /**
   * DB に CHECK 制約が無く、状態だけを公開中に変えた行が 1 つあると、変換で throw してその行を含む一覧の全体が 500 になるので、
   * 公開中なら必ずある列が NULL の行は除く
   */
  ...PUBLISHED_REQUIRED_COLUMNS.map((column) => isNotNull(column)),
)
