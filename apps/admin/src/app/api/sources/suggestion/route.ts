import "server-only"

import { type NextRequest, NextResponse } from "next/server"

import { errorResponseSchema, sourceSuggestionErrorCodeSchema, suggestSourceQueryStringSchema } from "@repo/api-schema"

import { sourceApi } from "@/features/source/source.api"
import type { SourceSuggestionFailureReason } from "@/features/source/source.labels"
import { ApiClientError } from "@/libs/api-client"

/**
 * 登録の初期値の API の 400 を、読み込めなかった理由にする。details[0].code が既知の理由ならそれを、読めなければ URL の形の誤り（invalid_url）を返す
 */
const convertApiErrorToFailureReason = (error: ApiClientError): SourceSuggestionFailureReason => {
  const parsedErrorBody = errorResponseSchema.safeParse(error.body)
  const parsedErrorCode = sourceSuggestionErrorCodeSchema.safeParse(parsedErrorBody.success ? parsedErrorBody.data.details?.[0]?.code : undefined)
  return parsedErrorCode.success ? parsedErrorCode.data : "invalid_url"
}

/**
 * 読み込めなかった理由（reason）を JSON にした、status の応答を返す
 */
const respondFailure = (reason: SourceSuggestionFailureReason, status: number) => NextResponse.json({ reason }, { status })

/**
 * 登録の画面の取得方法と URL（`?fetch_type=&url=`）から、api の登録の初期値を取って JSON で返す。
 * 失敗は読み込めなかった理由（reason）と status で返す（URL の形の誤りと api の 400 は 400、サインインの期限切れは 401、そのほかは 502）
 */
export const GET = async (request: NextRequest) => {
  /**
   * GET 相当なので Server Action ではなく Route Handler にする。ブラウザから api を直接呼ばないための中継。
   * 失敗は理由（reason）だけを返し、文言はフォームが決める
   */
  const { searchParams } = request.nextUrl
  const parsedQuery = suggestSourceQueryStringSchema.safeParse({ fetch_type: searchParams.get("fetch_type"), url: searchParams.get("url") })
  if (!parsedQuery.success) return respondFailure("invalid_url", 400)

  try {
    return NextResponse.json(await sourceApi.suggest(parsedQuery.data))
  } catch (error) {
    /**
     * フォームの入力を消さないよう、ここではサインイン画面に移さない
     */
    if (error instanceof ApiClientError && error.status === 401) return respondFailure("unauthorized", 401)
    if (error instanceof ApiClientError && error.status === 400) return respondFailure(convertApiErrorToFailureReason(error), 400)
    /**
     * GitHub の rate limit や通信障害。原因の詳細（api のエラーボディ）はブラウザに返さない
     */
    console.error("Source suggestion failed", error)
    return respondFailure("failed", 502)
  }
}
