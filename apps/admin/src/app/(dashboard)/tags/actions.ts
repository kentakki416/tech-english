"use server"

import "server-only"

import { revalidatePath } from "next/cache"
import { unstable_rethrow } from "next/navigation"

import { createTagRequestSchema, deleteTagPathParamSchema, updateTagPathParamSchema, updateTagRequestSchema } from "@repo/api-schema"

import { tagApi } from "@/features/tag/tag.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * errors はリクエストのフィールド名ごと
 */
export type TagActionResult =
  | { ok: true }
  | { errors?: Record<string, string[] | undefined>, message?: string, ok: false }

const DUPLICATE_MESSAGE = "同じ名前のタグがあります（大文字・小文字は区別しません）。"

const NOT_FOUND_MESSAGE = "このタグは見つかりませんでした。画面を再読み込みしてください。"

const NAME_ERROR = "名前は 1〜30 文字で、カンマを含めずに入力してください。"

/**
 * タグの API の失敗を、画面に出す結果にする。409 は名前の欄の重複のエラー、404 は削除済みの文言、それ以外はログに出して fallbackMessage にする
 */
const convertApiErrorToResult = (error: unknown, fallbackMessage: string): TagActionResult => {
  if (error instanceof ApiClientError && error.status === 409) return { errors: { name: [DUPLICATE_MESSAGE] }, ok: false }
  if (error instanceof ApiClientError && error.status === 404) return { message: NOT_FOUND_MESSAGE, ok: false }
  console.error("Tag request failed", error)
  return { message: fallbackMessage, ok: false }
}

/**
 * タグ一覧と、ソースの画面（一覧・登録・編集）のキャッシュを捨て、次に開いたときに取り直させる
 */
const revalidateTagPaths = () => {
  revalidatePath("/tags")
  /**
   * タグの名前・色はソースの一覧・登録・編集にも出るので、ソースの画面もまとめて作り直す
   */
  revalidatePath("/sources", "layout")
}

/**
 * タグを追加し、結果を返す。color が null（「自動」）なら送らず、api に割り当てさせる。名前が不正なら名前の欄のエラーを返す
 */
export const createTagAction = async (input: { color: string | null, name: string }): Promise<TagActionResult> => {
  /**
   * Server Action の引数はブラウザから届くので、形が不正でも例外にせず検証エラーにする
   */
  const isObject = typeof input === "object" && input !== null
  const parsedInput = createTagRequestSchema.safeParse(isObject && input.color === null ? { name: input.name } : input)
  if (!parsedInput.success) return { errors: { name: [NAME_ERROR] }, ok: false }

  try {
    await tagApi.create(parsedInput.data)
  } catch (error) {
    unstable_rethrow(error)
    return convertApiErrorToResult(error, "追加に失敗しました。時間をおいて再度お試しください。")
  }
  revalidateTagPaths()
  return { ok: true }
}

/**
 * タグの名前と色を更新し、結果を返す。id が不正なら見つからない文言、名前が不正なら名前の欄のエラーを返す
 */
export const updateTagAction = async (id: number, input: { color: string, name: string }): Promise<TagActionResult> => {
  /**
   * Server Action の引数はブラウザから届くので、id も検証する
   */
  const parsedPathParams = updateTagPathParamSchema.safeParse({ id })
  if (!parsedPathParams.success) return { message: NOT_FOUND_MESSAGE, ok: false }
  const parsedInput = updateTagRequestSchema.safeParse(input)
  if (!parsedInput.success) return { errors: { name: [NAME_ERROR] }, ok: false }

  try {
    await tagApi.update(parsedPathParams.data.id, parsedInput.data)
  } catch (error) {
    unstable_rethrow(error)
    return convertApiErrorToResult(error, "保存に失敗しました。時間をおいて再度お試しください。")
  }
  revalidateTagPaths()
  return { ok: true }
}

/**
 * タグを削除し、結果を返す。紐付いたソースからも外れる（api の ON DELETE CASCADE）。id が不正なら見つからない文言を返す
 */
export const deleteTagAction = async (id: number): Promise<TagActionResult> => {
  const parsedPathParams = deleteTagPathParamSchema.safeParse({ id })
  if (!parsedPathParams.success) return { message: NOT_FOUND_MESSAGE, ok: false }

  try {
    await tagApi.delete(parsedPathParams.data.id)
  } catch (error) {
    unstable_rethrow(error)
    return convertApiErrorToResult(error, "削除に失敗しました。時間をおいて再度お試しください。")
  }
  revalidateTagPaths()
  return { ok: true }
}
