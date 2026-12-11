import type { GetTagListResponse, TagResponse } from "@repo/api-schema"
import type { Tag } from "@repo/domain"

import type { TagWithSourceCount } from "../../../repository"

/**
 * タグ（名前と色）を API のレスポンスの形にする
 */
export const convertTagToResponse = (tag: Tag): TagResponse => ({
  id: tag.id,
  color: tag.color,
  name: tag.name,
})

/**
 * タグを、付いているソースの数と合わせて API のレスポンスの形にする
 */
export const convertTagWithSourceCountToResponse = (
  tag: TagWithSourceCount,
): GetTagListResponse["tags"][number] => ({
  ...convertTagToResponse(tag),
  source_count: tag.sourceCount,
})
