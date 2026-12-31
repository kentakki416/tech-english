import { type SQL, sql } from "@repo/db"

// Drizzle の select は列の型で日時を変換するが、生の SQL（db.execute）では変換されないので、
// UTC で保存している timestamp without time zone を生の SQL で読み書きするときはここの関数で変換する

/**
 * 生の SQL に埋め込む日時を、UTC の timestamp without time zone の値（`'...'::timestamp`）にする
 */
export const convertInstantToUtcTimestamp = (instant: Date): SQL =>
  // Date をそのまま渡すと pg が Node のタイムゾーンのオフセットを付けて送り、列の型がそれを無視してずれるので、ISO 8601 の文字列で渡す
  // （timestamp without time zone への変換では、末尾の Z は無視される）
  sql`${instant.toISOString()}::timestamp`

/**
 * `::text` で読んだ timestamp without time zone（UTC。例 "2026-10-15 04:55:15.545"）を Date にする
 */
export const convertUtcTimestampTextToDate = (value: string): Date => new Date(`${value.replace(" ", "T")}Z`)
