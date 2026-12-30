import { createHash, timingSafeEqual } from "node:crypto"
import { isIP } from "node:net"

import type { Request } from "express"
import rateLimit, { type RateLimitRequestHandler } from "express-rate-limit"

import { authRefreshRequestSchema, WEB_CLIENT_IP_HEADER, WEB_CLIENT_IP_SECRET_HEADER } from "@repo/api-schema"
import { logger } from "@repo/logger"

import { env } from "../env"
import { extractOriginalRequestPath } from "../lib/extract-original-request-path"
import { verifyAccessToken, verifyRefreshToken } from "../lib/jwt"

/**
 * 1 分あたりの上限。画面が複数の API を並べて呼んでも超えず、機械的な連打は止める値
 */
const API_RATE_LIMIT_PER_MINUTE = 300

/**
 * ログインせずに試す API（/api/trial）の 1 分あたりの上限。web と api に `WEB_CLIENT_IP_SECRET` が無い環境では、ログインしていない人の
 * 採点は web サーバーの IP の 1 つの枠を全員で分け合うので、全体の上限より狭めない
 */
const TRIAL_RATE_LIMIT_PER_MINUTE = 300

/**
 * body で refresh token を受け取る API（web サーバーが全ユーザーの分を呼ぶ）
 */
const REFRESH_TOKEN_PATH = "/api/auth/refresh"

/**
 * Authorization の Bearer の access token を検証し、userId を返す。無い・不正・期限切れは undefined。
 * 署名と期限を見るだけで DB は引かない
 */
const findAccessTokenUserId = (authorization: string | undefined): number | undefined =>
  authorization?.startsWith("Bearer ") ? verifyAccessToken(authorization.substring(7))?.userId : undefined

/**
 * POST /api/auth/refresh の body の refresh token の署名と期限を検証し、userId を返す。それ以外のリクエスト・不正・期限切れは undefined で、
 * 失効（ローテーション済み・ログアウト済み）は見ない
 */
const findRefreshTokenUserId = (req: Request): number | undefined => {
  if (req.method !== "POST" || req.path !== REFRESH_TOKEN_PATH) return undefined
  const parsed = authRefreshRequestSchema.safeParse(req.body)
  // 失効は Redis を引かないと分からないので見ない。ここは数え方を決めるだけで、更新してよいかは controller が決める
  return parsed.success ? verifyRefreshToken(parsed.data.refresh_token)?.userId : undefined
}

/**
 * 送られた秘密（sentSecret）が api の秘密（expectedSecret）と同じかを返す。長さが違っても比べる時間は変わらない
 */
const isSameSecret = (sentSecret: string, expectedSecret: string): boolean =>
  timingSafeEqual(createHash("sha256").update(sentSecret).digest(), createHash("sha256").update(expectedSecret).digest())

/**
 * web のサーバーが WEB_CLIENT_IP_HEADER で渡した利用者の IP を返す。api に秘密（webClientIpSecret）が無いとき、
 * WEB_CLIENT_IP_SECRET_HEADER の秘密が無い・違うとき、IP として読めないときは undefined。秘密が違うときは warn を残す
 */
const findWebClientIp = (req: Request, webClientIpSecret: string | undefined): string | undefined => {
  if (webClientIpSecret === undefined) return undefined
  const sentSecret = req.headers[WEB_CLIENT_IP_SECRET_HEADER]
  const clientIp = req.headers[WEB_CLIENT_IP_HEADER]
  if (typeof sentSecret !== "string" || typeof clientIp !== "string") return undefined
  // 利用者の IP の header は誰でも付けられるので、秘密が合うときだけ使う（偽の IP を変えながら送って上限を逃れられないように）
  if (!isSameSecret(sentSecret, webClientIpSecret)) {
    // web と api の秘密がずれると、ログインしていない全員が web のサーバーの IP の 1 つの枠を分け合うので、気づけるように残す
    logger.warn("Web client IP secret mismatch", { path: extractOriginalRequestPath(req) })
    return undefined
  }
  return isIP(clientIp) === 0 ? undefined : clientIp
}

/**
 * リクエストをレート制限で数えるキーを決める。検証できた access token か refresh token があればユーザー（`user:<userId>`）、
 * 無ければ IP（`ip:<IP>`）を返す。IP は、web のサーバーが秘密（webClientIpSecret）と一緒に渡した利用者の IP、無ければ接続元の IP
 */
const resolveRateLimitKey = (req: Request, webClientIpSecret: string | undefined): string => {
  // web の Server Component・Route Handler・proxy からの呼び出しはすべて web のサーバーの IP から来るので、接続元の IP だけで数えると
  // 全ユーザーで 1 つの上限を分け合う。トークンで利用者を見分け、トークンが無い・検証できないリクエストは IP で数えて、総当たりへの備えは弱めない
  const userId = findAccessTokenUserId(req.headers.authorization) ?? findRefreshTokenUserId(req)
  if (userId !== undefined) return `user:${userId}`
  // 接続元の IP は、express-rate-limit 7.x の既定の keyGenerator と同じく `req.ip`（`trust proxy` を反映した値）をそのまま使う。
  // IPv6 をサブネットでまとめる `ipKeyGenerator` は 8.x からなので、この版では使えない
  return `ip:${findWebClientIp(req, webClientIpSecret) ?? req.ip ?? "unknown"}`
}

/**
 * API の呼び出しを、resolveRateLimitKey のキーごとに 1 分 `limit` 回までに制限する middleware を作る。超えたら 429 を返す。
 * webClientIpSecret は web と共有する秘密（無ければ利用者の IP の header を見ない）
 */
const createApiRateLimiter = (limit: number, webClientIpSecret: string | undefined): RateLimitRequestHandler =>
  rateLimit({
    keyGenerator: (req) => resolveRateLimitKey(req, webClientIpSecret),
    legacyHeaders: false,
    limit,
    message: { error: "Too many requests", status_code: 429 },
    standardHeaders: "draft-7",
    windowMs: 60 * 1000,
  })

/**
 * API 全体の呼び出しを、利用者か IP ごとに 1 分 API_RATE_LIMIT_PER_MINUTE 回までに制限する。カウントはインスタンスごとのメモリに持つので、
 * 複数のインスタンスでは上限がインスタンス数倍になる（厳密に絞るなら Redis のストアか WAF を使う）
 */
export const apiRateLimiter = createApiRateLimiter(API_RATE_LIMIT_PER_MINUTE, env.WEB_CLIENT_IP_SECRET)

/**
 * ログインせずに試す API（/api/trial）だけを数えるレート制限。apiRateLimiter とはカウントを分ける
 */
export const trialRateLimiter = createApiRateLimiter(TRIAL_RATE_LIMIT_PER_MINUTE, env.WEB_CLIENT_IP_SECRET)

export const forTesting = {
  createApiRateLimiter,
  resolveRateLimitKey,
}
