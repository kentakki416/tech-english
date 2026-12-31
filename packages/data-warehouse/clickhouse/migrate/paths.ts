import path from "node:path"

const CLICKHOUSE_DIR = path.resolve(__dirname, "..")

export const MIGRATIONS_DIR = path.join(CLICKHOUSE_DIR, "migrations")

export const VIEWS_DIR = path.join(CLICKHOUSE_DIR, "views")

/**
 * CDC の対象テーブルの一覧。migration のイメージでも同じ相対パスに COPY している（packages/db/Dockerfile.migration）
 */
export const CDC_TABLES_PATH = path.resolve(CLICKHOUSE_DIR, "../../../infra/clickhouse/cdc-tables.json")
