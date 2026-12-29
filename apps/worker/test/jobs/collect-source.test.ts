import type { CollectSourceJobData, JobMessage } from "@repo/queue"

import { GitHubNotFoundError, GitHubRateLimitError } from "../../src/client/github"
import { collectSource } from "../../src/jobs/collect-source"
import type { SourceCollectionRunClaim, SourceCollectionRunRepository } from "../../src/repository"
import type { CollectionRuntime } from "../../src/runtime/collection"
import { SourceNotCollectableError } from "../../src/service/collection/errors"

/**
 * 想定外の失敗の error ログを確かめるため logger を差し替える（@repo/logger の logger は Proxy で spyOn できない）
 */
const { errorMock, warnMock } = vi.hoisted(() => ({ errorMock: vi.fn(), warnMock: vi.fn() }))
vi.mock("@repo/logger", () => ({ logger: { debug: vi.fn(), error: errorMock, info: vi.fn(), warn: warnMock } }))

const NOW = new Date("2026-10-22T04:00:00.000Z")

const CLAIM: SourceCollectionRunClaim = { runId: 10, sourceId: 3, startedAt: NOW }

/**
 * 収集の記録（runId）を指す collect-source のジョブのメッセージを作る
 */
const buildMessage = (runId: number): JobMessage<CollectSourceJobData> => ({
  attemptsMade: 0,
  data: { runId },
  id: `collect-source-run-${runId}`,
})

/**
 * collectSource に渡す repo・deps・options を作る。記録の確保・結果の書き込みと収集の結果を overrides で差し替え、
 * 呼ばれ方を確かめるため Repository と収集の偽物も返す
 */
const createCollectSourceArgs = (overrides: {
  claim?: SourceCollectionRunClaim | null
  collect?: CollectionRuntime["collectSourceById"]
  githubToken?: string
  isWritten?: boolean
} = {}) => {
  const sourceCollectionRunRepository = {
    claim: vi.fn<SourceCollectionRunRepository["claim"]>(async () => (overrides.claim === undefined ? CLAIM : overrides.claim)),
    finish: vi.fn<SourceCollectionRunRepository["finish"]>(async () => overrides.isWritten ?? true),
  }
  const collectSourceById = vi.fn<CollectionRuntime["collectSourceById"]>(
    overrides.collect ?? (async () => ({ createdPassageCount: 12, fetchedDocumentCount: 5, status: "completed" })),
  )
  const deps = {
    loadCollectionRuntime: vi.fn(async () => ({ collectSourceById })),
    now: () => NOW,
  }
  const options = {
    githubToken: overrides.githubToken,
    limits: { maxDocuments: 100, maxPassages: 200 },
  }
  return { collectSourceById, deps, options, repo: { sourceCollectionRunRepository }, sourceCollectionRunRepository }
}

