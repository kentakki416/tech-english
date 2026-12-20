import type { PassageTransferRepository } from "../../../src/repository"
import { exportPassages, importPassages } from "../../../src/service/passage"
import { buildExistingPassage, buildStoredPassage, buildStoredSource, buildTransferFile } from "../../lib/passage-transfer/helpers"

const NOW = new Date("2026-12-20T03:00:00.000Z")

/**
 * 読む結果を渡した Repository の偽物を作る（書き込みは記録だけ）
 */
const createRepository = (state: Partial<{
  existingPassages: Awaited<ReturnType<PassageTransferRepository["findPassagesByContentHash"]>>
  publishedPassages: Awaited<ReturnType<PassageTransferRepository["findPublishedPassages"]>>
  sources: Awaited<ReturnType<PassageTransferRepository["findSourcesByOrigin"]>>
  tagNames: string[]
}> = {}) => {
  const passageTransferRepository = {
    applyImport: vi.fn<PassageTransferRepository["applyImport"]>(async () => undefined),
    findPassagesByContentHash: vi.fn<PassageTransferRepository["findPassagesByContentHash"]>(async () => state.existingPassages ?? []),
    findPublishedPassages: vi.fn<PassageTransferRepository["findPublishedPassages"]>(async () => state.publishedPassages ?? []),
    findSourcesByOrigin: vi.fn<PassageTransferRepository["findSourcesByOrigin"]>(async () => state.sources ?? []),
    findTagNames: vi.fn<PassageTransferRepository["findTagNames"]>(async () => state.tagNames ?? []),
  } satisfies PassageTransferRepository
  return { passageTransferRepository }
}

/**
 * 移す JSON の例を、ファイルから読んだときと同じ JSON の値にする
 */
const readAsJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value))

describe("exportPassages", () => {
  describe("正常系", () => {
    it("公開中の問題を読み、移す JSON と読んだ問題を返す", async () => {
      const { passageTransferRepository } = createRepository({ publishedPassages: [buildStoredPassage({ id: 1 })] })

      const result = await exportPassages({ exportedAt: NOW, passageIds: null }, { passageTransferRepository })

      expect(passageTransferRepository.findPublishedPassages).toHaveBeenCalledWith(null)
      expect(result.file.sources).toHaveLength(1)
      expect(result.storedPassages.map((stored) => stored.id)).toEqual([1])
    })
  })

  describe("異常系", () => {
    it("指定した id のうち公開中の問題に無いものがあれば throw する", async () => {
      const { passageTransferRepository } = createRepository({ publishedPassages: [buildStoredPassage({ id: 1 })] })

      await expect(exportPassages({ exportedAt: NOW, passageIds: [1, 2, 3] }, { passageTransferRepository }))
        .rejects.toThrow("these passages are not published or do not exist: 2, 3")
    })
  })
})

describe("importPassages", () => {
  describe("正常系", () => {
    it("apply が false なら計画を返すだけで書かない", async () => {
      const { passageTransferRepository } = createRepository()

      const result = await importPassages({ apply: false, fileJson: readAsJson(buildTransferFile()), now: NOW }, { passageTransferRepository })

      expect(result.plan.sources[0].passages[0].action).toBe("insert")
      expect(result.exportedAt).toEqual(new Date("2026-12-20T00:00:00.000Z"))
      expect(passageTransferRepository.applyImport).not.toHaveBeenCalled()
    })

    it("apply なら、移す先の今の中身と比べた計画のとおりに書く", async () => {
      const { passageTransferRepository } = createRepository({
        existingPassages: [buildExistingPassage()],
        sources: [buildStoredSource({ id: 20 })],
        tagNames: ["Frontend"],
      })

      const result = await importPassages({ apply: true, fileJson: readAsJson(buildTransferFile()), now: NOW }, { passageTransferRepository })

      expect(passageTransferRepository.findPassagesByContentHash).toHaveBeenCalledWith(["hash-1"])
      expect(passageTransferRepository.findSourcesByOrigin).toHaveBeenCalledWith({ repositories: ["example/docs"], siteUrls: [] })
      expect(passageTransferRepository.findTagNames).toHaveBeenCalledWith(["Frontend"])
      expect(result.plan.sources[0].passages[0].action).toBe("unchanged")
      expect(passageTransferRepository.applyImport).toHaveBeenCalledWith(result.plan, NOW)
    })
  })

  describe("異常系", () => {
    it("移す JSON の形が違えば、DB を読まずに throw する", async () => {
      const { passageTransferRepository } = createRepository()

      await expect(importPassages({ apply: true, fileJson: { formatVersion: 1 }, now: NOW }, { passageTransferRepository }))
        .rejects.toThrow("invalid passage transfer file")
      expect(passageTransferRepository.findPassagesByContentHash).not.toHaveBeenCalled()
      expect(passageTransferRepository.applyImport).not.toHaveBeenCalled()
    })
  })
})
