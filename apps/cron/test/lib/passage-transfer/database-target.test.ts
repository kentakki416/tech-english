import { describeDatabaseTarget, verifyDatabaseTarget } from "../../../src/lib/passage-transfer"

describe("describeDatabaseTarget", () => {
  describe("正常系", () => {
    it("user@host:port/db を返し、パスワード・クエリを含めない", () => {
      expect(describeDatabaseTarget("postgresql://postgres:secret@localhost:5433/tech-english_dev?sslmode=require"))
        .toBe("postgres@localhost:5433/tech-english_dev")
    })

    it("ホストと DB 名が同じでも、ユーザー名（PlanetScale のブランチ）が違えば別の接続先になる", () => {
      const mainBranch = describeDatabaseTarget("postgresql://postgres.main123:secret@aws.example.psdb.cloud:5432/postgres")
      const devBranch = describeDatabaseTarget("postgresql://postgres.dev456:secret@aws.example.psdb.cloud:5432/postgres")

      expect(mainBranch).toBe("postgres.main123@aws.example.psdb.cloud:5432/postgres")
      expect(devBranch).not.toBe(mainBranch)
    })

    it("ユーザー名が無ければ host:port/db、ポートが無ければ 5432 にする", () => {
      expect(describeDatabaseTarget("postgres://db.example.com/app")).toBe("db.example.com:5432/app")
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
