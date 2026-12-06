"use server"

import { ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES, acknowledgePathCelebrationsRequestSchema } from "@repo/api-schema"

import { chunkTileKeys } from "@/features/path/jump-sequence"
import { pathApi } from "@/features/path/path.api"

/**
 * api の上限を超えたら分けて送る。revalidatePath は呼ばない（ボードはもう最後の状態を描いていて、次に開くときは取り直すため）
 */
export const acknowledgePathCelebrationsAction = async (tileKeys: string[]): Promise<{ status: "failed" | "saved" }> => {
  /**
   * Server Action は誰でも POST できるので、引数の型は保証されない。配列でないもの・多すぎるものは api へ送らない
   */
  const chunks = Array.isArray(tileKeys) ? chunkTileKeys(tileKeys, ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES) : null
  if (chunks === null) return { status: "failed" }
  const requests = chunks.map(chunk => acknowledgePathCelebrationsRequestSchema.safeParse({ tile_keys: chunk }))
  if (requests.length === 0 || requests.some(request => !request.success)) return { status: "failed" }
  try {
    for (const request of requests) {
      if (request.success) await pathApi.acknowledgeCelebrations(request.data)
    }
  } catch {
    return { status: "failed" }
  }
  return { status: "saved" }
}
