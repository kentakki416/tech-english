import { describeDatabaseTarget, verifyDatabaseTarget } from "../../../src/lib/passage-transfer"

describe("describeDatabaseTarget", () => {
  describe("正常系", () => {
    it("host:port/db を返し、ユーザー名・パスワード・クエリを含めない", () => {
      expect(describeDatabaseTarget("postgresql://postgres:secret@localhost:5433/tech-english_dev?sslmode=require"))
        .toBe("localhost:5433/tech-english_dev")
    })

    it("ポートが無ければ 5432 にする", () => {
      expect(describeDatabaseTarget("postgres://user:secret@db.example.com/app")).toBe("db.example.com:5432/app")
    })
  })

  describe("異常系", () => {
    it("接続文字列が無い・URL でなければ throw する", () => {
      expect(() => describeDatabaseTarget(undefined)).toThrow("DATABASE_URL is not set")
      expect(() => describeDatabaseTarget("not a url")).toThrow("DATABASE_URL is not a valid URL")
    })
  })
})

describe("verifyDatabaseTarget", () => {
  describe("正常系", () => {
    it("指定が無い・同じ接続先なら何もしない", () => {
      expect(() => verifyDatabaseTarget(null, "localhost:5433/a")).not.toThrow()
      expect(() => verifyDatabaseTarget("localhost:5433/a", "localhost:5433/a")).not.toThrow()
    })
  })

  describe("異常系", () => {
    it("接続先が違えば throw する", () => {
      expect(() => verifyDatabaseTarget("db.example.com:5432/app", "localhost:5433/a"))
        .toThrow("--target=db.example.com:5432/app does not match the database this task connects to (localhost:5433/a)")
    })
  })
})
