import express, { type Request } from "express"
import jwt from "jsonwebtoken"
import request from "supertest"

import { WEB_CLIENT_IP_HEADER, WEB_CLIENT_IP_SECRET_HEADER } from "@repo/api-schema"
import { logger } from "@repo/logger"

import { generateAccessToken, generateRefreshToken } from "../../src/lib/jwt"
import { forTesting } from "../../src/middleware/rate-limit"

const { createApiRateLimiter, resolveRateLimitKey } = forTesting

/**
 * 1 分あたりの上限（テストでは小さくして、上限の前後を確かめる）
 */
const LIMIT = 2
const CLIENT_IP = "203.0.113.1"
const OTHER_CLIENT_IP = "203.0.113.2"
const USER_ID = 1
const OTHER_USER_ID = 2
/**
 * web と共有する秘密と、web のサーバーが渡す利用者の IP
 */
const WEB_CLIENT_IP_SECRET = "web-client-ip-secret-at-least-32-characters"
const WEB_CLIENT_IP = "198.51.100.1"
const OTHER_WEB_CLIENT_IP = "198.51.100.2"

/**
 * 1 分 LIMIT 回のレート制限を掛け、GET・POST /api/test と POST /api/auth/refresh に 200 を返すテスト用の app を作る。
 * 本番と同じく trust proxy 1・express.json() の後ろにレート制限を置くので、X-Forwarded-For でクライアントの IP が決まる
 */
const buildRateLimitedApp = (): express.Express => {
  const app = express()
  app.set("trust proxy", 1)
  app.use(express.json())
  app.use(createApiRateLimiter(LIMIT, WEB_CLIENT_IP_SECRET))
  app.get("/api/test", (_req, res) => {
    res.status(200).json({ ok: true })
  })
  app.post("/api/test", (_req, res) => {
    res.status(200).json({ ok: true })
  })
  app.post("/api/auth/refresh", (_req, res) => {
    res.status(200).json({ ok: true })
  })
  return app
}

/**
 * GET /api/test を options.ip（既定は CLIENT_IP）から、options.authorization があれば付けて送り、ステータスを返す。
 * options.webClientIp があれば利用者の IP の header を、options.webClientIpSecret があれば秘密の header を付ける
 */
const sendGet = async (
  app: express.Express,
  options: { authorization?: string; ip?: string; webClientIp?: string; webClientIpSecret?: string } = {},
): Promise<number> => {
  const req = request(app).get("/api/test").set("X-Forwarded-For", options.ip ?? CLIENT_IP)
  if (options.authorization !== undefined) req.set("Authorization", options.authorization)
  if (options.webClientIp !== undefined) req.set(WEB_CLIENT_IP_HEADER, options.webClientIp)
  if (options.webClientIpSecret !== undefined) req.set(WEB_CLIENT_IP_SECRET_HEADER, options.webClientIpSecret)
  const res = await req
  return res.status
}

/**
 * refresh token を body に入れて CLIENT_IP から path（既定は POST /api/auth/refresh）に送り、ステータスを返す
 */
const sendRefresh = async (app: express.Express, refreshToken: string, path = "/api/auth/refresh"): Promise<number> => {
  const res = await request(app).post(path).set("X-Forwarded-For", CLIENT_IP).send({ refresh_token: refreshToken })
  return res.status
}

/**
 * トークン無しで LIMIT 回送り、CLIENT_IP の上限を使い切る
 */
const exhaustIpLimit = async (app: express.Express): Promise<void> => {
  for (let i = 0; i < LIMIT; i++) {
    expect(await sendGet(app)).toBe(200)
  }
}

/**
 * 1 秒前に期限が切れた、署名の正しい access token を作る
 */
const buildExpiredAccessToken = (userId: number): string =>
  jwt.sign({ exp: Math.floor(Date.now() / 1000) - 1, userId }, process.env.JWT_ACCESS_SECRET as string)

/**
 * resolveRateLimitKey に渡す、CLIENT_IP からの GET /api/test の最小のリクエストを作る。overrides で項目を上書きする
 */
