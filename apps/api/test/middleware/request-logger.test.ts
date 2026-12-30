import express, { Router } from "express"
import request from "supertest"

import { notFoundError } from "@repo/errors"
import { logger } from "@repo/logger"

import { generateAdminAccessToken } from "../../src/lib/admin-jwt"
import { sendError } from "../../src/lib/send-error"
import { logRequest } from "../../src/middleware/request-logger"
import { unhandledExceptionHandler } from "../../src/middleware/unhandled-exception-handler"
import { mountAdminApi } from "../../src/routes/admin-router"

/**
 * `/:id` で 404 の業務エラーを返し、`/:id/audio` で想定外の例外を投げ、`/:id/wait` でレスポンスを返さない router を作る
 */
const buildResourceRouter = (): Router => {
  const router = Router()
  router.get("/:id", (req, res) => sendError(req, res, notFoundError("Not found")))
  router.get("/:id/audio", () => {
    throw new Error("db down")
  })
  router.get("/:id/wait", () => undefined)
  return router
}

/**
 * 本番と同じく logRequest の後に router を mount し、最後に unhandledExceptionHandler を置いたテスト用の app を作る。
 * 一般ユーザーの `/api/attempt` と、mountAdminApi で mount した admin の `/api/admin/passage` には buildResourceRouter の router を置き、
 * `/api/dictionary` の `/` は 404 の業務エラーを返す。ほかのパスはどの route にも当たらず、Express が 404 を返す
 */
const buildAppWithMountedRouters = (): express.Express => {
  const app = express()
  app.use(logRequest)

  const adminApiRouter = Router()
  adminApiRouter.use("/passage", buildResourceRouter())
  mountAdminApi(app, adminApiRouter)

  app.use("/api/attempt", buildResourceRouter())

  const dictionary = Router()
  dictionary.get("/", (req, res) => sendError(req, res, notFoundError("Word not found")))
  app.use("/api/dictionary", dictionary)

  app.use(unhandledExceptionHandler)
  return app
}

/**
 * 一般ユーザーと admin の、mount 先と送る header
 */
const MOUNTED_RESOURCES: [label: string, mountPath: string, headers: Record<string, string>][] = [
  ["一般ユーザー", "/api/attempt", {}],
  ["admin", "/api/admin/passage", { Authorization: `Bearer ${generateAdminAccessToken(7)}` }],
]

afterEach(() => {
  vi.restoreAllMocks()
})

describe("logRequest", () => {
  describe("正常系", () => {
    it.each(MOUNTED_RESOURCES)(
      "%s の router の中の業務エラーは、受けたとき・終わり・エラーのログの path が mount 先を含みクエリ文字列を除いたパスになる",
      async (_label, mountPath, headers) => {
        const info = vi.spyOn(logger, "info")
        const warn = vi.spyOn(logger, "warn")

        const res = await request(buildAppWithMountedRouters()).get(`${mountPath}/99999999?q=taro`).set(headers)

        expect(res.status).toBe(404)
        expect(warn).toHaveBeenCalledTimes(1)
        expect(warn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: `${mountPath}/99999999` }))
        await vi.waitFor(() => {
          expect(info).toHaveBeenCalledTimes(2)
        })
        expect(info.mock.calls.map(([, metadata]) => metadata?.path)).toEqual([`${mountPath}/99999999`, `${mountPath}/99999999`])
      },
    )

    it.each([
      ["/api/dictionary?word=secret", "/api/dictionary"],
      ["/api/dictionary/?word=secret", "/api/dictionary/"],
    ])("router の / のルートの %s は、受けたとき・終わり・エラーのログの path がどれも %s になる", async (url, expectedPath) => {
      const info = vi.spyOn(logger, "info")
      const warn = vi.spyOn(logger, "warn")

      const res = await request(buildAppWithMountedRouters()).get(url)

      expect(res.status).toBe(404)
      expect(warn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: expectedPath }))
      await vi.waitFor(() => {
        expect(info).toHaveBeenCalledTimes(2)
      })
      expect(info.mock.calls.map(([, metadata]) => metadata?.path)).toEqual([expectedPath, expectedPath])
    })

    it.each(["/api/health", "/api/health/ready", "/api/health?probe=1"])("ログを書かないパスの %s では、アクセスログを書かない", async (url) => {
      const info = vi.spyOn(logger, "info")

      await request(buildAppWithMountedRouters()).get(url)

      expect(info).not.toHaveBeenCalled()
    })

    it("ログを書かないパスの下の /api/health/x では、アクセスログを書く（境界値）", async () => {
      const info = vi.spyOn(logger, "info")

      await request(buildAppWithMountedRouters()).get("/api/health/x")

      await vi.waitFor(() => {
        expect(info).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: "/api/health/x", statusCode: 404 }))
      })
    })
  })

  describe("異常系", () => {
    it.each(MOUNTED_RESOURCES)(
      "%s の router の中の想定外の例外は、エラーのログと終わりのログの path が mount 先を含むパスになる",
      async (_label, mountPath, headers) => {
        const error = vi.spyOn(logger, "error")
        const info = vi.spyOn(logger, "info")

        const res = await request(buildAppWithMountedRouters()).get(`${mountPath}/1/audio?q=taro`).set(headers)

        expect(res.status).toBe(500)
        expect(error).toHaveBeenCalledWith(expect.any(String), expect.any(Error), { method: "GET", path: `${mountPath}/1/audio` })
        await vi.waitFor(() => {
          expect(info).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: `${mountPath}/1/audio`, statusCode: 500 }))
        })
      },
    )

    it.each(MOUNTED_RESOURCES)(
      "%s の router の中で途中で切れたリクエストは、warn のログの path が mount 先を含むパスになる",
      async (_label, mountPath, headers) => {
        const warn = vi.spyOn(logger, "warn")

        await expect(request(buildAppWithMountedRouters()).get(`${mountPath}/1/wait?q=taro`).set(headers).timeout(100)).rejects.toThrow()

        await vi.waitFor(() => {
          expect(warn).toHaveBeenCalledWith(expect.any(String), { duration: expect.any(Number), method: "GET", path: `${mountPath}/1/wait` })
        })
      },
    )

    it("どの route にも当たらず Express が返した 404 も、終わりのログの path は要求のパスになる", async () => {
      const info = vi.spyOn(logger, "info")

      const res = await request(buildAppWithMountedRouters()).get("/api/attempt/1/unknown")

      expect(res.status).toBe(404)
      await vi.waitFor(() => {
        expect(info).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: "/api/attempt/1/unknown", statusCode: 404 }))
      })
    })
  })
})
