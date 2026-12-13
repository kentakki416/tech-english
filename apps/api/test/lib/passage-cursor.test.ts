import { decodePassageCursor, encodePassageCursor } from "../../src/lib/passage-cursor"

/**
 * 値を JSON にして base64url の文字列にする。形の違うカーソルを作るのに使う
 */
const encodeJson = (value: unknown): string => Buffer.from(JSON.stringify(value), "utf8").toString("base64url")

describe("encodePassageCursor / decodePassageCursor", () => {
  describe("正常系", () => {
    it.each(["newest", "easiest", "shortest"] as const)("%s で encode → 同じ並べ替えで decode すると元に戻る（ミリ秒まで）", (sort) => {
      const cursor = { id: 42, difficulty: 2 as const, publishedAt: new Date("2026-10-13T03:04:05.678Z"), wordCount: 350 }

      const encoded = encodePassageCursor(cursor, sort)

      expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/)
      expect(decodePassageCursor(encoded, sort)).toEqual(cursor)
    })
  })

  describe("異常系", () => {
    it("別の並べ替えで作った cursor なら null を返す", () => {
      const encoded = encodePassageCursor({ id: 42, difficulty: 2, publishedAt: new Date("2026-10-13T03:04:05.678Z"), wordCount: 350 }, "easiest")

      expect(decodePassageCursor(encoded, "shortest")).toBeNull()
    })

    const VALID_PAYLOAD = { id: 1, d: 1, pa: "2026-10-13T03:04:05.678Z", s: "newest", wc: 100 }

    it.each([
      ["空文字", ""],
      ["base64url でない", "%%%"],
      ["JSON でない", Buffer.from("not json", "utf8").toString("base64url")],
      ["id が無い", encodeJson({ ...VALID_PAYLOAD, id: undefined })],
      ["id が 0", encodeJson({ ...VALID_PAYLOAD, id: 0 })],
      ["id が整数でない", encodeJson({ ...VALID_PAYLOAD, id: 1.5 })],
      ["pa が日時でない", encodeJson({ ...VALID_PAYLOAD, pa: "yesterday" })],
      ["d が難易度でない", encodeJson({ ...VALID_PAYLOAD, d: 4 })],
      ["wc が負", encodeJson({ ...VALID_PAYLOAD, wc: -1 })],
      ["s が無い（並べ替えを足す前の cursor）", encodeJson({ id: 1, pa: "2026-10-13T03:04:05.678Z" })],
      ["admin の問題一覧のカーソル", encodeJson({ id: 1, na: true, ua: "2026-10-13T03:04:05.678Z" })],
      ["配列", encodeJson([1, "2026-10-13T03:04:05.678Z"])],
    ])("%sなら null を返す", (_label, value) => {
      expect(decodePassageCursor(value, "newest")).toBeNull()
    })
  })
})
