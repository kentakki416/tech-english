import type { Server } from "node:http"

import express, { Router } from "express"
import request from "supertest"

import { WEB_CLIENT_IP_HEADER, WEB_CLIENT_IP_SECRET_HEADER } from "@repo/api-schema"

import { PUBLIC_PATHS } from "../../src/const"
import { TrialGradeController } from "../../src/controller/trial/grade"
import { TrialPassageController } from "../../src/controller/trial/passage"
import { apiRateLimiter } from "../../src/middleware/rate-limit"
import { mountTrialApi, trialRouter } from "../../src/routes/trial-router"
import { createMockPassageRepository } from "../fixture/passage-repository-mock"

/**
 * apiRateLimiter・trialRateLimiter の 1 分あたりの上限
 */
const RATE_LIMIT_PER_MINUTE = 300

/**
 * レート制限の回数は module の中で持ち、テストの間で消えないので、テストごとに別の IP から送る
 */
const AUTH_AFTER_GRADES_IP = "203.0.113.10"
const OVER_TRIAL_LIMIT_IP = "203.0.113.11"
const PER_CLIENT_WEB_SERVER_IP = "203.0.113.12"
const IGNORED_HEADER_WEB_SERVER_IP = "203.0.113.13"
const FIRST_WEB_CLIENT_IP = "198.51.100.10"
const SECOND_WEB_CLIENT_IP = "198.51.100.11"
const SPOOFED_WEB_CLIENT_IP = "198.51.100.12"

/**
 * api の WEB_CLIENT_IP_SECRET（test/vitest.setup.ts が入れる）
 */
const WEB_CLIENT_IP_SECRET = process.env.WEB_CLIENT_IP_SECRET as string

/**
 * 数百回のリクエストを送るテストは既定の時間の上限（3 秒）に収まらないことがあるので、長くする
 */
const MANY_REQUESTS_TIMEOUT_MS = 20_000

/**
 * 本番と同じ順に、mountTrialApi（採点に 200 を返す router）→ 全体のレート制限 → POST /api/auth/github（200 を返す）を登録した app を
 * ポート 0 で起動する。trust proxy 1 なので、X-Forwarded-For でクライアントの IP が決まる
 */
const startAppWithTrialAndAuth = (): Server => {
  const app = express()
  app.set("trust proxy", 1)
  app.use(express.json())
  const router = Router()
  router.post("/passage/:id/grade", (_req, res) => {
    res.status(200).json({ ok: true })
  })
  mountTrialApi(app, router)
  app.use(apiRateLimiter)
  app.post("/api/auth/github", (_req, res) => {
    res.status(200).json({ ok: true })
  })
  return app.listen(0)
}

/**
 * ip から採点を count 回送り、ステータスを送った順に返す。webClientIpHeaders があれば（web のサーバーが付ける利用者の IP と秘密の header）付ける
 */
const sendGrades = async (server: Server, ip: string, count: number, webClientIpHeaders: Record<string, string> = {}): Promise<number[]> => {
  const statuses: number[] = []
  for (let i = 0; i < count; i++) {
    const res = await request(server).post("/api/trial/passage/1/grade").set("X-Forwarded-For", ip).set(webClientIpHeaders).send({ answers: [] })
    statuses.push(res.status)
  }
  return statuses
}

/**
 * web のサーバーが付ける、利用者の IP（webClientIp）と秘密（secret）の header を作る。secret が undefined なら秘密の header を付けない
 */
const buildWebClientIpHeaders = (webClientIp: string, secret: string | undefined): Record<string, string> => ({
  [WEB_CLIENT_IP_HEADER]: webClientIp,
  ...(secret === undefined ? {} : { [WEB_CLIENT_IP_SECRET_HEADER]: secret }),
})

