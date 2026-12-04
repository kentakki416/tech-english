import {
  buildPassageListPath,
  buildPassageSearchParams,
  buildRandomPassagePath,
  EMPTY_PASSAGE_FILTER,
  isPassageFilterActive,
  parsePassageSearchParams,
  type PassageFilterQuery,
} from "@/features/passage/passage-query"

describe("parsePassageSearchParams", () => {
  describe("正常系", () => {
    it("URLSearchParams の絞り込みを読む", () => {
      const searchParams = new URLSearchParams("difficulty=1,3&tag=react&unattempted_only=true")
      expect(parsePassageSearchParams(searchParams)).toEqual({
        difficulty: [1, 3],
        tag: ["react"],
        unattemptedOnly: true,
      })
    })

    it("page の searchParams で同じキーが複数あるときは最初の値を使う", () => {
      expect(parsePassageSearchParams({ difficulty: ["2", "3"], tag: undefined })).toEqual({
        ...EMPTY_PASSAGE_FILTER,
        difficulty: [2],
      })
    })

    it("条件が無ければ絞り込みなし", () => {
      expect(parsePassageSearchParams({})).toEqual(EMPTY_PASSAGE_FILTER)
    })
  })

  describe("異常系", () => {
    it("難易度が範囲外など、検証に失敗したら絞り込みなしにする", () => {
      expect(parsePassageSearchParams(new URLSearchParams("difficulty=9"))).toEqual(EMPTY_PASSAGE_FILTER)
    })
  })
})

describe("buildPassageSearchParams", () => {
  describe("正常系", () => {
    it("複数選択は並べ替え、同じ条件を同じ文字列にする", () => {
      const params = buildPassageSearchParams({
        cursor: "abc",
        difficulty: [3, 1],
        tag: ["typescript", "react"],
        unattemptedOnly: true,
      })
      expect(params.toString()).toBe("tag=react%2Ctypescript&difficulty=1%2C3&unattempted_only=true&cursor=abc")
    })

    it("空の条件は付けない", () => {
      expect(buildPassageSearchParams(EMPTY_PASSAGE_FILTER).toString()).toBe("")
    })

    it("limit は渡したときだけ付ける", () => {
      expect(buildPassageSearchParams({ ...EMPTY_PASSAGE_FILTER, limit: 50 }).toString()).toBe("limit=50")
      expect(buildPassageSearchParams({ ...EMPTY_PASSAGE_FILTER, cursor: "abc", limit: 50 }).toString()).toBe("cursor=abc&limit=50")
    })
  })
})

describe("buildPassageListPath", () => {
  describe("正常系", () => {
    it("条件が無ければクエリを付けない", () => {
      expect(buildPassageListPath(EMPTY_PASSAGE_FILTER)).toBe("/passages")
    })

    it("条件をクエリにする", () => {
      expect(buildPassageListPath({ ...EMPTY_PASSAGE_FILTER, unattemptedOnly: true })).toBe("/passages?unattempted_only=true")
    })
  })
})

describe("buildRandomPassagePath", () => {
  describe("正常系", () => {
    it("未挑戦のみは付けない", () => {
      expect(buildRandomPassagePath({ difficulty: [2], tag: [], unattemptedOnly: true })).toBe("/passages/random?difficulty=2")
    })

    it("未挑戦のみだけなら、クエリを付けない", () => {
      expect(buildRandomPassagePath({ ...EMPTY_PASSAGE_FILTER, unattemptedOnly: true })).toBe("/passages/random")
    })
  })
})

describe("isPassageFilterActive", () => {
  describe("正常系", () => {
    it.each<[string, PassageFilterQuery]>([
      ["難易度", { ...EMPTY_PASSAGE_FILTER, difficulty: [1] }],
      ["タグ", { ...EMPTY_PASSAGE_FILTER, tag: ["react"] }],
      ["未挑戦のみ", { ...EMPTY_PASSAGE_FILTER, unattemptedOnly: true }],
    ])("%s を選んでいれば true", (_label, filter) => {
      expect(isPassageFilterActive(filter)).toBe(true)
    })

    it("何も選んでいなければ false", () => {
      expect(isPassageFilterActive(EMPTY_PASSAGE_FILTER)).toBe(false)
    })
  })
})
