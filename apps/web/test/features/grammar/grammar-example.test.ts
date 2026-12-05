import { buildExampleCodeLines } from "@/features/grammar/grammar-example"

const SEGMENTS = [
  { highlight: false, text: "Cached tokens " },
  { highlight: true, text: "are cleared" },
  { highlight: false, text: " when the user signs out." },
]

describe("buildExampleCodeLines", () => {
  describe("正常系", () => {
    it("英文の入った行だけに区切りを付け、前後の文字を残す", () => {
      const lines = buildExampleCodeLines({ code: "// Cached tokens are cleared when the user signs out.\nclearTokenCache()", en_segments: SEGMENTS })

      expect(lines).toEqual([
        {
          segments: [{ highlight: false, text: "// " }, ...SEGMENTS],
          text: "// Cached tokens are cleared when the user signs out.",
        },
        { segments: null, text: "clearTokenCache()" },
      ])
    })
  })

  describe("異常系", () => {
    it("code が無ければ空", () => {
      expect(buildExampleCodeLines({ code: null, en_segments: SEGMENTS })).toEqual([])
    })

    it("英文が入っていない code は、全部の行を印なしで出す", () => {
      expect(buildExampleCodeLines({ code: "clearCache()\nlogout()", en_segments: SEGMENTS })).toEqual([
        { segments: null, text: "clearCache()" },
        { segments: null, text: "logout()" },
      ])
    })
  })
})
