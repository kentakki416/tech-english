import { logger } from "@repo/logger"
import type { CollectSourceJobData, JobProcessor } from "@repo/queue"

import { GitHubNotFoundError, GitHubRateLimitError } from "../client/github"
import { selectGitHubMinRateLimitRemaining } from "../const/collection"
import type { SourceCollectionOutcome, SourceCollectionRunClaim, SourceCollectionRunRepository } from "../repository"
import type { CollectionRuntime } from "../runtime/collection"
/**
 * service/collection の index は @repo/passage-extractor（jsdom）まで読むので、例外のクラスはファイルを直接読む
 */
import { SourceNotCollectableError } from "../service/collection/errors"

/**
 * 収集できないソースの理由ごとの、記録の失敗の理由（admin にそのまま出す）
 */
const NOT_COLLECTABLE_ERROR_MESSAGES = {
  disabled: "ソースが無効になっていた",
  not_found: "ソースが無かった",
  website: "サイトのソースは収集しない",
} satisfies Record<SourceNotCollectableError["reason"], string>

/**
 * 記録に書く想定外の失敗の理由の長さの上限（admin のカードにそのまま出す。全文は error のログに出す）
 */
const UNEXPECTED_ERROR_REASON_MAX_LENGTH = 200

/**
 * 想定外の例外から、収集の記録に書く失敗の理由を UNEXPECTED_ERROR_REASON_MAX_LENGTH 文字までで取り出す。
 * 包まれた元の例外（cause）があれば、その message を使う
 */
const extractUnexpectedErrorReason = (error: unknown): string => {
  if (!(error instanceof Error)) return String(error).slice(0, UNEXPECTED_ERROR_REASON_MAX_LENGTH)
  /**
   * DB の失敗は Drizzle が包み、message が SQL と値（本文候補の全文）になるので、包まれた元の例外の message を使う
   */
  const reason = "cause" in error && error.cause instanceof Error ? error.cause.message : error.message
  return reason.slice(0, UNEXPECTED_ERROR_REASON_MAX_LENGTH)
}

/**
 * 収集で起きた例外を、記録に書く結果に変える。rate limit は件数 0 の rate_limited、収集できないソース・GitHub に無いものは
 * 理由つきの failed にし、それ以外は error のログを出してから failed にする
 */
const convertCollectionErrorToOutcome = (error: unknown, claim: SourceCollectionRunClaim): SourceCollectionOutcome => {
  if (error instanceof GitHubRateLimitError) return { createdPassageCount: 0, fetchedDocumentCount: 0, status: "rate_limited" }
  if (error instanceof SourceNotCollectableError) return { error: NOT_COLLECTABLE_ERROR_MESSAGES[error.reason], status: "failed" }
  if (error instanceof GitHubNotFoundError) {
    return { error: `GitHub に見つからない（リポジトリ・ブランチ・ファイルが無いか、非公開）: ${error.path}`, status: "failed" }
  }
  logger.error("collectSource: collection failed", error instanceof Error ? error : new Error(String(error)), {
    runId: claim.runId,
    sourceId: claim.sourceId,
  })
  return { error: `収集に失敗した: ${extractUnexpectedErrorReason(error)}`, status: "failed" }
}

/**
 * 確保した記録のソースを収集して、記録に書く結果を返す。収集の失敗は throw せず、failed か rate_limited の結果にする
 */
const collectClaimedSource = async (
  claim: SourceCollectionRunClaim,
  deps: { loadCollectionRuntime: () => Promise<CollectionRuntime>; now: () => Date },
  options: { githubToken: string | undefined; limits: { maxDocuments: number; maxPassages: number } },
): Promise<SourceCollectionOutcome> => {
  try {
    const runtime = await deps.loadCollectionRuntime()
    return await runtime.collectSourceById({
      githubMinRateLimitRemaining: selectGitHubMinRateLimitRemaining(options.githubToken),
      maxDocuments: options.limits.maxDocuments,
      maxPassages: options.limits.maxPassages,
      now: deps.now(),
      sourceId: claim.sourceId,
    })
  } catch (error) {
    /**
     * 失敗は記録に書いてジョブを正常に終え、BullMQ のリトライに回さない。リトライしても同じ失敗を繰り返すだけのため
     */
    return convertCollectionErrorToOutcome(error, claim)
  }
}

/**
 * api が作った収集の記録を running にし、1 ソースを収集して、結果を記録に書く。
 * 記録の読み書き（claim / finish）の失敗だけが throw され、BullMQ のリトライになる。
 *
 * 冪等性: 同じジョブが 2 回動いても、収集は冪等（本文候補は content_hash の unique、commit SHA の記録は楽観ロック）。
 * 結果は claim の時刻をトークンにして書くので、古い実行が新しい結果を上書きしない
 */
export const collectSource = (
  repo: { sourceCollectionRunRepository: SourceCollectionRunRepository },
  deps: { loadCollectionRuntime: () => Promise<CollectionRuntime>; now: () => Date },
  options: { githubToken: string | undefined; limits: { maxDocuments: number; maxPassages: number } },
): JobProcessor<CollectSourceJobData> =>
  async (message) => {
    const claim = await repo.sourceCollectionRunRepository.claim(message.data.runId, deps.now())
    if (!claim) {
      logger.warn("collectSource: run is not claimable", { jobId: message.id, runId: message.data.runId })
      return
    }

    const outcome = await collectClaimedSource(claim, deps, options)
    const isWritten = await repo.sourceCollectionRunRepository.finish(claim, outcome, deps.now())
    if (!isWritten) {
      logger.warn("collectSource: run was taken over; the result is not written", { runId: claim.runId })
      return
    }
    logger.info("collectSource: finished", { ...outcome, runId: claim.runId, sourceId: claim.sourceId })
  }