const buildRequest = (overrides: Partial<Pick<Request, "body" | "headers" | "method" | "originalUrl" | "path">> = {}): Request =>
  ({
    body: undefined,
    headers: {},
    ip: CLIENT_IP,
    method: "GET",
    originalUrl: "/api/test",
    path: "/api/test",
    ...overrides,
  }) as unknown as Request

/**
 * web のサーバーが付ける、利用者の IP（webClientIp）と秘密（secret）の header を作る
 */
const buildWebClientIpHeaders = (webClientIp: string, secret: string): Record<string, string> => ({
  [WEB_CLIENT_IP_HEADER]: webClientIp,
  [WEB_CLIENT_IP_SECRET_HEADER]: secret,
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("resolveRateLimitKey", () => {
  describe("正常系", () => {
    it("検証できる access token があれば user:<userId> を返す", () => {
      const key = resolveRateLimitKey(buildRequest({ headers: { authorization: `Bearer ${generateAccessToken(USER_ID)}` } }), WEB_CLIENT_IP_SECRET)

      expect(key).toBe(`user:${USER_ID}`)
    })

    it("POST /api/auth/refresh の body の refresh token が検証できれば user:<userId> を返す", () => {
      const { token } = generateRefreshToken(USER_ID)
      const key = resolveRateLimitKey(buildRequest({ body: { refresh_token: token }, method: "POST", path: "/api/auth/refresh" }), WEB_CLIENT_IP_SECRET)

      expect(key).toBe(`user:${USER_ID}`)
    })

    it("トークンが無ければ ip:<IP> を返す", () => {
      expect(resolveRateLimitKey(buildRequest(), WEB_CLIENT_IP_SECRET)).toBe(`ip:${CLIENT_IP}`)
    })

    it.each([WEB_CLIENT_IP, "2001:db8::1"])("web のサーバーが秘密と一緒に渡した利用者の IP %s があれば、接続元の IP でなくその IP で ip:<IP> を返す", (webClientIp) => {
      const key = resolveRateLimitKey(buildRequest({ headers: buildWebClientIpHeaders(webClientIp, WEB_CLIENT_IP_SECRET) }), WEB_CLIENT_IP_SECRET)

      expect(key).toBe(`ip:${webClientIp}`)
    })

    it("秘密が合えば warn を残さない", () => {
      const warn = vi.spyOn(logger, "warn")

      resolveRateLimitKey(buildRequest({ headers: buildWebClientIpHeaders(WEB_CLIENT_IP, WEB_CLIENT_IP_SECRET) }), WEB_CLIENT_IP_SECRET)

      expect(warn).not.toHaveBeenCalled()
    })

    it("利用者の IP の header があっても、検証できる access token があれば user:<userId> を返す", () => {
      const headers = { ...buildWebClientIpHeaders(WEB_CLIENT_IP, WEB_CLIENT_IP_SECRET), authorization: `Bearer ${generateAccessToken(USER_ID)}` }

      expect(resolveRateLimitKey(buildRequest({ headers }), WEB_CLIENT_IP_SECRET)).toBe(`user:${USER_ID}`)
    })
  })

  describe("異常系", () => {
    it("署名の合わない access token なら ip:<IP> を返す", () => {
      expect(resolveRateLimitKey(buildRequest({ headers: { authorization: "Bearer invalid.token.value" } }), WEB_CLIENT_IP_SECRET)).toBe(`ip:${CLIENT_IP}`)
    })

    it("期限切れの access token なら ip:<IP> を返す（境界値）", () => {
      const key = resolveRateLimitKey(buildRequest({ headers: { authorization: `Bearer ${buildExpiredAccessToken(USER_ID)}` } }), WEB_CLIENT_IP_SECRET)

      expect(key).toBe(`ip:${CLIENT_IP}`)
    })

    it("Bearer で始まらない Authorization なら ip:<IP> を返す", () => {
      expect(resolveRateLimitKey(buildRequest({ headers: { authorization: generateAccessToken(USER_ID) } }), WEB_CLIENT_IP_SECRET)).toBe(`ip:${CLIENT_IP}`)
    })

    it("refresh token を Authorization に付けても access token としては扱わず ip:<IP> を返す", () => {
      const { token } = generateRefreshToken(USER_ID)

      expect(resolveRateLimitKey(buildRequest({ headers: { authorization: `Bearer ${token}` } }), WEB_CLIENT_IP_SECRET)).toBe(`ip:${CLIENT_IP}`)
    })

    it("refresh 以外のパスの body の refresh token は見ず ip:<IP> を返す", () => {
      const { token } = generateRefreshToken(USER_ID)
      const key = resolveRateLimitKey(buildRequest({ body: { refresh_token: token }, method: "POST", path: "/api/test" }), WEB_CLIENT_IP_SECRET)

      expect(key).toBe(`ip:${CLIENT_IP}`)
    })

    it("POST /api/auth/refresh の body が無ければ ip:<IP> を返す", () => {
      expect(resolveRateLimitKey(buildRequest({ method: "POST", path: "/api/auth/refresh" }), WEB_CLIENT_IP_SECRET)).toBe(`ip:${CLIENT_IP}`)
    })

    it("秘密の header が無ければ、利用者の IP の header を見ず接続元の IP を返し、warn も残さない", () => {
      const warn = vi.spyOn(logger, "warn")

      const key = resolveRateLimitKey(buildRequest({ headers: { [WEB_CLIENT_IP_HEADER]: WEB_CLIENT_IP } }), WEB_CLIENT_IP_SECRET)

      expect(key).toBe(`ip:${CLIENT_IP}`)
      expect(warn).not.toHaveBeenCalled()
    })

    it.each([
      ["違う値", "other-secret-at-least-32-characters-long"],
      ["1 文字だけ違う値", `${WEB_CLIENT_IP_SECRET.slice(0, -1)}x`],
      ["前の一部だけ", WEB_CLIENT_IP_SECRET.slice(0, 16)],
      ["空文字", ""],
    ])("秘密の header が%sなら、利用者の IP の header を見ず接続元の IP を返し、秘密の値を含まない warn を残す", (_label, sentSecret) => {
      const warn = vi.spyOn(logger, "warn")

      const key = resolveRateLimitKey(buildRequest({ headers: buildWebClientIpHeaders(WEB_CLIENT_IP, sentSecret) }), WEB_CLIENT_IP_SECRET)

      expect(key).toBe(`ip:${CLIENT_IP}`)
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenCalledWith("Web client IP secret mismatch", { path: "/api/test" })
    })

    it("mount したルーターの中で秘密が違えば、warn の path に mount のパスも含め、クエリ文字列は含めない", () => {
      const warn = vi.spyOn(logger, "warn")
      const req = buildRequest({
        headers: buildWebClientIpHeaders(WEB_CLIENT_IP, "wrong-secret"),
        originalUrl: "/api/trial/passage/119/grade?q=taro",
        path: "/passage/119/grade",
      })

      resolveRateLimitKey(req, WEB_CLIENT_IP_SECRET)

      expect(warn).toHaveBeenCalledWith("Web client IP secret mismatch", { path: "/api/trial/passage/119/grade" })
    })

    it("api に秘密が無ければ（手元の開発）、header に何が来ても接続元の IP を返す", () => {
      const key = resolveRateLimitKey(buildRequest({ headers: buildWebClientIpHeaders(WEB_CLIENT_IP, WEB_CLIENT_IP_SECRET) }), undefined)

      expect(key).toBe(`ip:${CLIENT_IP}`)
    })

    it.each(["not-an-ip", `${WEB_CLIENT_IP}, ${OTHER_WEB_CLIENT_IP}`, ""])("秘密が合っても利用者の IP が IP として読めない値（%s）なら接続元の IP を返す", (webClientIp) => {
      const key = resolveRateLimitKey(buildRequest({ headers: buildWebClientIpHeaders(webClientIp, WEB_CLIENT_IP_SECRET) }), WEB_CLIENT_IP_SECRET)

      expect(key).toBe(`ip:${CLIENT_IP}`)
    })
  })
})

describe("createApiRateLimiter", () => {
  describe("正常系", () => {
    it("同じ IP の別のユーザーは別に数える", async () => {
      const app = buildRateLimitedApp()
      const userAuthorization = `Bearer ${generateAccessToken(USER_ID)}`

      for (let i = 0; i < LIMIT; i++) {
        expect(await sendGet(app, { authorization: userAuthorization })).toBe(200)
      }

      expect(await sendGet(app, { authorization: userAuthorization })).toBe(429)
      expect(await sendGet(app, { authorization: `Bearer ${generateAccessToken(OTHER_USER_ID)}` })).toBe(200)
    })

    it("検証できる access token のリクエストは IP の上限に含めない", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendGet(app)).toBe(429)
      expect(await sendGet(app, { authorization: `Bearer ${generateAccessToken(USER_ID)}` })).toBe(200)
    })

    it("refresh の body の refresh token が検証できれば、IP ではなくそのユーザーで数える", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendRefresh(app, generateRefreshToken(USER_ID).token)).toBe(200)
    })

    it("refresh token と access token が同じユーザーなら同じ上限で数える", async () => {
      const app = buildRateLimitedApp()
      const userAuthorization = `Bearer ${generateAccessToken(USER_ID)}`

      for (let i = 0; i < LIMIT; i++) {
        expect(await sendGet(app, { authorization: userAuthorization })).toBe(200)
      }

      expect(await sendRefresh(app, generateRefreshToken(USER_ID).token)).toBe(429)
      expect(await sendRefresh(app, generateRefreshToken(OTHER_USER_ID).token)).toBe(200)
    })

    it("トークンが無ければ IP ごとに数える（IP が違えば別に数える）", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendGet(app, { ip: OTHER_CLIENT_IP })).toBe(200)
    })

    it("同じ web のサーバーから来ても、秘密と一緒に渡した利用者の IP ごとに数える", async () => {
      const app = buildRateLimitedApp()

      for (let i = 0; i < LIMIT; i++) {
        expect(await sendGet(app, { webClientIp: WEB_CLIENT_IP, webClientIpSecret: WEB_CLIENT_IP_SECRET })).toBe(200)
      }

      expect(await sendGet(app, { webClientIp: WEB_CLIENT_IP, webClientIpSecret: WEB_CLIENT_IP_SECRET })).toBe(429)
      expect(await sendGet(app, { webClientIp: OTHER_WEB_CLIENT_IP, webClientIpSecret: WEB_CLIENT_IP_SECRET })).toBe(200)
      expect(await sendGet(app)).toBe(200)
    })
  })

  describe("異常系", () => {
    it("トークンが無ければ IP で数え、上限を超えたら 429 を返す（境界値）", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendGet(app)).toBe(429)
    })

    it("署名の合わない access token はトークン無しと同じ IP の上限で数える", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendGet(app, { authorization: "Bearer invalid.token.value" })).toBe(429)
    })

    it("不正なトークンを変えながら送っても IP の上限で止まる", async () => {
      const app = buildRateLimitedApp()

      for (let i = 0; i < LIMIT; i++) {
        expect(await sendGet(app, { authorization: `Bearer invalid-${i}` })).toBe(200)
      }

      expect(await sendGet(app, { authorization: "Bearer invalid-last" })).toBe(429)
    })

    it("期限切れの access token は IP の上限で数える", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendGet(app, { authorization: `Bearer ${buildExpiredAccessToken(USER_ID)}` })).toBe(429)
    })

    it("refresh の body の refresh token が不正なら IP の上限で数える", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendRefresh(app, "invalid.refresh.token")).toBe(429)
    })

    it("refresh 以外のパスの body の refresh token では IP の上限を逃れられない", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendRefresh(app, generateRefreshToken(USER_ID).token, "/api/test")).toBe(429)
    })

    it("秘密の無い・違う header で利用者の IP を変えながら送っても、接続元の IP の上限で止まる", async () => {
      const app = buildRateLimitedApp()

      await exhaustIpLimit(app)

      expect(await sendGet(app, { webClientIp: WEB_CLIENT_IP })).toBe(429)
      expect(await sendGet(app, { webClientIp: OTHER_WEB_CLIENT_IP, webClientIpSecret: "other-secret-at-least-32-characters-long" })).toBe(429)
      expect(await sendGet(app, { webClientIp: OTHER_WEB_CLIENT_IP, webClientIpSecret: WEB_CLIENT_IP_SECRET })).toBe(200)
    })
  })
})
