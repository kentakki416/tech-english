import { resolveTestDbName, resolveTestRedisDb } from "./test-connection"

describe("resolveTestDbName", () => {
  describe("正常系", () => {
    it.each([undefined, ""])("TEST_DB_NAME が %j なら tech-english_test を返す", (testDbName) => {
      expect(resolveTestDbName(testDbName)).toBe("tech-english_test")
    })

    it("_test で終わる名前ならそのまま返す", () => {
      expect(resolveTestDbName("tech-english_grammar_test")).toBe("tech-english_grammar_test")
    })
  })

  describe("異常系", () => {
    it.each([
      "tech-english_dev",
      "tech-english_test_dev",
      "tech-english_TEST",
      "_test",
      "tech-english_dev?application_name=x_test",
      "postgresql://postgres:password@localhost:5433/tech-english_x_test",
    ])("%s なら throw する", (testDbName) => {
      expect(() => resolveTestDbName(testDbName)).toThrow()
    })
  })
})

describe("resolveTestRedisDb", () => {
  describe("正常系", () => {
    it.each([undefined, ""])("TEST_REDIS_DB が %j なら 1 を返す", (testRedisDb) => {
      expect(resolveTestRedisDb(testRedisDb)).toBe(1)
    })

    it.each([
      ["1", 1],
      ["15", 15],
    ])("%s なら %i を返す", (testRedisDb, expected) => {
      expect(resolveTestRedisDb(testRedisDb)).toBe(expected)
    })
  })

  describe("異常系", () => {
    it.each(["0", "16", "-1", "1.5", "2 ", "two"])("%j なら throw する", (testRedisDb) => {
      expect(() => resolveTestRedisDb(testRedisDb)).toThrow()
    })
  })
})
