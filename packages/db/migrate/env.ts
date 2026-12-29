import { z } from "zod"

import { MIGRATIONS_DIR } from "./paths"

/**
 * 既定値はローカルの docker compose で動く値にする（.env を置かずに migrate だけで動くように）。
 * AWS では migration のタスク定義が secret で上書きする
 */
const envSchema = z
  .object({
    DATABASE_URL: z.string().url().default("postgresql://postgres:password@localhost:5433/tech-english_dev"),
    /**
     * 指定すると、DATABASE_URL の DB 名をこの名前に置き換える
     */
    DB_NAME: z.string().optional(),
    /**
     * drizzle-kit がマイグレーションを読み書きするフォルダ。db:migrate は、途中までのフォルダだけを適用するときに差し替える
     */
    DRIZZLE_MIGRATIONS_DIR: z.string().default(MIGRATIONS_DIR),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  })
  .transform(({ DB_NAME, ...env }) => ({
    ...env,
    DATABASE_URL: DB_NAME ? env.DATABASE_URL.replace(/\/[^/?]+(\?|$)/, `/${DB_NAME}$1`) : env.DATABASE_URL,
  }))

const result = envSchema.safeParse(process.env)
if (!result.success) {
  console.error("Invalid environment variables:")
  console.error(JSON.stringify(result.error.format(), null, 2))
  process.exit(1)
}

export const env = result.data
