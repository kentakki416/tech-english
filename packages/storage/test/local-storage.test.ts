import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { createStorage } from "../src"

describe("LocalStorage", () => {
  let baseDir: string

  beforeEach(async () => {
    baseDir = await mkdtemp(join(tmpdir(), "local-storage-"))
  })

  afterEach(async () => {
    await rm(baseDir, { force: true, recursive: true })
  })

  describe("save", () => {
    describe("正常系", () => {
      it("baseDir の下の key のパスに書き、publicUrlPrefix と key をつないだ URL を返す", async () => {
        const storage = createStorage({ baseDir, publicUrlPrefix: "http://localhost:8080/media", type: "local" })

        const url = await storage.save("audio/1.mp3", Buffer.from("mp3"))

        expect(url).toBe("http://localhost:8080/media/audio/1.mp3")
        expect(await readFile(join(baseDir, "audio/1.mp3"), "utf8")).toBe("mp3")
      })

      it("publicUrlPrefix が / で終わっても、URL の / を重ねない", async () => {
        const storage = createStorage({ baseDir, publicUrlPrefix: "http://localhost:8080/media//", type: "local" })

        const url = await storage.save("audio/1.mp3", Buffer.from("mp3"))

        expect(url).toBe("http://localhost:8080/media/audio/1.mp3")
      })

      it.each(["..cache/1.mp3", "audio/..1.mp3", "..1.mp3"])("`..` で始まる名前を含む key %j でも、baseDir の中なら書く", async (key) => {
        const storage = createStorage({ baseDir, publicUrlPrefix: "http://localhost:8080/media", type: "local" })

        await storage.save(key, Buffer.from("mp3"))

        expect(await readFile(join(baseDir, key), "utf8")).toBe("mp3")
      })
    })

    describe("異常系", () => {
      it.each(["../outside.mp3", "audio/../../outside.mp3", "..", "", "."])("baseDir の外か baseDir そのものを指す key %j は throw する", async (key) => {
        const storage = createStorage({ baseDir: join(baseDir, "media"), publicUrlPrefix: "http://localhost:8080/media", type: "local" })

        await expect(storage.save(key, Buffer.from("mp3"))).rejects.toThrow("path traversal")
      })

      it.each(["..\\outside.mp3", "%2e%2e/outside.mp3"])("key %j は、baseDir の中のその名前のパスに書き、外には書かない", async (key) => {
        const mediaDir = join(baseDir, "media")
        const storage = createStorage({ baseDir: mediaDir, publicUrlPrefix: "http://localhost:8080/media", type: "local" })

        await storage.save(key, Buffer.from("mp3"))

        expect(await readFile(join(mediaDir, key), "utf8")).toBe("mp3")
        await expect(readFile(join(baseDir, "outside.mp3"))).rejects.toThrow()
      })

      it("baseDir の外のファイルの絶対パスを key にしても、baseDir の中に書き、外には書かない", async () => {
        const mediaDir = join(baseDir, "media")
        const outsidePath = join(baseDir, "outside.mp3")
        const storage = createStorage({ baseDir: mediaDir, publicUrlPrefix: "http://localhost:8080/media", type: "local" })

        await storage.save(outsidePath, Buffer.from("mp3"))

        expect(await readFile(join(mediaDir, outsidePath), "utf8")).toBe("mp3")
        await expect(readFile(outsidePath)).rejects.toThrow()
      })
    })
  })

  describe("delete", () => {
    describe("正常系", () => {
      it("`..` で始まる名前の key のファイルも消す", async () => {
        const storage = createStorage({ baseDir, publicUrlPrefix: "http://localhost:8080/media", type: "local" })
        await storage.save("..cache/1.mp3", Buffer.from("mp3"))

        await storage.delete("..cache/1.mp3")

        await expect(readFile(join(baseDir, "..cache/1.mp3"))).rejects.toThrow()
      })
    })

    describe("異常系", () => {
      it("baseDir の外を指す key は throw する", async () => {
        const storage = createStorage({ baseDir: join(baseDir, "media"), publicUrlPrefix: "http://localhost:8080/media", type: "local" })

        await expect(storage.delete("../outside.mp3")).rejects.toThrow("path traversal")
      })
    })
  })
})
