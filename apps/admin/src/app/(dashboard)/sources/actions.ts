"use server"

import "server-only"

import { revalidatePath } from "next/cache"
import { redirect, unstable_rethrow } from "next/navigation"

import {
  createSourceCollectionRunPathParamSchema,
  createSourceRequestSchema,
  deleteSourcePathParamSchema,
  errorResponseSchema,
  updateSourceRequestSchema,
} from "@repo/api-schema"

import { sourceApi } from "@/features/source/source.api"
import { convertFormDataToSourceRequest } from "@/features/source/source.form"
import type { SourceCollectionRequestFailureReason, SourceDeleteFailureReason } from "@/features/source/source.labels"
import { SOURCE_CREATE_PATHS, SOURCE_LIST_PATHS } from "@/features/source/source.paths"
import { ApiClientError } from "@/libs/api-client"

/**
 * errors はリクエストのフィールド名（snake_case）ごと
 */
export type SourceFormState = {
  errors?: Record<string, string[] | undefined>
  message?: string
}

const DUPLICATE_MESSAGE = "同じリポジトリ・サイトがすでに登録されています。"

const MISSING_TAG_MESSAGE = "選んだタグのうち、削除されたものがあります。画面を再読み込みしてタグを選び直してください。"

/**
 * API の 400 が、存在しないタグの id（tag_ids）によるものか。details の path で見分ける（api が path: ["tag_ids"] を付ける）
 */
const isMissingTagError = (error: ApiClientError): boolean => {
  const parsedErrorBody = errorResponseSchema.safeParse(error.body)
  return parsedErrorBody.success && (parsedErrorBody.data.details ?? []).some((detail) => detail.path[0] === "tag_ids")
}

/**
 * ソースの登録・更新の API の失敗を、フォームの状態にする。409 は重複の文言、400（存在しないタグ）はタグの欄のエラー、
 * それ以外はログに出して fallbackMessage にする。存在しないタグのときは、ピッカーの tags が古いので revalidatePaths の画面を作り直させる
 */
const convertApiErrorToFormState = (error: unknown, fallbackMessage: string, revalidatePaths: string[]): SourceFormState => {
  if (error instanceof ApiClientError && error.status === 409) return { message: DUPLICATE_MESSAGE }
  if (error instanceof ApiClientError && error.status === 400 && isMissingTagError(error)) {
    revalidatePaths.forEach((path) => revalidatePath(path))
    return { errors: { tag_ids: [MISSING_TAG_MESSAGE] } }
  }
  console.error("Source request failed", error)
  return { message: fallbackMessage }
}

/**
 * 登録のフォームの内容でソースを登録し、登録したソースの編集画面へ移る。入力の誤りと API の失敗はフォームの状態で返す
 */
export const createSourceAction = async (
  _prev: SourceFormState,
  formData: FormData,
): Promise<SourceFormState> => {
  const parsedRequest = createSourceRequestSchema.safeParse(convertFormDataToSourceRequest(formData))
  if (!parsedRequest.success) return { errors: parsedRequest.error.flatten().fieldErrors }

  let id: number
  try {
    id = (await sourceApi.create(parsedRequest.data)).id
  } catch (error) {
    unstable_rethrow(error)
    return convertApiErrorToFormState(error, "登録に失敗しました。時間をおいて再度お試しください。", Object.values(SOURCE_CREATE_PATHS))
  }

  revalidatePath("/sources")
  /**
   * 登録の後に今すぐ収集を押せるよう、編集画面へ移る。
   * redirect は NEXT_REDIRECT という例外で実現されるため、try-catch の外に書く
   */
  redirect(`/sources/${id}`)
}

/**
 * 編集のフォームの内容でソースの設定を更新し、そのソースの取得方法の一覧へ移る。ソースが無ければ（404）見つからない文言、
 * 入力の誤りとほかの API の失敗はフォームの状態で返す
 */
