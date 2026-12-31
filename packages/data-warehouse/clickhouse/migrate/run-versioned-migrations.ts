import { spawn } from "node:child_process"

type VersionedMigrationParams = {
  database: string
  migrationsDir: string
  password: string
  url: string
  username: string
}

/**
 * 未適用の migration を clickhouse-migrations の CLI（子プロセス）で適用し、database が無ければ作る（ENGINE は指定しない）。
 * CLI が 0 以外で終わったら reject する
 */
export const runVersionedMigrations = async (params: VersionedMigrationParams): Promise<void> =>
  new Promise((resolve, reject) => {
    // ライブラリの migration() はエラーで process.exit(1) し、ログと後始末ができないので、CLI を子プロセスで起動する
    const child = spawn(process.execPath, [require.resolve("clickhouse-migrations/lib/cli.js"), "migrate"], {
      env: {
        // SQL への env の差し込み（CH_MIGRATIONS_SUBSTITUTE_ENV）など、使わない設定が紛れ込まないよう、親の CH_MIGRATIONS_* は引き継がない
        ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("CH_MIGRATIONS_"))),
        CH_MIGRATIONS_DB: params.database,
        CH_MIGRATIONS_HOME: params.migrationsDir,
        CH_MIGRATIONS_HOST: params.url,
        CH_MIGRATIONS_PASSWORD: params.password,
        // アイドルから起きる ClickHouse Cloud の初回の応答を待てるよう、既定の 30 秒より延ばす
        CH_MIGRATIONS_TIMEOUT: "120000",
        CH_MIGRATIONS_USER: params.username,
      },
      stdio: "inherit",
    })
    child.on("error", reject)
    child.on("close", (code, signal) => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`clickhouse-migrations exited with ${signal ? `signal ${signal}` : `code ${code}`}`))
      }
    })
  })
