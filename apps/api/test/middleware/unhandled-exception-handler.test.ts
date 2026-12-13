import http from "node:http"
import type { AddressInfo } from "node:net"

import express from "express"
import request from "supertest"

import { LoggerFactory } from "@repo/logger"

import { unhandledExceptionHandler } from "../../src/middleware/unhandled-exception-handler"

/**
 * 送る前・送っている途中・送り終えた後に例外を投げるルートと、unhandledExceptionHandler を登録したテスト用の app を作る
 */
const buildAppThrowingErrors = (): express.Express => {
  const app = express()
  app.get("/before-send", () => {
    throw new Error("db down")
  })
  app.get("/while-sending", (_req, res) => {
    res.status(200).write("partial")
    throw new Error("stream failed")
  })
  app.get("/after-send", (_req, res) => {
    res.status(200).json({ ok: true })
    throw new Error("after response")
  })
  app.use(unhandledExceptionHandler)
  return app
}

/**
 * express.json() の既定の body の上限（100kb）
 */
const JSON_BODY_LIMIT_BYTES = 100 * 1024

/**
 * express.json() で読んだ body をそのまま返すルートと、unhandledExceptionHandler を登録したテスト用の app を作る
 */
const buildAppEchoingJsonBody = (): express.Express => {
  const app = express()
  app.use(express.json())
  app.post("/echo", (req, res) => {
    res.status(200).json(req.body)
  })
  app.use(unhandledExceptionHandler)
  return app
}

/**
 * `{"text":"aaa…"}` の形で、ちょうど byteLength バイトの JSON の文字列を作る
 */
const buildJsonBodyOfBytes = (byteLength: number): string => {
  const prefix = "{\"text\":\""
  const suffix = "\"}"
  return `${prefix}${"a".repeat(byteLength - prefix.length - suffix.length)}${suffix}`
}

/**
 * 同じ接続を使い回す agent で GET し、ステータスを返す
 */
const getWithAgent = async (agent: http.Agent, port: number, path: string): Promise<number | undefined> =>
  new Promise((resolve, reject) => {
    http
      .get({ agent, path, port }, (res) => {
        res.resume()
        res.on("end", () => resolve(res.statusCode))
      })
      .on("error", reject)
  })

afterEach(() => {
  vi.restoreAllMocks()
})

describe("unhandledExceptionHandler", () => {
  describe("正常系", () => {
    it("レスポンスを送る前の例外は 500 を返す", async () => {
      const res = await request(buildAppThrowingErrors()).get("/before-send")

      expect(res.status).toBe(500)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 500 })
    })

    it("レスポンスを送っている途中の例外は、ログに残して接続を切る", async () => {
      const error = vi.spyOn(LoggerFactory.getLogger(), "error")

      await expect(request(buildAppThrowingErrors()).get("/while-sending")).rejects.toThrow()

      expect(error).toHaveBeenCalledTimes(1)
      expect(error).toHaveBeenCalledWith(expect.any(String), expect.any(Error), { method: "GET", path: "/while-sending" })
    })

    it("レスポンスを送り終えた後の例外は、ログに残すだけで、同じ接続で次のリクエストも受ける", async () => {
      const error = vi.spyOn(LoggerFactory.getLogger(), "error")
      const server = buildAppThrowingErrors().listen(0)
      const agent = new http.Agent({ keepAlive: true, maxSockets: 1 })
      let connectionCount = 0
      server.on("connection", () => {
        connectionCount += 1
      })

      try {
        const { port } = server.address() as AddressInfo
        const first = await getWithAgent(agent, port, "/after-send")
        const second = await getWithAgent(agent, port, "/after-send")

        expect(first).toBe(200)
        expect(second).toBe(200)
        expect(connectionCount).toBe(1)
        expect(error).toHaveBeenCalledTimes(2)
        expect(error).toHaveBeenCalledWith(expect.any(String), expect.any(Error), { method: "GET", path: "/after-send" })
      } finally {
        agent.destroy()
        await new Promise((resolve) => server.close(resolve))
      }
    })

    it("上限（100KB）ちょうどの JSON の body は、読んでルートに渡す", async () => {
      const body = buildJsonBodyOfBytes(JSON_BODY_LIMIT_BYTES)

      const res = await request(buildAppEchoingJsonBody()).post("/echo").set("Content-Type", "application/json").send(body)

      expect(res.status).toBe(200)
      expect(res.body).toEqual(JSON.parse(body))
    })

    it.each([
      ["JSON として読めない", 400, "application/json", "{\"text\":"],
      ["上限（100KB）より 1 バイト大きい", 413, "application/json", buildJsonBodyOfBytes(JSON_BODY_LIMIT_BYTES + 1)],
      ["charset が latin1 の", 415, "application/json; charset=latin1", "{\"text\":\"a\"}"],
    ])("%s body は %i を返し、error のログに出さない", async (_label, status, contentType, body) => {
      const error = vi.spyOn(LoggerFactory.getLogger(), "error")

      const res = await request(buildAppEchoingJsonBody()).post("/echo").set("Content-Type", contentType).send(body)

      expect(res.status).toBe(status)
      expect(res.body).toEqual({ error: expect.any(String), status_code: status })
      expect(error).not.toHaveBeenCalled()
    })

    it("expose を持たない 4xx のエラー（Stripe の StripeError の形）は、body を読めないエラーとみなさず 500 を返す", async () => {
      const app = express()
      app.post("/stripe", () => {
        throw Object.assign(new Error("card declined"), { statusCode: 402, type: "StripeCardError" })
      })
      app.use(unhandledExceptionHandler)

      const res = await request(app).post("/stripe")

      expect(res.status).toBe(500)
    })
  })
})
