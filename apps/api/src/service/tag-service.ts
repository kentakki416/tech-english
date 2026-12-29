import { selectTagColor, type Tag, type TagColor } from "@repo/domain"
import { conflictError, err, notFoundError, ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"

import { TagInput, TagRepository, TagWithSourceCount } from "../repository"

const DUPLICATE_TAG_MESSAGE = "Tag already exists"

/**
 * color が null なら自動で割り当てる
 */
export type CreateTagInput = { color: TagColor | null; name: string }

/**
 * タグの全件を、付けているソースの数と一緒に、名前の順（大文字・小文字を区別しない）で返す
 */
export const getTags = async (repo: { tagRepository: TagRepository }): Promise<Result<TagWithSourceCount[]>> =>
  ok(await repo.tagRepository.findAll())

/**
 * タグを作って返す。色が指定されていなければ、今あるタグの色から selectTagColor で選ぶ。
 * 同じ名前（大文字・小文字だけが違うものを含む）のタグがあれば 409
 */
export const createTag = async (
  input: CreateTagInput,
  repo: { tagRepository: TagRepository },
): Promise<Result<Tag>> => {
  /**
   * 2 つのリクエストが同時に来ると同じ色になりうるが、色は識別に使わないので許す（ロックは取らない）
   */
  const color = input.color ?? selectTagColor(await repo.tagRepository.findColors())
  /**
   * 重複の事前の検査はしない。lower(name) の unique index が同時のリクエストも含めて止める
   */
  const result = await repo.tagRepository.create({ color, name: input.name })
  if (result.kind === "duplicate") {
    logger.debug("TagService: Tag already exists")
    return err(conflictError(DUPLICATE_TAG_MESSAGE))
  }
  logger.info("TagService: Tag created", { color, id: result.tag.id })
  return ok(result.tag)
}

/**
 * タグの名前と色を変えて、変えた後のタグを返す。名前の変更は、このタグを付けたすべてのソースに反映される。
 * タグが無ければ 404、同じ名前（大文字・小文字だけが違うものを含む）のタグがほかにあれば 409
 */
export const updateTag = async (
  id: number,
  input: TagInput,
  repo: { tagRepository: TagRepository },
): Promise<Result<Tag>> => {
  const result = await repo.tagRepository.update(id, input)
  if (result.kind === "not_found") {
    logger.debug("TagService: Tag not found for update", { id })
    return err(notFoundError("Tag not found"))
  }
  if (result.kind === "duplicate") {
    logger.debug("TagService: Tag already exists", { id })
    return err(conflictError(DUPLICATE_TAG_MESSAGE))
  }
  logger.info("TagService: Tag updated", { id })
  return ok(result.tag)
}

/**
 * タグを削除する。付けていたソースからも外れる（source_tags の CASCADE）。タグが無ければ 404
 */
export const deleteTag = async (
  id: number,
  repo: { tagRepository: TagRepository },
): Promise<Result<{ deleted: true }>> => {
  if (!(await repo.tagRepository.delete(id))) {
    logger.debug("TagService: Tag not found for deletion", { id })
    return err(notFoundError("Tag not found"))
  }
  logger.info("TagService: Tag deleted", { id })
  return ok({ deleted: true })
}
