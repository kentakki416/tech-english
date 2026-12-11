import "server-only"

import { redirect } from "next/navigation"

import { env } from "../env"

import { getAccessToken } from "./auth"

const API_BASE_URL = env.API_URL

const SIGN_OUT_PATH = "/api/auth/signout"

/**
 * api が 2xx 以外を返したときのエラー（401 は onUnauthorized が "throw" のときだけ）。HTTP の status と、api が返したエラーのボディ（JSON として読めなければ undefined）を持つ
 */
export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly body?: unknown,
  ) {
    super(`API error: ${status}`)
    this.name = "ApiClientError"
  }
}

type RequestOptions = {
  /**
   * `"throw"` は、ブラウザの fetch から呼ばれる Route Handler のためにある。redirect すると fetch が
   * サインイン画面の HTML を受け取るので、401 を ApiClientError で投げ、Route Handler が 401 を返せるようにする
   */
  onUnauthorized?: "signOut" | "throw"
}

/**
 * api へのリクエストのヘッダーを作る。cookie に admin の access token があれば `Authorization: Bearer` を、
 * ボディを送るときは `Content-Type: application/json` を付ける
 */
const buildHeaders = async (hasBody: boolean): Promise<HeadersInit> => {
  const token = await getAccessToken()
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(hasBody ? { "Content-Type": "application/json" } : {}),
  }
}

/**
 * api の 2xx 以外の応答を、status とボディ（JSON として読めたとき）を持つ ApiClientError にして投げる
 */
const throwApiError = async (res: Response): Promise<never> => {
  const body = await res.json().catch(() => undefined)
  throw new ApiClientError(res.status, body)
}

/**
 * api の path に method でリクエストを送り、2xx の応答を返す。body があれば JSON にして送り、cookie の access token を付ける。
 * 401 は既定では /api/auth/signout に redirect し（`onUnauthorized: "throw"` なら ApiClientError を投げる）、ほかの 2xx 以外は ApiClientError を投げる
 */
const requestApi = async (path: string, method: string, body?: unknown, options: RequestOptions = {}): Promise<Response> => {
  const hasBody = body !== undefined
  /**
   * access token の更新（refresh）はここではしない。Server Component の中では cookie を書けないので、proxy が画面の描画の前に済ませている
   */
  const res = await fetch(`${API_BASE_URL}${path}`, {
    body: hasBody ? JSON.stringify(body) : undefined,
    headers: await buildHeaders(hasBody),
    method,
  })
  /**
   * 401（JWT の鍵を作り直した後に、期限内の古い access token で呼んだときなど）は、cookie を消す /api/auth/signout に redirect する。
   * cookie を消さずにサインイン画面へ送ると、サインイン画面が「有効な access の cookie がある」と見て元の画面に戻し、
   * 往復が止まらなくなる。
   *
   * redirect は例外（NEXT_REDIRECT）で実現しているので、呼び出し側の try/catch が握りつぶすと遷移しない。
   * api の呼び出しを try/catch で囲むときは、catch の先頭で unstable_rethrow する
   */
  if (res.status === 401 && options.onUnauthorized !== "throw") redirect(SIGN_OUT_PATH)
  if (!res.ok) await throwApiError(res)
  return res
}

/**
 * 応答のボディを JSON として読んで返す。ボディの無い 204（削除の API が返す）は読まずに undefined を返す
 */
const readJson = async <T>(res: Response): Promise<T> =>
  (res.status === 204 ? undefined : await res.json()) as T

/**
 * admin の api（env.API_URL）を呼ぶ client。戻り値は型を付けるだけでランタイム検証をしないので、検証が必要なら呼び出し側で @repo/api-schema の zod スキーマを使う
 */
export const apiClient = {
  /**
   * api に DELETE を送り、応答の JSON を返す（204 なら undefined）
   */
  delete: async <T = unknown>(path: string): Promise<T> => {
    const res = await requestApi(path, "DELETE")
    return readJson<T>(res)
  },

  /**
   * api に GET を送り、応答の JSON を返す。options.onUnauthorized で 401 のときに redirect するか投げるかを選ぶ
   */
  get: async <T>(path: string, options?: RequestOptions): Promise<T> => {
    const res = await requestApi(path, "GET", undefined, options)
    return res.json() as Promise<T>
  },

  /**
   * api に body を JSON にして POST し、応答の JSON を返す
   */
  post: async <T>(path: string, body: unknown): Promise<T> => {
    const res = await requestApi(path, "POST", body)
    return res.json() as Promise<T>
  },

  /**
   * api に body を JSON にして PUT し、応答の JSON を返す
   */
  put: async <T>(path: string, body: unknown): Promise<T> => {
    const res = await requestApi(path, "PUT", body)
    return res.json() as Promise<T>
  },
}
