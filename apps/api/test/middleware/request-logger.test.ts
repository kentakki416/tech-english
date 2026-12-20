import express, { Router } from "express"
import request from "supertest"

import { notFoundError } from "@repo/errors"
import { LoggerFactory } from "@repo/logger"

import { sendError } from "../../src/lib/send-error"
import { logRequest } from "../../src/middleware/request-logger"
import { unhandledExceptionHandler } from "../../src/middleware/unhandled-exception-handler"

/**
 * 本番と同じく logRequest の後に router を mount し、最後に unhandledExceptionHandler を置いたテスト用の app を作る。
 * `/api/attempt/:id` は 404 の業務エラー、`/api/attempt/:id/audio` は想定外の例外、`/api/dictionary` の `/` は 404 の業務エラーを返す。
 * ほかのパスはどの route にも当たらず、Express が 404 を返す
 */
const buildAppWithMountedRouters = (): express.Express => {
  const app = express()
  app.use(logRequest)

  const attempt = Router()
  attempt.get("/:id", (req, res) => sendError(req, res, notFoundError("Attempt not found")))
  attempt.get("/:id/audio", () => {
    throw new Error("db down")
  })
  app.use("/api/attempt", attempt)

  const dictionary = Router()
  dictionary.get("/", (req, res) => sendError(req, res, notFoundError("Word not found")))
  app.use("/api/dictionary", dictionary)

  app.use(unhandledExceptionHandler)
  return app
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("logRequest", () => {
  describe("正常系", () => {
    it("router の中の業務エラーは、エラーのログと終わりのログの path が mount のパスを含む全体のパスになる", async () => {
      const info = vi.spyOn(LoggerFactory.getLogger(), "info")
      const warn = vi.spyOn(LoggerFactory.getLogger(), "warn")

      const res = await request(buildAppWithMountedRouters()).get("/api/attempt/99999999")

      expect(res.status).toBe(404)
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: "/api/attempt/99999999" }))
      await vi.waitFor(() => {
        expect(info).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: "/api/attempt/99999999", statusCode: 404 }))
      })
    })

    it("router の / のルートは、受けたときと終わりのログ・エラーのログの path が同じ mount のパスになり、クエリを含めない", async () => {
      const info = vi.spyOn(LoggerFactory.getLogger(), "info")
      const warn = vi.spyOn(LoggerFactory.getLogger(), "warn")

      const res = await request(buildAppWithMountedRouters()).get("/api/dictionary?word=secret")

      expect(res.status).toBe(404)
      expect(warn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: "/api/dictionary" }))
      await vi.waitFor(() => {
        expect(info).toHaveBeenCalledTimes(2)
      })
      expect(info.mock.calls.map(([, metadata]) => metadata?.path)).toEqual(["/api/dictionary", "/api/dictionary"])
    })
  })

  describe("異常系", () => {
    it("router の中の想定外の例外は、エラーのログと終わりのログの path が mount のパスを含む全体のパスになる", async () => {
      const error = vi.spyOn(LoggerFactory.getLogger(), "error")
      const info = vi.spyOn(LoggerFactory.getLogger(), "info")

      const res = await request(buildAppWithMountedRouters()).get("/api/attempt/1/audio")

      expect(res.status).toBe(500)
      expect(error).toHaveBeenCalledWith(expect.any(String), expect.any(Error), { method: "GET", path: "/api/attempt/1/audio" })
      await vi.waitFor(() => {
        expect(info).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: "/api/attempt/1/audio", statusCode: 500 }))
      })
    })

    it("どの route にも当たらず Express が返した 404 も、終わりのログの path は要求のパスになる", async () => {
      const info = vi.spyOn(LoggerFactory.getLogger(), "info")

      const res = await request(buildAppWithMountedRouters()).get("/api/attempt/1/unknown")

      expect(res.status).toBe(404)
      await vi.waitFor(() => {
        expect(info).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: "/api/attempt/1/unknown", statusCode: 404 }))
      })
    })
  })
})
