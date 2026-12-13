import {
  buildPassageListPath,
  buildPassageSearchParams,
  buildRandomPassagePath,
  buildRandomPassageSearchParams,
  DEFAULT_PASSAGE_LIST_CONDITION,
  EMPTY_PASSAGE_FILTER,
  isPassageFilterActive,
  parsePassageSearchParams,
  type PassageFilterQuery,
  type PassageListCondition,
} from "@/features/passage/passage-query"

describe("parsePassageSearchParams", () => {
  describe("正常系", () => {
    it("URLSearchParams の絞り込みと並べ替えを読む", () => {
      const searchParams = new URLSearchParams("difficulty=1,3&tag=react&unattempted_only=true&sort=shortest")
      expect(parsePassageSearchParams(searchParams)).toEqual({
        difficulty: [1, 3],
        sort: "shortest",
        tag: ["react"],
        unattemptedOnly: true,
      })
    })

    it("page の searchParams で同じキーが複数あるときは最初の値を使う", () => {
      expect(parsePassageSearchParams({ difficulty: ["2", "3"], sort: ["easiest", "shortest"], tag: undefined })).toEqual({
        ...DEFAULT_PASSAGE_LIST_CONDITION,
        difficulty: [2],
        sort: "easiest",
      })
    })

    it("条件が無ければ絞り込みなし・新しい順", () => {
      expect(parsePassageSearchParams({})).toEqual(DEFAULT_PASSAGE_LIST_CONDITION)
    })
  })

  describe("異常系", () => {
    it.each([
      ["難易度が範囲外", "difficulty=9"],
      ["並べ替えが無い値", "sort=popular&difficulty=1"],
    ])("%s など、検証に失敗したら絞り込みなし・新しい順にする", (_label, query) => {
      expect(parsePassageSearchParams(new URLSearchParams(query))).toEqual(DEFAULT_PASSAGE_LIST_CONDITION)
    })
  })
})

describe("buildPassageSearchParams", () => {
  describe("正常系", () => {
    it("複数選択は並べ替え、同じ条件を同じ文字列にする", () => {
      const params = buildPassageSearchParams({
        cursor: "abc",
        difficulty: [3, 1],
        sort: "easiest",
        tag: ["typescript", "react"],
        unattemptedOnly: true,
      })
      expect(params.toString()).toBe("tag=react%2Ctypescript&difficulty=1%2C3&unattempted_only=true&sort=easiest&cursor=abc")
    })

    it("空の条件と既定の並べ替え（新しい順）は付けない", () => {
      expect(buildPassageSearchParams(EMPTY_PASSAGE_FILTER).toString()).toBe("")
      expect(buildPassageSearchParams(DEFAULT_PASSAGE_LIST_CONDITION).toString()).toBe("")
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
      expect(buildPassageListPath(DEFAULT_PASSAGE_LIST_CONDITION)).toBe("/passages")
    })

    it("絞り込みと並べ替えをクエリにする", () => {
      expect(buildPassageListPath({ ...DEFAULT_PASSAGE_LIST_CONDITION, sort: "shortest", unattemptedOnly: true }))
        .toBe("/passages?unattempted_only=true&sort=shortest")
    })
  })
})

describe("buildRandomPassageSearchParams", () => {
  describe("正常系", () => {
    it("一覧の条件を渡されても、未挑戦のみと並べ替えは付けない", () => {
      const condition: PassageListCondition = { ...DEFAULT_PASSAGE_LIST_CONDITION, difficulty: [1], sort: "easiest", unattemptedOnly: true }
      expect(buildRandomPassageSearchParams(condition).toString()).toBe("difficulty=1")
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

    it("何も選んでいなければ false。並べ替えは絞り込みに数えない", () => {
      const sortedCondition: PassageListCondition = { ...DEFAULT_PASSAGE_LIST_CONDITION, sort: "shortest" }
      expect(isPassageFilterActive(EMPTY_PASSAGE_FILTER)).toBe(false)
      expect(isPassageFilterActive(sortedCondition)).toBe(false)
    })
  })
})
