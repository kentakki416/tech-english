import { isAllowedLicense } from "@repo/domain"

import {
  buildSourceOrigin,
  PASSAGE_TRANSFER_FORMAT_VERSION,
  type PassageTransferFile,
  type StoredTransferPassage,
  type TransferSourceWithPassages,
} from "./transfer-file"

export type BuiltPassageTransferFile = {
  /**
   * 個人の学習用のライセンスのソースの問題（デプロイした環境に入れないので書き出さない）
   */
  excluded: Array<Pick<StoredTransferPassage, "id"> & { title: string }>
  file: PassageTransferFile
}

/**
 * 公開中の問題を、ソースごとにまとめた移す JSON にする。ソースと問題の並びは渡した順のまま。
 * 公開してよいライセンス（ALLOWED_LICENSES）でないソースの問題は除き、excluded に返す
 */
export const buildPassageTransferFile = (storedPassages: StoredTransferPassage[], exportedAt: Date): BuiltPassageTransferFile => {
  const sourceByOrigin = new Map<string, TransferSourceWithPassages>()
  const excluded: BuiltPassageTransferFile["excluded"] = []
  for (const stored of storedPassages) {
    const { id, licenseSpdx, ...sourceColumns } = stored.source
    if (!isAllowedLicense(licenseSpdx)) {
      excluded.push({ id: stored.id, title: stored.passage.title })
      continue
    }
    const origin = buildSourceOrigin(stored.source)
    const source = sourceByOrigin.get(origin) ?? { ...sourceColumns, licenseSpdx, passages: [] }
    source.passages.push(stored.passage)
    sourceByOrigin.set(origin, source)
  }
  return {
    excluded,
    file: { exportedAt, formatVersion: PASSAGE_TRANSFER_FORMAT_VERSION, sources: [...sourceByOrigin.values()] },
  }
}