describe("trialRouter", () => {
  describe("正常系", () => {
    it("PUBLIC_PATHS で token が無くても通るので、試せる問題を読む GET と採点の POST だけを登録する", () => {
      const passageRepository = createMockPassageRepository()
      /**
       * router が受ける controller を全部渡す（キーを足すと型エラーになり、足したルートもここで確かめることになる）
       */
      const controllers: Required<Parameters<typeof trialRouter>[0]> = {
        grade: new TrialGradeController({ passageRepository }),
        passage: new TrialPassageController({ passageRepository }),
      }
      const router = trialRouter(controllers)

      const routes = router.stack.map((layer) => ({ methods: layer.route?.stack.map((handler) => handler.method), path: layer.route?.path }))

      expect(routes).toEqual([
        { methods: ["get"], path: "/passage" },
        { methods: ["post"], path: "/passage/:id/grade" },
      ])
      expect(PUBLIC_PATHS).toContain("/api/trial")
    })
  })
})

describe("mountTrialApi", () => {
  let server: Server

  beforeEach(() => {
    server = startAppWithTrialAndAuth()
  })

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve))
  })

  describe("正常系", () => {
    it("1 つの IP から採点を全体の上限の回数送っても、同じ IP の POST /api/auth/github は 429 にならない", async () => {
      const statuses = await sendGrades(server, AUTH_AFTER_GRADES_IP, RATE_LIMIT_PER_MINUTE)
      const res = await request(server).post("/api/auth/github").set("X-Forwarded-For", AUTH_AFTER_GRADES_IP).send({})

      expect(statuses.every((status) => status === 200)).toBe(true)
      expect(res.status).toBe(200)
    }, MANY_REQUESTS_TIMEOUT_MS)

    it("同じ web のサーバーから来ても、秘密と一緒に渡した利用者の IP ごとに数え、1 人が上限を超えても別の IP の人は採点できる", async () => {
      const firstClientStatuses = await sendGrades(
        server,
        PER_CLIENT_WEB_SERVER_IP,
        RATE_LIMIT_PER_MINUTE + 1,
        buildWebClientIpHeaders(FIRST_WEB_CLIENT_IP, WEB_CLIENT_IP_SECRET),
      )
      const secondClientStatuses = await sendGrades(server, PER_CLIENT_WEB_SERVER_IP, 1, buildWebClientIpHeaders(SECOND_WEB_CLIENT_IP, WEB_CLIENT_IP_SECRET))

      expect(firstClientStatuses.slice(0, RATE_LIMIT_PER_MINUTE).every((status) => status === 200)).toBe(true)
      expect(firstClientStatuses[RATE_LIMIT_PER_MINUTE]).toBe(429)
      expect(secondClientStatuses).toEqual([200])
    }, MANY_REQUESTS_TIMEOUT_MS)
  })

  describe("異常系", () => {
    it("採点は全体と別の上限で数え、1 つの IP から上限を超えたら 429 を返す（境界値）", async () => {
      const statuses = await sendGrades(server, OVER_TRIAL_LIMIT_IP, RATE_LIMIT_PER_MINUTE + 1)

      expect(statuses.slice(0, RATE_LIMIT_PER_MINUTE).every((status) => status === 200)).toBe(true)
      expect(statuses[RATE_LIMIT_PER_MINUTE]).toBe(429)
    }, MANY_REQUESTS_TIMEOUT_MS)

    it("秘密の無い・違う header の利用者の IP は無視し、web のサーバーの IP の枠で数える", async () => {
      await sendGrades(server, IGNORED_HEADER_WEB_SERVER_IP, RATE_LIMIT_PER_MINUTE)

      const withoutSecret = await sendGrades(server, IGNORED_HEADER_WEB_SERVER_IP, 1, buildWebClientIpHeaders(SPOOFED_WEB_CLIENT_IP, undefined))
      const wrongSecret = await sendGrades(
        server,
        IGNORED_HEADER_WEB_SERVER_IP,
        1,
        buildWebClientIpHeaders(SPOOFED_WEB_CLIENT_IP, "wrong-web-client-ip-secret-at-least-32-chars"),
      )
      const rightSecret = await sendGrades(server, IGNORED_HEADER_WEB_SERVER_IP, 1, buildWebClientIpHeaders(SPOOFED_WEB_CLIENT_IP, WEB_CLIENT_IP_SECRET))

      expect(withoutSecret).toEqual([429])
      expect(wrongSecret).toEqual([429])
      expect(rightSecret).toEqual([200])
    }, MANY_REQUESTS_TIMEOUT_MS)
  })
})