describe("collectSource", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("正常系", () => {
    it("記録を running にし、そのソースを収集して、件数と状態を記録に書く", async () => {
      const { collectSourceById, deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs({ githubToken: "token" })

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(sourceCollectionRunRepository.claim).toHaveBeenCalledWith(10, NOW)
      expect(collectSourceById).toHaveBeenCalledWith({
        githubMinRateLimitRemaining: 100,
        maxDocuments: 100,
        maxPassages: 200,
        now: NOW,
        sourceId: 3,
      })
      expect(sourceCollectionRunRepository.finish).toHaveBeenCalledWith(
        CLAIM,
        { createdPassageCount: 12, fetchedDocumentCount: 5, status: "completed" },
        NOW,
      )
    })

    it("token が無ければ、認証なしの rate limit の閾値で収集する", async () => {
      const { collectSourceById, deps, options, repo } = createCollectSourceArgs()

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(collectSourceById).toHaveBeenCalledWith(expect.objectContaining({ githubMinRateLimitRemaining: 10 }))
    })

    it.each(["limit_reached", "up_to_date", "rate_limited"] as const)("収集が %s で終われば、そのまま記録に書く", async (status) => {
      const { deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs({
        collect: async () => ({ createdPassageCount: 1, fetchedDocumentCount: 2, status }),
      })

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(sourceCollectionRunRepository.finish).toHaveBeenCalledWith(
        CLAIM,
        { createdPassageCount: 1, fetchedDocumentCount: 2, status },
        NOW,
      )
    })

    it("記録を running にできなければ（時間切れで片付けられた・終わった）、収集せずに終える", async () => {
      const { collectSourceById, deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs({ claim: null })

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(deps.loadCollectionRuntime).not.toHaveBeenCalled()
      expect(collectSourceById).not.toHaveBeenCalled()
      expect(sourceCollectionRunRepository.finish).not.toHaveBeenCalled()
      expect(warnMock).toHaveBeenCalled()
    })

    it("結果を書けなければ（別の実行に取り直された）、warn を出して throw しない", async () => {
      const { deps, options, repo } = createCollectSourceArgs({ isWritten: false })

      await expect(collectSource(repo, deps, options)(buildMessage(10))).resolves.toBeUndefined()
      expect(warnMock).toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("GitHub の rate limit の例外は、件数 0 の rate_limited として書く", async () => {
      const { deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs({
        collect: async () => {
          throw new GitHubRateLimitError("/repos/example/docs/commits/main")
        },
      })

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(sourceCollectionRunRepository.finish).toHaveBeenCalledWith(
        CLAIM,
        { createdPassageCount: 0, fetchedDocumentCount: 0, status: "rate_limited" },
        NOW,
      )
    })

    it.each([
      ["disabled", "ソースが無効になっていた"],
      ["not_found", "ソースが無かった"],
      ["website", "サイトのソースは収集しない"],
    ] as const)("収集できないソース（%s）は、理由の文つきの failed として書く", async (reason, error) => {
      const { deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs({
        collect: async () => {
          throw new SourceNotCollectableError(reason, 3)
        },
      })

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(sourceCollectionRunRepository.finish).toHaveBeenCalledWith(CLAIM, { error, status: "failed" }, NOW)
    })

    it.each([
      [
        "GitHub に見つからない（404）",
        () => new GitHubNotFoundError("/repos/example/docs/commits/main"),
        "GitHub に見つからない（リポジトリ・ブランチ・ファイルが無いか、非公開）: /repos/example/docs/commits/main",
      ],
      ["想定外の例外", () => new Error("boom"), "収集に失敗した: boom"],
    ])("%s は failed として書き、ジョブは throw しない", async (_label, buildError, error) => {
      const { deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs({
        collect: async () => {
          throw buildError()
        },
      })

      await expect(collectSource(repo, deps, options)(buildMessage(10))).resolves.toBeUndefined()
      expect(sourceCollectionRunRepository.finish).toHaveBeenCalledWith(CLAIM, { error, status: "failed" }, NOW)
    })

    it("包まれた例外（DB の失敗）は、SQL と値の message ではなく元の例外の message を書く", async () => {
      const { deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs({
        collect: async () => {
          throw Object.assign(new Error("Failed query: insert into \"passages\" ...\nparams: 本文候補の全文"), {
            cause: new Error("duplicate key value violates unique constraint"),
          })
        },
      })

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(sourceCollectionRunRepository.finish).toHaveBeenCalledWith(
        CLAIM,
        { error: "収集に失敗した: duplicate key value violates unique constraint", status: "failed" },
        NOW,
      )
    })

    it("想定外の例外の message は 200 文字で切って書く", async () => {
      const { deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs({
        collect: async () => {
          throw new Error("x".repeat(500))
        },
      })

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(sourceCollectionRunRepository.finish).toHaveBeenCalledWith(
        CLAIM,
        { error: `収集に失敗した: ${"x".repeat(200)}`, status: "failed" },
        NOW,
      )
    })

    it("想定外の例外は error のログを出す", async () => {
      const { deps, options, repo } = createCollectSourceArgs({
        collect: async () => {
          throw new Error("boom")
        },
      })

      await collectSource(repo, deps, options)(buildMessage(10))

      expect(errorMock).toHaveBeenCalled()
    })

    it("記録を running にできない（DB の失敗）ときは throw する（BullMQ のリトライ）", async () => {
      const { deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs()
      sourceCollectionRunRepository.claim.mockRejectedValue(new Error("db is down"))

      await expect(collectSource(repo, deps, options)(buildMessage(10))).rejects.toThrow("db is down")
    })

    it("結果を書けない（DB の失敗）ときは throw する（BullMQ のリトライ）", async () => {
      const { deps, options, repo, sourceCollectionRunRepository } = createCollectSourceArgs()
      sourceCollectionRunRepository.finish.mockRejectedValue(new Error("db is down"))

      await expect(collectSource(repo, deps, options)(buildMessage(10))).rejects.toThrow("db is down")
    })
  })
})
