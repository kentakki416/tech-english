import { z } from "zod"

/**
 * URL の protocol を返す。URL として読めなければ undefined
 */
const readUrlProtocol = (value: string): string | undefined => {
  try {
    return new URL(value).protocol
  } catch {
    return undefined
  }
}

/**
 * 既定値はローカルの docker compose で動く値にする（.env を置かずに migrate だけで動くように）。
 * AWS では ECS のタスク定義が secret と environment で上書きする。
 */
const envSchema = z
  .object({
    /**
     * CDC の実装。view の定義に埋める値と、ローカルの CDC を作り直すかを決め、none なら view を作らない
     */
    DATA_WAREHOUSE_CDC: z
      .enum(["materialized_postgresql", "clickpipes", "none"])
      // 取り込むテーブルが変わらない間、MaterializedPostgreSQL は replication slot を進めず、止まった slot が Postgres に WAL とシステムカタログの古い行を残し続けるので、ローカルも既定は none にする（docs/tech-stack/clickhouse/cdc.md）
      .default("none"),
    /**
     * migration と view を置く database。clickhouse-migrations が CREATE DATABASE に埋め込むため、識別子に限る
     */
    DATA_WAREHOUSE_DATABASE: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/).default("tech_english"),
    DATA_WAREHOUSE_PASSWORD: z.string().default("password"),
    DATA_WAREHOUSE_URL: z.string().url().default("http://localhost:8124"),
    DATA_WAREHOUSE_USER: z.string().default("default"),
    /**
     * ローカルの MaterializedPostgreSQL がつなぐ Postgres の DB。CDC を作るときと、前に作った pg_cdc がこのプロジェクトのものかを見分けるときに使う
     */
    LOCAL_CDC_POSTGRES_DATABASE: z.string().default("tech-english_dev"),
    /**
     * ローカルの MaterializedPostgreSQL がつなぐ Postgres のホスト。ClickHouse のコンテナから見た接続先なので、docker compose のサービス名にする
     */
    LOCAL_CDC_POSTGRES_HOST: z.string().default("postgres:5432"),
    LOCAL_CDC_POSTGRES_PASSWORD: z.string().default("password"),
    LOCAL_CDC_POSTGRES_USER: z.string().default("postgres"),
  })
  .superRefine((env, ctx) => {
    // Zod 3 は url() が失敗しても superRefine を実行するので、読めない URL でも throw しない readUrlProtocol で読む（形式の誤りは url() が報告する）
    const protocol = readUrlProtocol(env.DATA_WAREHOUSE_URL)
    // materialized_postgresql は pg_cdc を消して作り直すローカル用のモードなので、ClickHouse Cloud（https）に向けたときは止める
    if (env.DATA_WAREHOUSE_CDC === "materialized_postgresql" && protocol !== undefined && protocol !== "http:") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "DATA_WAREHOUSE_CDC=materialized_postgresql is only for the local ClickHouse (http). Set clickpipes or none",
        path: ["DATA_WAREHOUSE_CDC"],
      })
    }
  })

const result = envSchema.safeParse(process.env)
if (!result.success) {
  console.error("Invalid environment variables:")
  console.error(JSON.stringify(result.error.format(), null, 2))
  process.exit(1)
}

export const env = result.data

/**
 * http の ClickHouse をローカルの docker compose とみなす（ClickHouse Cloud は https だけを受け付ける）
 */
export const isLocalClickHouse = readUrlProtocol(env.DATA_WAREHOUSE_URL) === "http:"

export type CdcMode = typeof env.DATA_WAREHOUSE_CDC

export const forTesting = { envSchema }
