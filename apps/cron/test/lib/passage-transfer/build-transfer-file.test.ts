import { buildPassageTransferFile, parsePassageTransferFile } from "../../../src/lib/passage-transfer"

import { buildStoredPassage, buildStoredSource, buildTransferPassage } from "./helpers"

const EXPORTED_AT = new Date("2026-12-20T00:00:00.000Z")

describe("buildPassageTransferFile", () => {
  describe("正常系", () => {
    it("同じ取得元の問題を 1 つのソースにまとめ、ソースと問題を渡した順に並べる", () => {
      const result = buildPassageTransferFile(
        [
          buildStoredPassage({ id: 1, passage: buildTransferPassage({ contentHash: "a", title: "A" }) }),
          buildStoredPassage({ id: 2, passage: buildTransferPassage({ contentHash: "b", title: "B" }), source: buildStoredSource({ id: 11, name: "Other", repository: "example/other" }) }),
          buildStoredPassage({ id: 3, passage: buildTransferPassage({ contentHash: "c", title: "C" }) }),
        ],
        EXPORTED_AT,
      )

      expect(result.file.sources.map((source) => [source.name, source.passages.map((passage) => passage.title)])).toEqual([
        ["Example Docs", ["A", "C"]],
        ["Other", ["B"]],
      ])
      expect(result.file.exportedAt).toEqual(EXPORTED_AT)
      expect(result.file.formatVersion).toBe(1)
      expect(result.excluded).toEqual([])
    })

    it("ソースの id を書き出さない", () => {
      const result = buildPassageTransferFile([buildStoredPassage()], EXPORTED_AT)

      expect(result.file.sources[0]).not.toHaveProperty("id")
    })

    it("書き出した JSON を読むと同じ中身に戻る", () => {
      const result = buildPassageTransferFile([buildStoredPassage()], EXPORTED_AT)

      expect(parsePassageTransferFile(JSON.parse(JSON.stringify(result.file)))).toEqual(result.file)
    })

    it("JSON に利用者・挑戦・音声の項目が無い（移す列だけを持つ）", () => {
      const result = buildPassageTransferFile([buildStoredPassage()], EXPORTED_AT)
      const [source] = result.file.sources
      const [passage] = source.passages

      expect(Object.keys(result.file).sort()).toEqual(["exportedAt", "formatVersion", "sources"])
      expect(Object.keys(source).sort()).toEqual([
        "branch", "contentSelector", "excludeGlobs", "excludeSelectors", "fetchType", "includeGlobs", "kind", "licenseSpdx",
        "licenseUrl", "name", "passages", "publicUrlStripPrefix", "publicUrlTemplate", "repository", "siteUrl", "tags",
      ])
      expect(Object.keys(passage).sort()).toEqual([
        "attentionReasons", "blocks", "contentHash", "difficulty", "document", "generatedAt", "generationModel", "generationPromptVersion",
        "glossary", "needsAttention", "publishedAt", "questions", "reviewedAt", "sourceCommitSha", "sourcePath", "sourceRetrievedAt",
        "timeLimitSeconds", "title", "wordCount",
      ])
    })
  })

  describe("異常系", () => {
    it("個人の学習用のライセンスのソースの問題は書き出さず excluded に返す", () => {
      const result = buildPassageTransferFile(
        [
          buildStoredPassage({ id: 1, passage: buildTransferPassage({ title: "Public" }) }),
          buildStoredPassage({
            id: 2,
            passage: buildTransferPassage({ contentHash: "private", title: "Private" }),
            source: buildStoredSource({
              id: 12,
              fetchType: "website",
              licenseSpdx: "LicenseRef-personal-use",
              repository: null,
              siteUrl: "https://blog.example.com",
            }),
          }),
        ],
        EXPORTED_AT,
      )

      expect(result.excluded).toEqual([{ id: 2, title: "Private" }])
      expect(result.file.sources.flatMap((source) => source.passages.map((passage) => passage.title))).toEqual(["Public"])
    })
  })
})
