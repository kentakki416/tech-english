"use server"

import { ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES, acknowledgePathCelebrationsRequestSchema } from "@repo/api-schema"

import { chunkTileKeys } from "@/features/path/jump-sequence"
import { pathApi } from "@/features/path/path.api"

/**
 * ボードで演出を見せたマス（tileKeys）を、api に記録する。api の上限（ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES）ごとに分けて送り、
 * 引数が配列でない・多すぎる・形が不正なとき、api が失敗したときは failed を返す
 */
export const acknowledgePathCelebrationsAction = async (tileKeys: string[]): Promise<{ status: "failed" | "saved" }> => {
  /**
   * Server Action は誰でも POST できるので、引数の型は保証されない。配列でないもの・多すぎるものは api へ送らない
   */
  const tileKeyChunks = Array.isArray(tileKeys) ? chunkTileKeys(tileKeys, ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES) : null
  if (tileKeyChunks === null) return { status: "failed" }
  const acknowledgeRequests = tileKeyChunks.map(chunk => acknowledgePathCelebrationsRequestSchema.safeParse({ tile_keys: chunk }))
  if (acknowledgeRequests.length === 0 || acknowledgeRequests.some(request => !request.success)) return { status: "failed" }
  try {
    for (const request of acknowledgeRequests) {
      if (request.success) await pathApi.acknowledgeCelebrations(request.data)
    }
  } catch {
    return { status: "failed" }
  }
  /**
   * revalidatePath は呼ばない（ボードはもう最後の状態を描いていて、次に開くときは取り直すため）
   */
  return { status: "saved" }
}
