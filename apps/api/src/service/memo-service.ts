import { Memo } from "@repo/domain"
import { err, createNotFoundError, ok, Result } from "@repo/errors"
import type { EventTracker } from "@repo/events"
import { logger } from "@repo/logger"

import { CreateMemoInput, MemoRepository, UpdateMemoInput } from "../repository"

type MemoRepo = { memoRepository: MemoRepository }

/**
 * 操作が成功したときだけ記録する。失敗を記録したいときは別のイベントにする
 * （成功イベントに成否フラグを混ぜると、集計で成功と失敗を取り違える）
 */
type EventDeps = { eventTracker: EventTracker; userId: number | undefined }

/**
 * メモの操作のイベントを、ログインしているユーザー（deps.userId がある）のときだけ送る
 */
const trackIfSignedIn = (
  deps: EventDeps,
  event: { name: "memo_created" | "memo_deleted" | "memo_updated"; memoId: number },
): void => {
  /**
   * 匿名ユーザーは追跡しない方針なので、未ログインなら記録しない
   */
  if (deps.userId === undefined) return
  deps.eventTracker.track({
    name: event.name,
    properties: { memo_id: event.memoId },
    source: "api",
    userId: deps.userId,
  })
}

/**
 * メモを全件、作った日時の新しい順に返す
 */
export const getAllMemos = async (
  repo: MemoRepo
): Promise<Result<Memo[]>> => {
  logger.debug("MemoService: Fetching all memos")
  const memos = await repo.memoRepository.findAll()
  logger.debug("MemoService: Memos fetched", { count: memos.length })
  return ok(memos)
}

/**
 * id のメモを返す。無ければ 404
 */
export const getMemoById = async (
  id: number,
  repo: MemoRepo
): Promise<Result<Memo>> => {
  logger.debug("MemoService: Fetching memo by ID", { id })
  const memo = await repo.memoRepository.findById(id)
  if (!memo) {
    logger.debug("MemoService: Memo not found", { id })
    return err(createNotFoundError("Memo not found"))
  }
  return ok(memo)
}

/**
 * メモを作って返し、ログインしていれば memo_created を送る
 */
export const createMemo = async (
  data: CreateMemoInput,
  repo: MemoRepo,
  deps: EventDeps
): Promise<Result<Memo>> => {
  logger.debug("MemoService: Creating memo", { title: data.title })
  const memo = await repo.memoRepository.create(data)
  logger.debug("MemoService: Memo created", { id: memo.id })

  trackIfSignedIn(deps, { memoId: memo.id, name: "memo_created" })

  return ok(memo)
}

/**
 * id のメモのタイトルと本文を書き換えて返し、ログインしていれば memo_updated を送る。無ければ 404
 */
export const updateMemo = async (
  id: number,
  data: UpdateMemoInput,
  repo: MemoRepo,
  deps: EventDeps
): Promise<Result<Memo>> => {
  logger.debug("MemoService: Updating memo", { id })
  const existing = await repo.memoRepository.findById(id)
  if (!existing) {
    logger.debug("MemoService: Memo not found for update", { id })
    return err(createNotFoundError("Memo not found"))
  }
  const memo = await repo.memoRepository.update(id, data)
  logger.debug("MemoService: Memo updated", { id: memo.id })

  trackIfSignedIn(deps, { memoId: memo.id, name: "memo_updated" })

  return ok(memo)
}

/**
 * id のメモを物理削除し、ログインしていれば memo_deleted を送る。無ければ 404
 */
export const deleteMemo = async (
  id: number,
  repo: MemoRepo,
  deps: EventDeps
): Promise<Result<{ deleted: true }>> => {
  logger.debug("MemoService: Deleting memo", { id })
  const existing = await repo.memoRepository.findById(id)
  if (!existing) {
    logger.debug("MemoService: Memo not found for deletion", { id })
    return err(createNotFoundError("Memo not found"))
  }
  await repo.memoRepository.deleteById(id)
  logger.debug("MemoService: Memo deleted", { id })

  /**
   * 物理削除なので DB からは復元できない。ここで記録しないと永久に失われる
   */
  trackIfSignedIn(deps, { memoId: id, name: "memo_deleted" })

  return ok({ deleted: true })
}
