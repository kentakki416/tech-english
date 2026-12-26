import { buildSourceOrigin, parsePassageTransferFile } from "../../../src/lib/passage-transfer"

import { buildTransferFile, buildTransferPassage, buildTransferSource } from "./helpers"

/**
 * 移す JSON の例を、ファイルに書いたときと同じ JSON の値にする
 */
const toJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value))

describe("parsePassageTransferFile", () => {
  describe("正常系", () => {
    it("日時を Date にして返す", () => {
      const file = parsePassageTransferFile(toJson(buildTransferFile()))

      expect(file.exportedAt).toEqual(new Date("2026-12-20T00:00:00.000Z"))
      expect(file.sources[0].passages[0].publishedAt).toEqual(new Date("2026-12-05T00:00:00.000Z"))
    })
  })

  describe("異常系", () => {
    it("形の版が違えば throw する", () => {
      expect(() => parsePassageTransferFile({ ...(toJson(buildTransferFile()) as object), formatVersion: 2 }))
        .toThrow("invalid passage transfer file")
    })

    it("個人の学習用のライセンスのソースは throw する（デプロイした環境に入れない）", () => {
      const file = buildTransferFile()
      const json = toJson({ ...file, sources: [{ ...file.sources[0], licenseSpdx: "LicenseRef-personal-use" }] })

      expect(() => parsePassageTransferFile(json)).toThrow("sources.0.licenseSpdx")
    })

    it("語義の設問の対象が用語集の範囲の外なら throw する", () => {
      const passage = buildTransferPassage()
      passage.questions[1] = { ...passage.questions[1], targetGlossaryIndex: 5 }
      const json = toJson(buildTransferFile({ sources: [{ ...buildTransferSource(), passages: [passage] }] }))

      expect(() => parsePassageTransferFile(json)).toThrow("targetGlossaryIndex is out of the glossary range")
    })

    it("知らないキー（本文のブロックに増えた項目など）があれば、捨てずに throw する", () => {
      const json = toJson(buildTransferFile()) as {
        sources: Array<{ passages: Array<{ blocks: Array<Record<string, unknown>> }> }>
      }
      json.sources[0].passages[0].blocks[0].level = 2

      expect(() => parsePassageTransferFile(json)).toThrow("sources.0.passages.0.blocks.0")
    })

    it("GitHub のソースに repository が無ければ throw する", () => {
      const json = toJson(buildTransferFile({ sources: [{ ...buildTransferSource({ repository: null }), passages: [buildTransferPassage()] }] }))

      expect(() => parsePassageTransferFile(json)).toThrow("github_repository needs repository and branch")
    })
  })
})

describe("buildSourceOrigin", () => {
  it("GitHub は repository、サイトは site_url で指す", () => {
    expect(buildSourceOrigin({ fetchType: "github_repository", repository: "example/docs", siteUrl: null })).toBe("github:example/docs")
    expect(buildSourceOrigin({ fetchType: "website", repository: null, siteUrl: "https://go.example.com" })).toBe("website:https://go.example.com")
  })
})
