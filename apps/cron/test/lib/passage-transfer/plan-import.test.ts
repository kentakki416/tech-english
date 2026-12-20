import { type ImportTargetState, planPassageImport } from "../../../src/lib/passage-transfer"

import { buildExistingPassage, buildStoredSource, buildTransferFile, buildTransferPassage, buildTransferSource } from "./helpers"

const EMPTY_TARGET: ImportTargetState = { passages: [], sources: [], tagNames: [] }

describe("planPassageImport", () => {
  describe("正常系", () => {
    it("移す先が空なら、ソース・タグ・問題をすべて足す", () => {
      const plan = planPassageImport(buildTransferFile(), EMPTY_TARGET)

      expect(plan.newTags).toEqual([{ color: "blue", name: "Frontend" }])
      expect(plan.sources).toHaveLength(1)
      expect(plan.sources[0]).toMatchObject({ action: "insert", existingId: null, newTagNames: ["Frontend"] })
      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId])).toEqual([["insert", null]])
    })

    it("同じ取得元・同じ列のソースと、公開中で同じ中身の問題は、そのままにする（2 回流しても書かない）", () => {
      const plan = planPassageImport(buildTransferFile(), {
        passages: [buildExistingPassage()],
        sources: [buildStoredSource({ id: 20 })],
        tagNames: ["Frontend"],
      })

      expect(plan.newTags).toEqual([])
      expect(plan.sources[0]).toMatchObject({ action: "unchanged", existingId: 20, newTagNames: [] })
      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId])).toEqual([["unchanged", 200]])
    })

    it("公開日時だけが違う問題は、そのままにする（置き換えると公開日時を今にするため）", () => {
      const plan = planPassageImport(
        buildTransferFile({
          sources: [{ ...buildTransferSource(), passages: [buildTransferPassage({ publishedAt: new Date("2027-01-01T00:00:00.000Z") })] }],
        }),
        { passages: [buildExistingPassage()], sources: [buildStoredSource({ id: 20 })], tagNames: ["Frontend"] },
      )

      expect(plan.sources[0].passages[0].action).toBe("unchanged")
    })

    it("中身が違う問題は、挑戦が無ければ置き換える", () => {
      const changed = buildTransferPassage()
      changed.questions[0] = { ...changed.questions[0], explanationJa: "直した解説" }
      const plan = planPassageImport(
        buildTransferFile({ sources: [{ ...buildTransferSource(), passages: [changed] }] }),
        { passages: [buildExistingPassage()], sources: [buildStoredSource({ id: 20 })], tagNames: ["Frontend"] },
      )

      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId])).toEqual([["replace", 200]])
    })

    it("移す先で公開中でない問題は、挑戦が無ければ置き換える（公開し直す）", () => {
      const plan = planPassageImport(buildTransferFile(), {
        passages: [buildExistingPassage({ published: null })],
        sources: [buildStoredSource({ id: 20 })],
        tagNames: ["Frontend"],
      })

      expect(plan.sources[0].passages[0].action).toBe("replace")
    })

    it("移す先で別のソースの問題は、置き換える", () => {
      const plan = planPassageImport(buildTransferFile(), {
        passages: [buildExistingPassage({ published: { passage: buildTransferPassage(), source: buildStoredSource({ id: 30, repository: "example/other" }) } })],
        sources: [buildStoredSource({ id: 20 })],
        tagNames: ["Frontend"],
      })

      expect(plan.sources[0].passages[0].action).toBe("replace")
    })

    it("列が違うソースは書き換え、まだ付いていないタグを newTagNames に返す", () => {
      const plan = planPassageImport(
        buildTransferFile({
          sources: [{
            ...buildTransferSource({ name: "Renamed Docs", tags: [{ color: "blue", name: "Frontend" }, { color: "rose", name: "React" }] }),
            passages: [buildTransferPassage()],
          }],
        }),
        { passages: [], sources: [buildStoredSource({ id: 20, tags: [{ color: "blue", name: "frontend" }] })], tagNames: ["frontend", "react"] },
      )

      expect(plan.sources[0]).toMatchObject({ action: "update", existingId: 20, newTagNames: ["React"] })
      expect(plan.newTags).toEqual([])
    })

    it("移す先に無いタグは、大文字・小文字を区別せずに 1 つだけ newTags に入れる", () => {
      const plan = planPassageImport(
        buildTransferFile({
          sources: [
            { ...buildTransferSource({ tags: [{ color: "blue", name: "Go" }, { color: "rose", name: "Rust" }] }), passages: [buildTransferPassage()] },
            {
              ...buildTransferSource({ repository: "example/other", tags: [{ color: "teal", name: "go" }] }),
              passages: [buildTransferPassage({ contentHash: "hash-2" })],
            },
          ],
        }),
        { passages: [], sources: [], tagNames: ["RUST"] },
      )

      expect(plan.newTags).toEqual([{ color: "blue", name: "Go" }])
    })

    it("サイトのソースは site_url で同じソースを探す", () => {
      const websiteSource = buildTransferSource({ branch: null, fetchType: "website", repository: null, siteUrl: "https://go.example.com", tags: [] })
      const plan = planPassageImport(
        buildTransferFile({ sources: [{ ...websiteSource, passages: [buildTransferPassage()] }] }),
        { passages: [], sources: [buildStoredSource({ ...websiteSource, id: 40 })], tagNames: [] },
      )

      expect(plan.sources[0]).toMatchObject({ action: "unchanged", existingId: 40 })
    })
  })

  describe("異常系", () => {
    it("中身が違っても、挑戦がある問題は置き換えずに飛ばす", () => {
      const plan = planPassageImport(
        buildTransferFile({ sources: [{ ...buildTransferSource(), passages: [buildTransferPassage({ title: "Renamed" })] }] }),
        { passages: [buildExistingPassage({ hasAttempts: true })], sources: [buildStoredSource({ id: 20 })], tagNames: ["Frontend"] },
      )

      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId])).toEqual([["skip", 200]])
    })

    it("挑戦があっても、中身が同じ問題はそのままにする", () => {
      const plan = planPassageImport(buildTransferFile(), {
        passages: [buildExistingPassage({ hasAttempts: true })],
        sources: [buildStoredSource({ id: 20 })],
        tagNames: ["Frontend"],
      })

      expect(plan.sources[0].passages[0].action).toBe("unchanged")
    })
  })
})
