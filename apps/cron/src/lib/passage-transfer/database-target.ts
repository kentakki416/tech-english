/**
 * Postgres の既定のポート（接続文字列にポートが無いとき）
 */
const DEFAULT_POSTGRES_PORT = "5432"

/**
 * DB の接続文字列から、接続先を「user@host:port/db」（ユーザー名が無ければ「host:port/db」）で表す文字列を作る。パスワードは含めない。
 * 接続文字列が無い・URL として読めなければ throw する
 */
export const describeDatabaseTarget = (databaseUrl: string | undefined): string => {
  if (databaseUrl === undefined) throw new Error("DATABASE_URL is not set")
  const url = URL.canParse(databaseUrl) ? new URL(databaseUrl) : null
  if (url === null) throw new Error("DATABASE_URL is not a valid URL")
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""))
  /**
   * PlanetScale の Postgres はブランチをユーザー名（`{role}.{branch_id}`）で振り分け、ホストと DB 名はブランチ間で同じになりうるので、ユーザー名も含めて見分ける
   */
  const user = url.username === "" ? "" : `${decodeURIComponent(url.username)}@`
  return `${user}${url.hostname}:${url.port || DEFAULT_POSTGRES_PORT}/${database}`
}

/**
 * 引数で指定した接続先（`--target`）が、実際の接続先と同じかを確かめる。指定が無ければ何もしない。違えば throw する
 */
export const verifyDatabaseTarget = (expectedTarget: string | null, actualTarget: string): void => {
  if (expectedTarget === null || expectedTarget === actualTarget) return
  throw new Error(`--target=${expectedTarget} does not match the database this task connects to (${actualTarget}). Nothing was written`)
}
