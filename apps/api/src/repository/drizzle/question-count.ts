import { passages, questions, sql } from "@repo/db"

/**
 * 設問の数。passages を FROM に持つクエリの select で使う
 */
export const QUESTION_COUNT_SQL = sql<number>`(SELECT count(*) FROM ${questions} WHERE ${questions.passageId} = ${passages.id})`.mapWith(Number)
