import { env } from "@/env"

import { getAccessToken } from "./auth"
import { resolveDevApiDelayMs, waitForDevApiDelay } from "./dev-api-delay"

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

const buildHeaders = async (extra?: HeadersInit): Promise<HeadersInit> => {
  const token = await getAccessToken()
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "Content-Type": "application/json",
    ...extra,
  }
}

const throwApiError = async (res: Response): Promise<never> => {
  const body = await res.json().catch(() => undefined)
  throw new ApiClientError(res.status, body)
}

/**
 * 204 No Content はボディが無いので json() を呼ばない
 */
const readJson = async <T>(res: Response): Promise<T> =>
  (res.status === 204 ? undefined : await res.json()) as T

/**
 * token は付けない。上限で打ち切り、api の失敗は ApiClientError にする
 */
export const fetchApiJsonWithTimeout = async <T>(path: string, init: RequestInit): Promise<T> => {
  await waitForDevApiDelay(DEV_API_DELAY_MS)
  const controller = new AbortController()
  /**
   * AbortSignal.timeout はテストの偽のタイマー（vi.useFakeTimers）で進まないので、setTimeout で中断する
   */
  const timer = setTimeout(() => controller.abort(new DOMException(`API timeout: ${init.method} ${path.split("?")[0]} (${API_TIMEOUT_MS}ms)`, "TimeoutError")), API_TIMEOUT_MS)
  try {
    /**
     * signal を渡すと Next.js の fetch の重複の除去（同じ描画の中の同じ GET を 1 回にまとめる）が効かないので、同じ描画の中で何度も呼ぶ取得は React の cache で包む
     */
    const res = await fetch(`${API_BASE_URL}${path}`, { ...init, signal: controller.signal })
    if (!res.ok) await throwApiError(res)
    return await readJson<T>(res)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * access token の更新はここでは行わない。更新は描画より前に proxy（src/libs/token-refresh.ts）が行い、ここに届く cookie は更新済み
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
   * body は省略できる（`DELETE /api/user` のように確認の値を送る API だけが渡す）
   */
  delete: async <T = unknown>(path: string, body?: unknown): Promise<T> =>
    requestApiJson<T>(path, { ...(body === undefined ? {} : { body: JSON.stringify(body) }), method: "DELETE" }),
  get: async <T>(path: string): Promise<T> => requestApiJson<T>(path, { method: "GET" }),
  patch: async <T>(path: string, body: unknown): Promise<T> => requestApiJson<T>(path, { body: JSON.stringify(body), method: "PATCH" }),
  post: async <T>(path: string, body: unknown): Promise<T> => requestApiJson<T>(path, { body: JSON.stringify(body), method: "POST" }),
  put: async <T>(path: string, body: unknown): Promise<T> => requestApiJson<T>(path, { body: JSON.stringify(body), method: "PUT" }),
}