export const updateSourceAction = async (
  id: number,
  _prev: SourceFormState,
  formData: FormData,
): Promise<SourceFormState> => {
  const parsedRequest = updateSourceRequestSchema.safeParse(convertFormDataToSourceRequest(formData))
  if (!parsedRequest.success) return { errors: parsedRequest.error.flatten().fieldErrors }

  try {
    await sourceApi.update(id, parsedRequest.data)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiClientError && error.status === 404) return { message: "このソースは見つかりませんでした。" }
    return convertApiErrorToFormState(error, "保存に失敗しました。時間をおいて再度お試しください。", [`/sources/${id}`])
  }

  revalidatePath("/sources")
  revalidatePath(`/sources/${id}`)
  redirect(SOURCE_LIST_PATHS[parsedRequest.data.fetch_type])
}

export type SourceCollectionRequestResult = { ok: false, reason: SourceCollectionRequestFailureReason } | { ok: true }

/**
 * 今すぐ収集の依頼の API の失敗を、画面に出す理由にする。409 は running、400 は disabled、404 は unavailable、それ以外は failed
 */
const convertCollectionRequestErrorToReason = (error: ApiClientError): SourceCollectionRequestFailureReason => {
  if (error.status === 409) return "running"
  if (error.status === 400) return "disabled"
  /**
   * 404 はこの環境に今すぐ収集のルートが無い（api の SOURCE_COLLECTION_TYPE=none）ときとして扱う。
   * 開いている間にソースが消されたときも 404 になるが、読み直しで編集画面が notFound になるので、この理由は画面に出ない
   */
  if (error.status === 404) return "unavailable"
  return "failed"
}

/**
 * ソースの今すぐ収集を依頼し、結果を返す。依頼が通ったらソースの一覧と編集画面を、通らなかったときも編集画面を読み直させる。redirect はしない
 */
export const requestSourceCollectionAction = async (sourceId: number): Promise<SourceCollectionRequestResult> => {
  /**
   * 引数はブラウザから届くので、API と同じスキーマで検証してからパスに使う
   */
  const parsedPathParams = createSourceCollectionRunPathParamSchema.safeParse({ id: sourceId })
  if (!parsedPathParams.success) return { ok: false, reason: "failed" }
  const { id } = parsedPathParams.data

  try {
    await sourceApi.requestCollection(id)
  } catch (error) {
    unstable_rethrow(error)
    if (!(error instanceof ApiClientError)) throw error
    /**
     * 通らなかったときも読み直す（409 は別の管理者が先に押したので、最新の記録が収集中で返り、画面が収集中と読み直しに切り替わる）
     */
    revalidatePath(`/sources/${id}`)
    return { ok: false, reason: convertCollectionRequestErrorToReason(error) }
  }
  /**
   * 収集は worker が裏で行うので、依頼が通ったら一覧を読み直して「収集中」を出す。
   * ここでは redirect しない（redirect はブラウザ側で例外になり、呼び出し元の失敗の扱いに入るので、遷移は呼び出し元が行う）
   */
  revalidatePath("/sources")
  revalidatePath(`/sources/${id}`)
  return { ok: true }
}

export type SourceDeleteResult = { ok: false, reason: SourceDeleteFailureReason } | { ok: true }

/**
 * ソースの削除の API の失敗を、画面に出す理由にする。409（収集中）は collecting、404 は not_found、それ以外は failed
 */
const convertDeleteErrorToReason = (error: ApiClientError): SourceDeleteFailureReason => {
  if (error.status === 409) return "collecting"
  if (error.status === 404) return "not_found"
  return "failed"
}

/**
 * ソースを削除し、結果を返す。削除できたらソース・タグ・問題の画面を作り直させ、できなかったときもソースの一覧を読み直させる
 */
export const deleteSourceAction = async (sourceId: number): Promise<SourceDeleteResult> => {
  const parsedPathParams = deleteSourcePathParamSchema.safeParse({ id: sourceId })
  if (!parsedPathParams.success) return { ok: false, reason: "failed" }

  try {
    await sourceApi.delete(parsedPathParams.data.id)
  } catch (error) {
    unstable_rethrow(error)
    if (!(error instanceof ApiClientError)) throw error
    /**
     * 409・404 は一覧のデータが古いので、削除できなかったときも読み直す
     */
    revalidatePath("/sources")
    return { ok: false, reason: convertDeleteErrorToReason(error) }
  }
  revalidatePath("/sources", "layout")
  /**
   * タグのソースの件数と問題の一覧も変わるので、その画面も作り直す
   */
  revalidatePath("/tags")
  revalidatePath("/passages")
  return { ok: true }
}
