import "server-only"

import { cache } from "react"

import type { GetUserResponse } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"
import { redirectIfSessionRejected } from "@/libs/session"

/**
 * ログインしている利用者（自分自身）を api から取得する。api が期限内の access token を 401 で拒んだら、ログイン画面へ移す。
 * React の cache で包み、同じリクエストの中で何度呼んでも api には 1 回だけ取りに行く
 */
export const getUser = cache(async (): Promise<GetUserResponse> =>
  apiClient.get<GetUserResponse>("/api/user").catch(redirectIfSessionRejected))
