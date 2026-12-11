import "server-only"

import { authRefreshResponseSchema } from "@repo/api-schema"

import { env } from "@/env"

/**
 * 期限までこれより短い access token は、描画中に切れないよう先に更新する
 */
const ACCESS_TOKEN_REFRESH_MARGIN_MS = 60_000

/**
 * refresh API の応答を待つ上限。api が応答しないときに全リクエストを止めない。
 * 打ち切っても api はローテーションを終えていることがあるが、api はローテーション後 30 秒の間は同じ旧 refresh token に
 * 同じペアを返す（猶予）ので、次のリクエストの再試行で受け取れる
 */
const REFRESH_TIMEOUT_MS = 5_000

/**
 * 同じ refresh token での更新結果を使い回す時間。期限切れの cookie を持つリクエストが同時に来たとき（ページと prefetch など）の
 * 更新を、このプロセスでは 1 回の api 呼び出しにまとめる。
 * 2 回目以降の更新が 401 にならないことは api の猶予（ローテーション後 30 秒は同じペアを返す）が保証するので、
 * これは api の呼び出しを減らすためのもの（プロセス内の Map なので、web を複数台にしたときは台をまたいで共有されない）
 */
const RECENT_REFRESH_TTL_MS = 30_000

export type RefreshResult =
  | { accessToken: string, kind: "refreshed", refreshToken: string }
  | { kind: "rejected" }
  | { kind: "unavailable" }

const recentRefreshes = new Map<string, { expiresAt: number, promise: Promise<RefreshResult> }>()

/**
 * JWT の payload の exp（秒）。署名は検証しない（検証は api が行う）。読めなければ null
 */
const readTokenExpiry = (token: string): number | null => {
  const payload = token.split(".")[1]
  if (!payload) return null
  try {
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    return typeof claims === "object" && claims !== null && "exp" in claims && typeof claims.exp === "number"
      ? claims.exp
      : null
  } catch {
    return null
  }
}

/**
 * access token を更新せずにそのまま使えるかを返す。cookie が無い（ブラウザが期限で消した）か、期限まで ACCESS_TOKEN_REFRESH_MARGIN_MS より短ければ false、
 * exp が読めなければ true（api の判断に任せる）
 */
export const isAccessTokenUsable = (accessToken: string | undefined, now: number): boolean => {
  if (!accessToken) return false
  const expirySeconds = readTokenExpiry(accessToken)
  /**
   * exp が読めないものを更新すると、毎回の更新でローテーションを繰り返すので、そのまま使って api の判断に任せる
   */
  return expirySeconds === null || expirySeconds * 1000 - now > ACCESS_TOKEN_REFRESH_MARGIN_MS
}

/**
 * refresh API を呼んで access token と refresh token の組を更新する。新しい組を受け取ったら refreshed、
 * token を使えないと返したとき（401: 失効・削除済みユーザー・署名の不一致、400: body が不正）だけ rejected、
 * 429（レート制限）・5xx・timeout・通信の失敗は unavailable を返す
 */
const requestRefresh = async (refreshToken: string): Promise<RefreshResult> => {
  try {
    const res = await fetch(`${env.API_URL}/api/auth/refresh`, {
      body: JSON.stringify({ refresh_token: refreshToken }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    })
    if (res.status === 401 || res.status === 400) return { kind: "rejected" }
    /**
     * 429 は一時的なもので token が使えないわけではないので、ほかの失敗と同じく unavailable にし、ログアウトさせずに次のリクエストで再試行する
     * （api は body の refresh token が検証できればそのユーザー単位、できなければ IP 単位で数える）
     */
    if (!res.ok) return { kind: "unavailable" }
    const tokens = authRefreshResponseSchema.parse(await res.json())
    return { accessToken: tokens.access_token, kind: "refreshed", refreshToken: tokens.refresh_token }
  } catch {
    return { kind: "unavailable" }
  }
}

/**
 * refresh token で access token と refresh token の組を更新し、結果を返す。同じ refresh token の更新は、
 * RECENT_REFRESH_TTL_MS の間このプロセスの recentRefreshes に置いて 1 回にまとめ、期限の過ぎたものは呼ぶたびに捨てる
 */
export const refreshAuthTokens = async (refreshToken: string, now: number): Promise<RefreshResult> => {
  for (const [cachedRefreshToken, cachedRefresh] of recentRefreshes) {
    if (cachedRefresh.expiresAt <= now) recentRefreshes.delete(cachedRefreshToken)
  }

  const recentRefresh = recentRefreshes.get(refreshToken)
  if (recentRefresh) return recentRefresh.promise

  const refreshPromise = requestRefresh(refreshToken)
  recentRefreshes.set(refreshToken, { expiresAt: now + RECENT_REFRESH_TTL_MS, promise: refreshPromise })
  /**
   * unavailable（api の障害・レート制限）は使い回さず、次のリクエストで再試行する
   */
  void refreshPromise.then((result) => {
    if (result.kind === "unavailable") recentRefreshes.delete(refreshToken)
  })
  return refreshPromise
}
