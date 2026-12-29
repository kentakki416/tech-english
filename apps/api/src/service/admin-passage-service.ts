import { type Passage, type PassageStatus, type Question, resolveAudioStatus } from "@repo/domain"
import { badRequestError, conflictError, err, notFoundError, ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"

import { decodeAdminPassageCursor, encodeAdminPassageCursor } from "../lib/admin-passage-cursor"
import { type AdminPassageEditInput, buildDraftEditContent } from "../lib/admin-passage-edit"
import { listPublishViolations } from "../lib/passage-publish-check"
import type {
  AdminPassageDetail,
  AdminPassageListItem,
  PassageAudioRepository,
  PassageRepository,
  TransactionRunner,
} from "../repository"

/**
 * cursor は前のページの nextCursor
 */
export type AdminPassageListInput = {
  cursor?: string
  limit: number
  needsAttention?: boolean
  sourceId?: number
  status: PassageStatus
}

/**
 * statusCounts は絞り込みを無視した全体の状態ごとの件数
 */
export type AdminPassageList = {
  hasMore: boolean
  items: AdminPassageListItem[]
  nextCursor: string | null
  statusCounts: Record<PassageStatus, number>
}

export type AdminPassageStatusChange = Pick<Passage, "id" | "status">

export type AdminPassageAttentionResolution = Pick<Passage, "id" | "attentionReasons" | "needsAttention">

/**
 * 生成済みで、公開中でないもの
 */
const REGENERATABLE_STATUSES: PassageStatus[] = ["draft", "rejected", "failed"]

/**
 * 問題の今の設問と、送られた設問の id の集合が同じかを判定する。数が違う・id が重複する・null（追加する設問）がある・今の設問に無い id があれば false
 */
const hasSameQuestionIds = (existing: Question[], requestedIds: (number | null)[]): boolean => {
  const existingIds = new Set(existing.map((question) => question.id))
  return requestedIds.length === existingIds.size
    && new Set(requestedIds).size === requestedIds.length
    && requestedIds.every((id) => id !== null && existingIds.has(id))
}

/**
 * admin の問題の詳細を返す。問題が無ければ 404、状態が allowedStatuses に無ければ 409
 */
const findDetailInStatus = async (
  id: number,
  allowedStatuses: PassageStatus[],
  repo: { passageRepository: PassageRepository },
): Promise<Result<AdminPassageDetail>> => {
  const detail = await repo.passageRepository.findAdminDetail(id)
  if (!detail) {
    logger.debug("AdminPassageService: Passage not found", { id })
    return err(notFoundError("Passage not found"))
  }
  if (!allowedStatuses.includes(detail.passage.status)) {
    logger.debug("AdminPassageService: Passage status does not allow the operation", {
      allowedStatuses,
      id,
      status: detail.passage.status,
    })
    return err(conflictError(`Passage status must be one of: ${allowedStatuses.join(", ")}`))
  }
  return ok(detail)
}

/**
 * admin の問題の一覧の 1 ページ分を、状態・ソース・要確認で絞り込み、cursor で区切って返す。状態ごとの件数（絞り込みなしの全体）も返す。
 * cursor が読めなければ 400
 */
export const getAdminPassageList = async (
  input: AdminPassageListInput,
  repo: { passageRepository: PassageRepository },
): Promise<Result<AdminPassageList>> => {
  const cursor = input.cursor === undefined ? null : decodeAdminPassageCursor(input.cursor)
  if (input.cursor !== undefined && !cursor) return err(badRequestError("Invalid cursor"))

  const [rows, statusCounts] = await Promise.all([
    repo.passageRepository.findAdminList({
      cursor,
      limit: input.limit,
      needsAttention: input.needsAttention,
      sourceId: input.sourceId,
      status: input.status,
    }),
    repo.passageRepository.countByStatus(),
  ])
  /**
   * 余った 1 件があれば次のページがある
   */
  const hasMore = rows.length > input.limit
  const items = rows.slice(0, input.limit)
  const last = items[items.length - 1]
  const nextCursor = hasMore && last
    ? encodeAdminPassageCursor({
      id: last.passage.id,
      needsAttention: last.passage.needsAttention,
      updatedAt: last.passage.updatedAt,
    })
    : null
  return ok({ hasMore, items, nextCursor, statusCounts })
}

/**
 * admin の問題の詳細（問題・設問・用語集・ソース・読み上げの音声・挑戦の件数）を返す。問題が無ければ 404
 */
export const getAdminPassageDetail = async (
  id: number,
  repo: { passageRepository: PassageRepository },
): Promise<Result<AdminPassageDetail>> => {
  const detail = await repo.passageRepository.findAdminDetail(id)
  if (!detail) {
    logger.debug("AdminPassageService: Passage not found", { id })
    return err(notFoundError("Passage not found"))
  }
  return ok(detail)
}

/**
 * 下書きの問題の内容（本文の項目・用語集・設問）を、送られた内容で置き換え、置き換えた後の詳細を返す。
 * 問題が無ければ 404、下書きでない・挑戦がある問題の設問を足す・消すときは 409、内容が不正なら 400
 */
export const updateAdminPassage = async (
  id: number,
  input: AdminPassageEditInput,
  repo: { passageRepository: PassageRepository },
): Promise<Result<AdminPassageDetail>> => {
  const detailResult = await findDetailInStatus(id, ["draft"], repo)
  if (!detailResult.ok) return detailResult
  const detail = detailResult.value

  /**
   * 挑戦がある問題は設問の id の集合を変えられない（過去の回答が指す設問を消さないため。数の変更・削除・追加はすべて 409）
   */
  if (detail.attemptCount > 0 && !hasSameQuestionIds(detail.questions, input.questions.map((question) => question.id))) {
    logger.debug("AdminPassageService: Questions of an attempted passage cannot be added or removed", {
      attemptCount: detail.attemptCount,
      id,
    })
    return err(conflictError("Questions of an attempted passage cannot be added or removed"))
  }

  const draftContentResult = buildDraftEditContent(detail, input)
  if (!draftContentResult.ok) {
    logger.debug("AdminPassageService: Invalid draft content", { codes: draftContentResult.details.map((detail) => detail.code), id })
    return err(badRequestError("Invalid draft content", draftContentResult.details))
  }

  if (!await repo.passageRepository.updateDraftContent(id, draftContentResult.content)) {
    logger.debug("AdminPassageService: Passage is no longer a draft", { id })
    return err(conflictError("Passage is no longer a draft"))
  }
  logger.info("AdminPassageService: Draft updated", { id })

  const updatedDetail = await repo.passageRepository.findAdminDetail(id)
  if (!updatedDetail) return err(notFoundError("Passage not found"))
  return ok(updatedDetail)
}

/**
 * 下書きの問題を公開する（公開日時・確認日時を now にする）。読み上げの音声が failed なら pending に戻す。
 * 問題が無ければ 404、下書きでない・同時に状態が変わったときは 409、公開の条件を満たさなければ 400
 */
export const publishAdminPassage = async (
  id: number,
  repo: {
    passageAudioRepository: PassageAudioRepository
    passageRepository: PassageRepository
    transactionRunner: TransactionRunner
  },
  deps: { now: Date },
): Promise<Result<AdminPassageStatusChange>> => {
  const detailResult = await findDetailInStatus(id, ["draft"], { passageRepository: repo.passageRepository })
  if (!detailResult.ok) return detailResult

  const violations = listPublishViolations(detailResult.value)
  if (violations.length > 0) {
    logger.debug("AdminPassageService: Passage does not meet the publish conditions", {
      codes: violations.map((violation) => violation.code),
      id,
    })
    return err(badRequestError("Passage does not meet the publish conditions", violations))
  }

  const publishResult = await repo.transactionRunner.run(async (tx) => {
    if (!await repo.passageRepository.transitionStatus(id, { from: ["draft"], publishedAt: deps.now, reviewedAt: deps.now, to: "published" }, tx)) {
      return { isAudioReset: false, isPublished: false }
    }
    /**
     * 読み上げの音声が failed なら、同じトランザクションで pending に戻す。
     * 本文を直して再公開したのに failed のまま作り直されない、ということが無いように
     */
    return { isAudioReset: await repo.passageAudioRepository.resetFailed(id, tx), isPublished: true }
  })
  if (!publishResult.isPublished) {
    logger.debug("AdminPassageService: Passage status changed during publish", { id })
    return err(conflictError("Passage status changed"))
  }
  logger.info("AdminPassageService: Passage published", { id, isAudioReset: publishResult.isAudioReset })
  return ok({ id, status: "published" })
}

/**
 * 下書きの問題を却下し、却下の理由と確認日時（now）を書く。問題が無ければ 404、下書きでない・同時に状態が変わったときは 409
 */
export const rejectAdminPassage = async (
  id: number,
  reason: string,
  repo: { passageRepository: PassageRepository },
  deps: { now: Date },
): Promise<Result<AdminPassageStatusChange>> => {
  const detailResult = await findDetailInStatus(id, ["draft"], repo)
  if (!detailResult.ok) return detailResult

  if (!await repo.passageRepository.transitionStatus(id, { from: ["draft"], rejectReason: reason, reviewedAt: deps.now, to: "rejected" })) {
    logger.debug("AdminPassageService: Passage status changed during reject", { id })
    return err(conflictError("Passage status changed"))
  }
  logger.info("AdminPassageService: Passage rejected", { id })
  return ok({ id, status: "rejected" })
}

/**
 * 公開中の問題を下書きに戻す。published_at は残す。問題が無ければ 404、公開中でない・同時に状態が変わったときは 409
 */
export const unpublishAdminPassage = async (
  id: number,
  repo: { passageRepository: PassageRepository },
): Promise<Result<AdminPassageStatusChange>> => {
  const detailResult = await findDetailInStatus(id, ["published"], repo)
  if (!detailResult.ok) return detailResult

  if (!await repo.passageRepository.transitionStatus(id, { from: ["published"], to: "draft" })) {
    logger.debug("AdminPassageService: Passage status changed during unpublish", { id })
    return err(conflictError("Passage status changed"))
  }
  logger.info("AdminPassageService: Passage unpublished", { id })
  return ok({ id, status: "draft" })
}

/**
 * 公開中でない生成済みの問題（下書き・却下・生成の失敗）の生成した内容を消して、生成待ち（collected）に戻す。
 * 問題が無ければ 404、状態が合わない・挑戦がある・同時に状態が変わったときは 409
 */
export const regenerateAdminPassage = async (
  id: number,
  repo: { passageRepository: PassageRepository },
): Promise<Result<AdminPassageStatusChange>> => {
  const detailResult = await findDetailInStatus(id, REGENERATABLE_STATUSES, repo)
  if (!detailResult.ok) return detailResult

  if (detailResult.value.attemptCount > 0) {
    logger.debug("AdminPassageService: Attempted passage cannot be regenerated", { attemptCount: detailResult.value.attemptCount, id })
    return err(conflictError("Attempted passage cannot be regenerated"))
  }

  if (!await repo.passageRepository.resetForRegeneration(id, REGENERATABLE_STATUSES)) {
    logger.debug("AdminPassageService: Passage changed during regenerate", { id })
    return err(conflictError("Passage status changed or an attempt was started"))
  }
  logger.info("AdminPassageService: Passage reset for regeneration", { id })
  return ok({ id, status: "collected" })
}

/**
 * 問題の却下を取り消し、戻した状態（設問があれば draft、無ければ collected）を返す。挑戦があっても取り消せる（設問は消さない）。
 * 問題が無ければ 404、却下されていない・同時に状態が変わったときは 409
 */
export const restoreAdminPassage = async (
  id: number,
  repo: { passageRepository: PassageRepository },
): Promise<Result<AdminPassageStatusChange>> => {
  const detailResult = await findDetailInStatus(id, ["rejected"], repo)
  if (!detailResult.ok) return detailResult

  const status = await repo.passageRepository.restoreRejected(id)
  if (status === null) {
    logger.debug("AdminPassageService: Passage status changed during restore", { id })
    return err(conflictError("Passage status changed"))
  }
  logger.info("AdminPassageService: Rejected passage restored", { id, status })
  return ok({ id, status })
}

/**
 * 問題の要確認の印を外し、一覧の要確認の先頭から外す。状態は問わず、もう外れていても 200。問題が無ければ 404
 */
export const resolveAdminPassageAttention = async (
  id: number,
  repo: { passageRepository: PassageRepository },
): Promise<Result<AdminPassageAttentionResolution>> => {
  if (!await repo.passageRepository.clearAttention(id)) {
    logger.debug("AdminPassageService: Passage not found", { id })
    return err(notFoundError("Passage not found"))
  }
  logger.info("AdminPassageService: Passage attention resolved", { id })
  return ok({ id, attentionReasons: [], needsAttention: false })
}

/**
 * 作成に失敗した（failed の）読み上げの音声を pending に戻し、生成タスクの次の実行で作り直させる。
 * 問題が無ければ 404、音声の行が無い・failed でない（pending・generating・ready）・同時に状態が変わったときは 409
 */
export const retryAdminPassageAudio = async (
  id: number,
  repo: { passageAudioRepository: PassageAudioRepository },
): Promise<Result<{ passageId: number; status: "pending" }>> => {
  const passageAudio = await repo.passageAudioRepository.findByPassageId(id)
  if (!passageAudio) {
    logger.debug("AdminPassageService: Passage not found", { id })
    return err(notFoundError("Passage not found"))
  }
  if (passageAudio.audio?.status !== "failed") {
    logger.debug("AdminPassageService: Passage audio is not failed", { id, status: passageAudio.audio?.status ?? null })
    return err(conflictError("Passage audio can be retried only when it has failed"))
  }

  if (!await repo.passageAudioRepository.resetFailed(id)) {
    logger.debug("AdminPassageService: Passage audio changed during retry", { id })
    return err(conflictError("Passage audio status changed"))
  }
  logger.info("AdminPassageService: Passage audio reset for retry", { id })
  return ok({ passageId: id, status: "pending" })
}

/**
 * 読み上げの音声の作り直しを依頼する。表示上 ready（作成済み）のときだけ regenerate_requested_at を入れる。
 * 生成タスクは次の実行で、本文の hash が同じでも Polly で作り直す（作り直す間も前の音声を返し続ける）。
 * 問題が無ければ 404、音声の行が無い・ready でない（pending・generating・failed、非公開に戻した・公開し直した後の確認待ち）・同時に状態が変わったときは 409
 */
export const regenerateAdminPassageAudio = async (
  id: number,
  repo: { passageAudioRepository: PassageAudioRepository },
  deps: { now: Date },
): Promise<Result<{ passageId: number; regenerateRequestedAt: Date }>> => {
  const passageAudio = await repo.passageAudioRepository.findByPassageId(id)
  if (!passageAudio) {
    logger.debug("AdminPassageService: Passage not found", { id })
    return err(notFoundError("Passage not found"))
  }
  const audioStatus = resolveAudioStatus(passageAudio.audio, passageAudio.passage)
  if (audioStatus !== "ready") {
    logger.debug("AdminPassageService: Passage audio is not ready", { id, status: audioStatus })
    return err(conflictError("Passage audio can be regenerated only when it is ready"))
  }

  if (!await repo.passageAudioRepository.requestRegeneration(id, deps.now)) {
    logger.debug("AdminPassageService: Passage audio changed during regenerate", { id })
    return err(conflictError("Passage audio status changed"))
  }
  logger.info("AdminPassageService: Passage audio regeneration requested", { id })
  return ok({ passageId: id, regenerateRequestedAt: deps.now })
}
