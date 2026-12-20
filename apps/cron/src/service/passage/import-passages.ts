import { parsePassageTransferFile, type PassageImportPlan, planPassageImport } from "../../lib/passage-transfer"
import type { PassageTransferRepository } from "../../repository"

export type ImportPassagesResult = {
  /**
   * 移す JSON を書き出した日時
   */
  exportedAt: Date
  plan: PassageImportPlan
}

/**
 * 移す JSON を検査し、移す先の今の中身（同じ取得元のソース・同じ名前のタグ・`content_hash` カラムが同じ問題）と比べて取り込みの計画を作る。
 * apply なら計画のとおりに 1 つのトランザクションで書く。計画を返す
 */
export const importPassages = async (
  input: { apply: boolean; fileJson: unknown; now: Date },
  repo: { passageTransferRepository: PassageTransferRepository },
): Promise<ImportPassagesResult> => {
  const file = parsePassageTransferFile(input.fileJson)
  const [passages, sources, tagNames] = await Promise.all([
    repo.passageTransferRepository.findPassagesByContentHash(
      file.sources.flatMap((source) => source.passages.map((passage) => passage.contentHash)),
    ),
    repo.passageTransferRepository.findSourcesByOrigin({
      repositories: file.sources.flatMap((source) => source.repository ?? []),
      siteUrls: file.sources.flatMap((source) => source.siteUrl ?? []),
    }),
    repo.passageTransferRepository.findTagNames(file.sources.flatMap((source) => source.tags.map((tag) => tag.name))),
  ])
  const plan = planPassageImport(file, { passages, sources, tagNames })
  if (input.apply) await repo.passageTransferRepository.applyImport(plan, input.now)
  return { exportedAt: file.exportedAt, plan }
}
