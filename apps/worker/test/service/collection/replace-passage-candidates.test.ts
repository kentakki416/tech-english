import { type PassageChunk, SUPERSEDED_PASSAGE_REJECT_REASON } from "@repo/domain"

import { replacePassageCandidates } from "../../../src/service/collection"

import { createFakeRepo, NOW } from "./helpers"

vi.mock("@repo/logger", () => ({ logger: { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: vi.fn() } }))

/**
 * 見出しから本文と content_hash を決めた、切り分けた本文候補の塊を作る
 */
const buildCandidate = (title: string): PassageChunk => ({
  blocks: [{ text: `${title} text.`, type: "paragraph" }],
  contentHash: `hash-${title}`,
  rejectReasons: [],
  title,
  wordCount: 250,
})

/**
 * 文書（id 10）の本文候補を candidates で置き換える replacePassageCandidates の入力を作る
 */
const buildInput = (candidates: PassageChunk[]) => ({
  candidates,
  documentId: 10,
  now: NOW,
  sourceCommitSha: "commit-sha",
  sourceId: 1,
  sourcePath: "docs/a.md",
})

describe("replacePassageCandidates", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("正常系", () => {
    it("同じ見出しの本文候補が生成中か生成した（下書き・公開済み・生成した後に却下した）塊は挿入せず、残りを挿入して、挿入した塊に無い collected を却下する", async () => {
      const repo = createFakeRepo({ generatedTitles: ["Alpha"] })

      const createdPassageCount = await replacePassageCandidates(
        buildInput([buildCandidate("Alpha"), buildCandidate("Beta")]),
        repo,
      )

      expect(createdPassageCount).toBe(1)
      expect(repo.passageRepository.findGeneratedOrGeneratingTitles).toHaveBeenCalledWith(10)
      expect(repo.passageRepository.insertIgnoringDuplicates).toHaveBeenCalledWith([{
        blocks: [{ text: "Beta text.", type: "paragraph" }],
        contentHash: "hash-Beta",
        sourceCommitSha: "commit-sha",
        sourceDocumentId: 10,
        sourcePath: "docs/a.md",
        sourceRetrievedAt: NOW,
        title: "Beta",
        wordCount: 250,
      }])
      expect(repo.passageRepository.rejectCollected).toHaveBeenCalledWith({
        keepContentHashes: ["hash-Beta"],
        reason: SUPERSEDED_PASSAGE_REJECT_REASON,
        sourceDocumentIds: [10],
      })
    })

    it("すべての塊の見出しに下書きがあれば何も挿入せず、その文書の collected をすべて却下する", async () => {
      const repo = createFakeRepo({ generatedTitles: ["Alpha"] })

      const createdPassageCount = await replacePassageCandidates(buildInput([buildCandidate("Alpha")]), repo)

      expect(createdPassageCount).toBe(0)
      expect(repo.passageRepository.insertIgnoringDuplicates).toHaveBeenCalledWith([])
      expect(repo.passageRepository.rejectCollected).toHaveBeenCalledWith(expect.objectContaining({ keepContentHashes: [] }))
    })

    it("大文字・小文字だけが違う見出しに下書きがあれば挿入しない", async () => {
      const repo = createFakeRepo({ generatedTitles: ["EVAL DESIGN"] })

      const createdPassageCount = await replacePassageCandidates(buildInput([buildCandidate("Eval design")]), repo)

      expect(createdPassageCount).toBe(0)
      expect(repo.passageRepository.insertIgnoringDuplicates).toHaveBeenCalledWith([])
    })
  })

  describe("異常系", () => {
    it("挿入で throw したら却下しない", async () => {
      const repo = createFakeRepo()
      repo.passageRepository.insertIgnoringDuplicates.mockRejectedValueOnce(new Error("db connection failed"))

      await expect(replacePassageCandidates(buildInput([buildCandidate("Alpha")]), repo)).rejects.toThrow("db connection failed")
      expect(repo.passageRepository.rejectCollected).not.toHaveBeenCalled()
    })
  })
})
