import { type ImportTargetState, planPassageImport } from "../../../src/lib/passage-transfer"

import {
  buildExistingPassage,
  buildStoredSource,
  buildTransferFile,
  buildTransferPassage,
  buildTransferSource,
  buildUnpublishedExistingPassage,
} from "./helpers"

const EMPTY_TARGET: ImportTargetState = { passages: [], sources: [], tagNames: [] }

/**
 * buildTransferFile と同じソースがあり、タグも付いている移す先の今の中身を作る。passages で移す先の問題を決める
 */
const buildTargetWithSource = (passages: ImportTargetState["passages"]): ImportTargetState => ({
  passages,
  sources: [buildStoredSource({ id: 20 })],
  tagNames: ["Frontend"],
})

/**
 * 解説だけを直した、buildTransferPassage と同じ content_hash の問題を作る
 */
const buildChangedPassage = () => {
  const changed = buildTransferPassage()
  changed.questions[0] = { ...changed.questions[0], explanationJa: "直した解説" }
  return changed
}

describe("planPassageImport", () => {
  describe("正常系", () => {
    it("移す先が空なら、ソース・タグ・問題をすべて足す", () => {
      const plan = planPassageImport(buildTransferFile(), EMPTY_TARGET)

      expect(plan.newTags).toEqual([{ color: "blue", name: "Frontend" }])
      expect(plan.sources).toHaveLength(1)
      expect(plan.sources[0]).toMatchObject({ action: "insert", differingFields: [], existingId: null })
      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId, step.reason])).toEqual([["insert", null, null]])
    })

    it("同じ取得元・同じ列のソースと、公開中で同じ中身の問題は、そのままにする（2 回流しても書かない）", () => {
      const plan = planPassageImport(buildTransferFile(), buildTargetWithSource([buildExistingPassage()]))

      expect(plan.newTags).toEqual([])
      expect(plan.sources[0]).toMatchObject({ action: "unchanged", differingFields: [], existingId: 20 })
      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId, step.reason])).toEqual([["unchanged", 200, null]])
    })

    it("公開日時だけが違う問題は、そのままにする（置き換えると公開日時を今にするため）", () => {
      const plan = planPassageImport(
        buildTransferFile({
          sources: [{ ...buildTransferSource(), passages: [buildTransferPassage({ publishedAt: new Date("2027-01-01T00:00:00.000Z") })] }],
        }),
        buildTargetWithSource([buildExistingPassage()]),
      )

      expect(plan.sources[0].passages[0].action).toBe("unchanged")
    })

    it("中身が違う問題は、挑戦が無ければ置き換え、理由を content_differs にする", () => {
      const plan = planPassageImport(
        buildTransferFile({ sources: [{ ...buildTransferSource(), passages: [buildChangedPassage()] }] }),
        buildTargetWithSource([buildExistingPassage()]),
      )

      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId, step.reason])).toEqual([["replace", 200, "content_differs"]])
    })

    it("移す先で公開したことが無い問題（公開日時が空）は、挑戦が無ければ置き換えて公開する", () => {
      const plan = planPassageImport(
        buildTransferFile(),
        buildTargetWithSource([buildUnpublishedExistingPassage({ publishedAt: null, status: "collected" })]),
      )

      expect(plan.sources[0].passages.map((step) => [step.action, step.reason])).toEqual([["replace", "not_published"]])
    })

    it("移す先で別のソースの問題として公開中なら、置き換え、理由を source_differs にする", () => {
      const plan = planPassageImport(
        buildTransferFile(),
        buildTargetWithSource([
          buildExistingPassage({ published: { passage: buildTransferPassage(), source: buildStoredSource({ id: 30, repository: "example/other" }) } }),
        ]),
      )

      expect(plan.sources[0].passages.map((step) => [step.action, step.reason])).toEqual([["replace", "source_differs"]])
    })

    it("移す先に無いタグは、足すソースの分だけを、大文字・小文字を区別せずに 1 つだけ newTags に入れる", () => {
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
    it("移す先にあるソースは、列やタグが違っても書かず（differs）、違う項目の名前を返し、タグも足さない", () => {
      const plan = planPassageImport(
        buildTransferFile({
          sources: [{
            ...buildTransferSource({ includeGlobs: ["docs/**/*.md", "extra/**"], tags: [{ color: "blue", name: "Frontend" }, { color: "rose", name: "React" }] }),
            passages: [buildTransferPassage()],
          }],
        }),
        { passages: [], sources: [buildStoredSource({ id: 20, tags: [{ color: "blue", name: "frontend" }] })], tagNames: ["frontend"] },
      )

      expect(plan.sources[0]).toMatchObject({ action: "differs", differingFields: ["includeGlobs", "tags"], existingId: 20 })
      expect(plan.newTags).toEqual([])
    })

    it("タグの大文字・小文字と並びだけが違うソースは、違うとしない", () => {
      const plan = planPassageImport(
        buildTransferFile({
          sources: [{ ...buildTransferSource({ tags: [{ color: "blue", name: "Frontend" }, { color: "rose", name: "React" }] }), passages: [buildTransferPassage()] }],
        }),
        { passages: [], sources: [buildStoredSource({ id: 20, tags: [{ color: "rose", name: "react" }, { color: "blue", name: "frontend" }] })], tagNames: [] },
      )

      expect(plan.sources[0]).toMatchObject({ action: "unchanged", differingFields: [] })
    })

    it("中身が違っても、挑戦がある問題は置き換えずに飛ばす（has_attempts）", () => {
      const plan = planPassageImport(
        buildTransferFile({ sources: [{ ...buildTransferSource(), passages: [buildTransferPassage({ title: "Renamed" })] }] }),
        buildTargetWithSource([buildExistingPassage({ hasAttempts: true })]),
      )

      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId, step.reason])).toEqual([["skip", 200, "has_attempts"]])
    })

    it("挑戦があっても、中身が同じ問題はそのままにする", () => {
      const plan = planPassageImport(buildTransferFile(), buildTargetWithSource([buildExistingPassage({ hasAttempts: true })]))

      expect(plan.sources[0].passages[0].action).toBe("unchanged")
    })

    it("移す先で公開をやめた問題（公開日時があり、公開中でない）は、挑戦が無くても公開し直さずに飛ばす", () => {
      const plan = planPassageImport(
        buildTransferFile({ sources: [{ ...buildTransferSource(), passages: [buildChangedPassage()] }] }),
        buildTargetWithSource([buildUnpublishedExistingPassage({ publishedAt: new Date("2026-12-05T00:00:00.000Z"), status: "draft" })]),
      )

      expect(plan.sources[0].passages.map((step) => [step.action, step.existingId, step.reason])).toEqual([["skip", 200, "unpublished_in_target"]])
    })
  })
})
