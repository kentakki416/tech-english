import type { tags } from "@repo/db"
import type { Tag } from "@repo/domain"

export type TagRow = typeof tags.$inferSelect

/**
 * tags テーブルの行を domain の Tag の形に写す
 */
export const convertTagRowToDomain = (row: TagRow): Tag => ({
  id: row.id,
  color: row.color,
  name: row.name,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})
