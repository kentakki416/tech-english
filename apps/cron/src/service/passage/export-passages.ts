import { buildPassageTransferFile, type BuiltPassageTransferFile, type StoredTransferPassage } from "../../lib/passage-transfer"
import type { PassageTransferRepository } from "../../repository"

export type ExportPassagesResult = BuiltPassageTransferFile & {
  /**
   * 読んだ公開中の問題（書き出さなかったものを含む）
   */
  storedPassages: StoredTransferPassage[]
}

/**
 * 公開中の問題（passageIds を渡せばその id だけ）を読み、ソースごとにまとめた移す JSON にする。
 * passageIds のうち公開中の問題に無い id があれば throw する
 */
export const exportPassages = async (
  input: { exportedAt: Date; passageIds: number[] | null },
  repo: { passageTransferRepository: PassageTransferRepository },
): Promise<ExportPassagesResult> => {
  const storedPassages = await repo.passageTransferRepository.findPublishedPassages(input.passageIds)
  if (input.passageIds !== null) {
    const foundIds = new Set(storedPassages.map((stored) => stored.id))
    const missingIds = input.passageIds.filter((id) => !foundIds.has(id))
    if (missingIds.length > 0) throw new Error(`these passages are not published or do not exist: ${missingIds.join(", ")}`)
  }
  return { ...buildPassageTransferFile(storedPassages, input.exportedAt), storedPassages }
}
