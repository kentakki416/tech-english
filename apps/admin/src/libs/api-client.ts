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
   * 401 のとき、既定（"signOut"）は /api/auth/signout に redirect し、"throw" は ApiClientError を投げる。
   * ブラウザの fetch から呼ばれる Route Handler は、redirect すると fetch がサインイン画面の HTML を受け取るので "throw" にする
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
 * 401 は既定では /api/auth/signout に redirect し（NEXT_REDIRECT の例外を投げる。`onUnauthorized: "throw"` なら ApiClientError を投げる）、ほかの 2xx 以外は ApiClientError を投げる
 */
const requestApi = async (path: string, method: string, body?: unknown, options: RequestOptions = {}): Promise<Response> => {
  const hasBody = body !== undefined
  // access token の更新は、proxy が画面の描画の前に済ませている
  const res = await fetch(`${API_BASE_URL}${path}`, {
    body: hasBody ? JSON.stringify(body) : undefined,
    headers: await buildHeaders(hasBody),
    method,
  })
  // 401（JWT の鍵を作り直した後に、期限内の古い access token で呼んだときなど）で cookie を消さずにサインイン画面へ送ると、
  // サインイン画面が access token の cookie を見て元の画面に戻し、往復が止まらなくなるので、cookie を消す /api/auth/signout に送る
  if (res.status === 401 && options.onUnauthorized !== "throw") redirect(SIGN_OUT_PATH)
  if (!res.ok) await throwApiError(res)
  return res
}

/**
 * 応答のボディを JSON として読んで返す。ボディの無い 204 は読まずに undefined を返す
 */
const readJson = async <T>(res: Response): Promise<T> =>
  (res.status === 204 ? undefined : await res.json()) as T

/**
 * cookie の access token を付けて admin の api（env.API_URL）を呼ぶ client。戻り値は型を付けるだけで、中身は検証しない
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
