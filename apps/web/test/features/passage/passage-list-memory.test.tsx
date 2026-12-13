import { readRememberedPassageListPath, rememberPassageListCondition } from "@/features/passage/passage-list-memory"
import { DEFAULT_PASSAGE_LIST_CONDITION } from "@/features/passage/passage-query"

describe("passage-list-memory", () => {
  afterEach(() => {
    window.sessionStorage.clear()
    vi.restoreAllMocks()
  })

  describe("正常系", () => {
    it("覚えた絞り込みと並べ替えを付けた一覧の URL を返す", () => {
      rememberPassageListCondition({ difficulty: [1], sort: "easiest", tag: ["react"], unattemptedOnly: true })

      expect(readRememberedPassageListPath()).toBe("/passages?tag=react&difficulty=1&unattempted_only=true&sort=easiest")
    })

    it("条件の無い一覧を開くと、前に覚えた条件を残さず /passages を返す", () => {
      rememberPassageListCondition({ ...DEFAULT_PASSAGE_LIST_CONDITION, difficulty: [1] })
      rememberPassageListCondition(DEFAULT_PASSAGE_LIST_CONDITION)

      expect(readRememberedPassageListPath()).toBe("/passages")
    })
  })

  describe("異常系", () => {
    it("覚えていなければ /passages を返す", () => {
      expect(readRememberedPassageListPath()).toBe("/passages")
    })

    it("一覧の URL として不正な値を覚えていたら /passages を返す", () => {
      window.sessionStorage.setItem("passage-list-query", "difficulty=9")

      expect(readRememberedPassageListPath()).toBe("/passages")
    })

    it("sessionStorage が使えなくても、覚えるときに例外にせず、読むと /passages を返す", () => {
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("QuotaExceededError")
      })
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("SecurityError")
      })

      expect(() => rememberPassageListCondition({ ...DEFAULT_PASSAGE_LIST_CONDITION, difficulty: [1] })).not.toThrow()
      expect(readRememberedPassageListPath()).toBe("/passages")
    })
  })
})
