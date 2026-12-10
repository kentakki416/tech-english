import { buildAudioUrl, resolveAudioPublicUrlBase } from "../../src/lib/passage-audio"

describe("buildAudioUrl", () => {
  describe("正常系", () => {
    it.each([
      ["末尾のスラッシュなし", "http://localhost:8080/media"],
      ["末尾のスラッシュあり", "http://localhost:8080/media/"],
      ["末尾のスラッシュが 2 つ", "http://localhost:8080/media//"],
    ])("base の%sでも同じ URL になる", (_label, baseUrl) => {
      expect(buildAudioUrl(baseUrl, "passages/48/abc/1-0.mp3")).toBe("http://localhost:8080/media/passages/48/abc/1-0.mp3")
    })

    it("キーの先頭にスラッシュがあっても 1 つにする", () => {
      expect(buildAudioUrl("https://d111111abcdef8.cloudfront.net", "/passages/48/abc/1-0.mp3")).toBe(
        "https://d111111abcdef8.cloudfront.net/passages/48/abc/1-0.mp3",
      )
    })
  })
})

describe("resolveAudioPublicUrlBase", () => {
  describe("正常系", () => {
    it.each(["development", "test", "production"])("AUDIO_PUBLIC_URL_BASE があれば %s でもそれを使う", (nodeEnv) => {
      expect(
        resolveAudioPublicUrlBase({ audioPublicUrlBase: "https://d111111abcdef8.cloudfront.net", nodeEnv, port: 8080 }),
      ).toBe("https://d111111abcdef8.cloudfront.net")
    })

    it.each(["development", "test"])("%s で未設定ならローカルの /media（PORT を使う）", (nodeEnv) => {
      expect(resolveAudioPublicUrlBase({ audioPublicUrlBase: undefined, nodeEnv, port: 8090 })).toBe("http://localhost:8090/media")
    })
  })

  describe("異常系", () => {
    it("production で未設定ならローカルにフォールバックせず null", () => {
      expect(resolveAudioPublicUrlBase({ audioPublicUrlBase: undefined, nodeEnv: "production", port: 8080 })).toBeNull()
    })
  })
})
