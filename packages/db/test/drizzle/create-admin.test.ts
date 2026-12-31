import { spawnSync } from "node:child_process"
import path from "node:path"

const PACKAGE_DIR = path.resolve(__dirname, "../..")

/**
 * 繋がらない DB（127.0.0.1 の 1 番ポート）に向けて admin:create のコマンドを email を付けて動かし、終了コードと標準出力・標準エラー出力を返す
 */
const runCreateAdminAgainstUnreachableDatabase = (email: string) => {
  const commandResult = spawnSync(
    path.join(PACKAGE_DIR, "node_modules/.bin/tsx"),
    ["drizzle/create-admin.ts", "--email", email],
    {
      cwd: PACKAGE_DIR,
      encoding: "utf8",
      env: { ...process.env, DATABASE_URL: "postgresql://postgres:password@127.0.0.1:1/unreachable", DB_NAME: "" },
      timeout: 30_000,
    },
  )
  return { exitCode: commandResult.status, output: `${commandResult.stdout}${commandResult.stderr}` }
}

describe("admin:create", () => {
  describe("異常系", () => {
    it("INSERT に失敗したら終了コード 1 で終わり、原因の code を出して、入力した email は出さない", () => {
      const { exitCode, output } = runCreateAdminAgainstUnreachableDatabase("Leak.Check@example.com")

      expect(exitCode).toBe(1)
      expect(output).toContain("ECONNREFUSED")
      expect(output.toLowerCase()).not.toContain("leak.check@example.com")
    }, 30_000)
  })
})
