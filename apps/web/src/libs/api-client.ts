import { env } from "@/env"

import { getAccessToken } from "./auth"
import { resolveDevApiDelayMs, waitForDevApiDelay } from "./dev-api-delay"
import { buildWebClientIpHeaders } from "./web-client-ip"

const API_BASE_URL = env.API_URL

const DEV_API_DELAY_MS = resolveDevApiDelayMs(env.NODE_ENV, env.DEV_API_DELAY_MS)

/**
 * api が応答しないときに、読み込み中・送信中のまま止まらないようにする上限（本文を読み終えるまで）。
 * 送信にも付ける。上限で失敗しても api では処理が進んでいることがあるので、送信は送り直しても二重にならない作りにする前提
 */
const API_TIMEOUT_MS = 15_000

/**
 * status とボディを保持するので、呼び出し側が元の status をそのまま返せる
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

/**
 * api へのリクエストの header を作る。cookie に access token があれば Authorization（Bearer）を付け、Content-Type を JSON にし、
 * 利用者の IP を渡す header（buildWebClientIpHeaders）を付け、extra で上書きする
 */
const buildHeaders = async (extra?: HeadersInit): Promise<HeadersInit> => {
  const accessToken = await getAccessToken()
  return {
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    "Content-Type": "application/json",
    ...(await buildWebClientIpHeaders()),
    ...extra,
  }
}

/**
 * api の失敗の応答を、status と JSON の本文（読めなければ undefined）を持つ ApiClientError にして投げる
 */
const throwApiError = async (res: Response): Promise<never> => {
  const body = await res.json().catch(() => undefined)
  throw new ApiClientError(res.status, body)
}

/**
 * api の応答の本文を JSON として読んで返す。本文の無い 204 No Content のときは json() を呼ばずに undefined を返す
 */
const readJson = async <T>(res: Response): Promise<T> =>
  (res.status === 204 ? undefined : await res.json()) as T

/**
 * api の path を init のとおりに呼び、応答の JSON を返す。access token は付けない。API_TIMEOUT_MS で打ち切り（TimeoutError で中断する）、
 * 失敗の status は ApiClientError にして投げる。development では DEV_API_DELAY_MS 待ってから呼ぶ
 */
export const fetchApiJsonWithTimeout = async <T>(path: string, init: RequestInit): Promise<T> => {
  await waitForDevApiDelay(DEV_API_DELAY_MS)
  const controller = new AbortController()
  /**
   * AbortSignal.timeout はテストの偽のタイマー（vi.useFakeTimers）で進まないので、setTimeout で中断する
   */
  const timeoutTimer = setTimeout(() => controller.abort(new DOMException(`API timeout: ${init.method} ${path.split("?")[0]} (${API_TIMEOUT_MS}ms)`, "TimeoutError")), API_TIMEOUT_MS)
  try {
    /**
     * signal を渡すと Next.js の fetch の重複の除去（同じ描画の中の同じ GET を 1 回にまとめる）が効かないので、同じ描画の中で何度も呼ぶ取得は React の cache で包む
     */
    const res = await fetch(`${API_BASE_URL}${path}`, { ...init, signal: controller.signal })
    if (!res.ok) await throwApiError(res)
    return await readJson<T>(res)
  } finally {
    clearTimeout(timeoutTimer)
  }
}

/**
 * cookie の access token を Authorization に付けて api の path を呼び、応答の JSON を返す。access token の期限が近くても更新しない
 */
const requestApiJson = async <T>(path: string, init: RequestInit): Promise<T> =>
  fetchApiJsonWithTimeout<T>(path, { ...init, headers: await buildHeaders(init.headers) })

/**
 * 「ブラウザから Express を直接叩かない」原則の実体。cookies() に依存するため
 * Server Component / Server Action / Route Handler からのみ使う。
 *
 * 戻り値はランタイム検証をしないので、検証が必要なら呼び出し側で zod を使う。
 */
export const apiClient = {
  /**
   * access token を付けて path を DELETE し、応答の JSON を返す。body を渡したときだけ JSON にして送る
   */
  delete: async <T = unknown>(path: string, body?: unknown): Promise<T> =>
    requestApiJson<T>(path, { ...(body === undefined ? {} : { body: JSON.stringify(body) }), method: "DELETE" }),
  /**
   * access token を付けて path を GET し、応答の JSON を返す
   */
  get: async <T>(path: string): Promise<T> => requestApiJson<T>(path, { method: "GET" }),
  /**
   * access token を付けて body を JSON で PATCH し、応答の JSON を返す
   */
  patch: async <T>(path: string, body: unknown): Promise<T> => requestApiJson<T>(path, { body: JSON.stringify(body), method: "PATCH" }),
  /**
   * access token を付けて body を JSON で POST し、応答の JSON を返す
   */
  post: async <T>(path: string, body: unknown): Promise<T> => requestApiJson<T>(path, { body: JSON.stringify(body), method: "POST" }),
  /**
   * access token を付けて body を JSON で PUT し、応答の JSON を返す
   */
  put: async <T>(path: string, body: unknown): Promise<T> => requestApiJson<T>(path, { body: JSON.stringify(body), method: "PUT" }),
}
