import { buildWordAudioKey, calculateWordTextHash } from "../../../src/lib/audio"

describe("calculateWordTextHash", () => {
  describe("正常系", () => {
    it("同じ voice と音声合成に渡す文なら同じ値（SHA-256 の 16 進）", () => {
      const hash = calculateWordTextHash({ speechText: "escape hatch", voiceId: "Joanna" })

      expect(hash).toMatch(/^[0-9a-f]{64}$/)
      expect(calculateWordTextHash({ speechText: "escape hatch", voiceId: "Joanna" })).toBe(hash)
    })

    it("voice か音声合成に渡す文が違えば違う値（voice・読ませ方を変えると保存キーも変わる）", () => {
      const hash = calculateWordTextHash({ speechText: "cache", voiceId: "Joanna" })

      expect(calculateWordTextHash({ speechText: "cache", voiceId: "Matthew" })).not.toBe(hash)
      expect(calculateWordTextHash({ speechText: "cache", voiceId: "fake:Joanna" })).not.toBe(hash)
      expect(calculateWordTextHash({ speechText: "queue", voiceId: "Joanna" })).not.toBe(hash)
      expect(calculateWordTextHash({ speechText: "<speak><w role=\"amazon:NN\">cache</w></speak>", voiceId: "Joanna" })).not.toBe(hash)
    })
  })

  describe("異常系", () => {
    it("voice と音声合成に渡す文の区切りがずれても同じ値にならない（改行で区切る）", () => {
      expect(calculateWordTextHash({ speechText: "b", voiceId: "a" })).not.toBe(calculateWordTextHash({ speechText: "", voiceId: "a\nb" }))
    })
  })
})

describe("buildWordAudioKey", () => {
  describe("正常系", () => {
    it("words/{text_hash}.mp3", () => {
      expect(buildWordAudioKey("abc123")).toBe("words/abc123.mp3")
    })
  })
})
