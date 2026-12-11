import { AUDIO_STATUSES } from "../../src/const/audio"
import { buildSentenceClip, convertToUserAudioStatus, isAudioStatus, resolveAudioStatus } from "../../src/rules/audio"
import type { AudioStatus, PassageAudio, PassageAudioManifest } from "../../src/types/audio"

const PUBLISHED_AT = new Date("2026-10-12T03:00:00.000Z")

const PUBLISHED_PASSAGE = { publishedAt: PUBLISHED_AT, status: "published" as const }

/**
 * 問題の公開の 1 時間後に作った ready の音声を作り、overrides の項目で上書きする
 */
const buildAudio = (
  overrides: Partial<Pick<PassageAudio, "manifest" | "status" | "updatedAt">> = {},
): Pick<PassageAudio, "manifest" | "status" | "updatedAt"> => ({
  manifest: { blocks: [] },
  status: "ready",
  updatedAt: new Date("2026-10-12T04:00:00.000Z"),
  ...overrides,
})

/**
 * ブロック 1 の 2 パート（2 文目からパート 2）と、ブロック 4 の単語の無いパート
 */
const MANIFEST: PassageAudioManifest = {
  blocks: [
    {
      blockIndex: 1,
      parts: [
        { durationMs: 2000, key: "passages/1/h/1-0.mp3", words: [[0, 400, 0, 7], [400, 900, 8, 11], [900, 2000, 12, 21]] },
        { durationMs: 1500, key: "passages/1/h/1-1.mp3", words: [[0, 700, 23, 27], [700, 1500, 28, 36]] },
      ],
    },
    { blockIndex: 4, parts: [{ durationMs: 500, key: "passages/1/h/4-0.mp3", words: [] }] },
  ],
}

describe("isAudioStatus", () => {
  describe("正常系", () => {
    it.each(AUDIO_STATUSES)("%s は音声の状態の値である", (value) => {
      expect(isAudioStatus(value)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["", "collected", "Ready", "published"])("%j は音声の状態の値ではない", (value) => {
      expect(isAudioStatus(value)).toBe(false)
    })
  })
})

describe("resolveAudioStatus", () => {
  describe("正常系", () => {
    it("ready で、公開中の問題で、音声を作った時刻が公開日時より後なら ready", () => {
      expect(resolveAudioStatus(buildAudio({ updatedAt: new Date("2026-10-12T04:00:00.000Z") }), PUBLISHED_PASSAGE)).toBe("ready")
    })

    it("ready で、音声を作った時刻と公開日時が同じなら ready（境界値）", () => {
      expect(resolveAudioStatus(buildAudio({ updatedAt: PUBLISHED_AT }), PUBLISHED_PASSAGE)).toBe("ready")
    })

    it.each<AudioStatus>(["pending", "generating", "failed"])("%s はそのまま返す", (status) => {
      expect(resolveAudioStatus(buildAudio({ status }), PUBLISHED_PASSAGE)).toBe(status)
    })

    it.each<AudioStatus>(["pending", "generating", "failed"])("非公開に戻した問題でも %s はそのまま返す", (status) => {
      expect(resolveAudioStatus(buildAudio({ status }), { ...PUBLISHED_PASSAGE, status: "draft" })).toBe(status)
    })
  })

  describe("異常系", () => {
    it("音声の行が無ければ pending", () => {
      expect(resolveAudioStatus(null, PUBLISHED_PASSAGE)).toBe("pending")
    })

    it("ready でも、音声を作った後に公開し直されていれば pending（1 ミリ秒前。境界値）", () => {
      expect(resolveAudioStatus(buildAudio({ updatedAt: new Date(PUBLISHED_AT.getTime() - 1) }), PUBLISHED_PASSAGE)).toBe("pending")
    })

    it("ready でも、公開日時が null なら pending", () => {
      expect(resolveAudioStatus(buildAudio(), { publishedAt: null, status: "published" })).toBe("pending")
    })

    it("ready でも、マニフェストが無ければ pending", () => {
      expect(resolveAudioStatus(buildAudio({ manifest: null }), PUBLISHED_PASSAGE)).toBe("pending")
    })

    it.each(["draft", "rejected"] as const)(
      "ready でも、問題が %s（非公開に戻した）なら、音声を作った後に公開し直されていなくても pending（published_at は残り、下書きのまま本文を直せるため）",
      (status) => {
        expect(resolveAudioStatus(buildAudio({ updatedAt: new Date("2026-10-12T04:00:00.000Z") }), { ...PUBLISHED_PASSAGE, status })).toBe("pending")
      },
    )
  })
})

describe("convertToUserAudioStatus", () => {
  describe("正常系", () => {
    it("generating は pending にする", () => {
      expect(convertToUserAudioStatus("generating")).toBe("pending")
    })

    it.each<AudioStatus>(["pending", "ready", "failed"])("%s はそのまま返す", (status) => {
      expect(convertToUserAudioStatus(status)).toBe(status)
    })
  })
})

describe("buildSentenceClip", () => {
  describe("正常系", () => {
    it("範囲に収まる単語の、最初の単語の始めから最後の単語の終わりまで", () => {
      expect(buildSentenceClip(MANIFEST, { blockIndex: 1, endOffset: 22, startOffset: 0 }))
        .toEqual({ endMs: 2000, key: "passages/1/h/1-0.mp3", startMs: 0 })
      expect(buildSentenceClip(MANIFEST, { blockIndex: 1, endOffset: 36, startOffset: 23 }))
        .toEqual({ endMs: 1500, key: "passages/1/h/1-1.mp3", startMs: 0 })
    })

    it("範囲の境目にかかる単語（一部だけ入る）は含めない（境界値）", () => {
      expect(buildSentenceClip(MANIFEST, { blockIndex: 1, endOffset: 20, startOffset: 1 }))
        .toEqual({ endMs: 900, key: "passages/1/h/1-0.mp3", startMs: 400 })
      expect(buildSentenceClip(MANIFEST, { blockIndex: 1, endOffset: 21, startOffset: 8 }))
        .toEqual({ endMs: 2000, key: "passages/1/h/1-0.mp3", startMs: 400 })
    })
  })

  describe("異常系", () => {
    it("ブロックがマニフェストに無ければ null（code のブロックなど）", () => {
      expect(buildSentenceClip(MANIFEST, { blockIndex: 3, endOffset: 10, startOffset: 0 })).toBeNull()
    })

    it("範囲に単語が無ければ null", () => {
      expect(buildSentenceClip(MANIFEST, { blockIndex: 4, endOffset: 10, startOffset: 0 })).toBeNull()
      expect(buildSentenceClip(MANIFEST, { blockIndex: 1, endOffset: 5, startOffset: 1 })).toBeNull()
    })

    it("範囲の単語が 2 つのパートにまたがれば null", () => {
      expect(buildSentenceClip(MANIFEST, { blockIndex: 1, endOffset: 36, startOffset: 12 })).toBeNull()
    })
  })
})
