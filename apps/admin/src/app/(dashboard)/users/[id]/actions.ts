"use server"

import "server-only"

import { unstable_rethrow } from "next/navigation"

import {
  getAdminUserAttemptsPathParamSchema,
  getAdminUserAttemptsQueryStringSchema,
  type GetAdminUserAttemptsResponse,
} from "@repo/api-schema"

import { USER_ATTEMPTS_PAGE_SIZE, userApi } from "@/features/user/user.api"

/**
 * 学習履歴の続きを読めなかった理由。not_found は引数が不正かユーザーが居ない（退会した）ときで押し直しても直らず、unavailable は API の一時的な失敗で押し直せば直りうる
 */
export type LoadMoreUserAttemptsFailureReason = "not_found" | "unavailable"

export type LoadMoreUserAttemptsResult = { ok: false, reason: LoadMoreUserAttemptsFailureReason } | { ok: true, page: GetAdminUserAttemptsResponse }

/**
 * ユーザーの学習履歴の続き（cursor の続きから USER_ATTEMPTS_PAGE_SIZE 件）を読んで返す。引数が不正かユーザーが居なければ not_found、
 * API の一時的な失敗は throw せずにログに出して unavailable を返す
 */
export const loadMoreUserAttemptsAction = async (userId: number, cursor: number): Promise<LoadMoreUserAttemptsResult> => {
  // 引数はブラウザから届くので、API と同じスキーマで検証する
  const parsedPathParams = getAdminUserAttemptsPathParamSchema.safeParse({ id: userId })
  const parsedQuery = getAdminUserAttemptsQueryStringSchema.safeParse({ cursor })
  if (!parsedPathParams.success || !parsedQuery.success || parsedQuery.data.cursor === undefined) return { ok: false, reason: "not_found" }
  try {
    const attemptsPage = await userApi.getAttempts(parsedPathParams.data.id, { cursor: parsedQuery.data.cursor, limit: USER_ATTEMPTS_PAGE_SIZE })
    return attemptsPage === null ? { ok: false, reason: "not_found" } : { ok: true, page: attemptsPage }
  } catch (error) {
    unstable_rethrow(error)
    console.error("Loading user attempts failed", error)
    return { ok: false, reason: "unavailable" }
  }
}
