import { defineConfig } from "drizzle-kit"

import { env } from "../migrate/env"

/**
 * schema のパスは packages/db から見た相対パス（package.json の scripts は packages/db で実行される）。
 */
export default defineConfig({
  dbCredentials: {
    url: env.DATABASE_URL,
  },
  dialect: "postgresql",
  out: env.DRIZZLE_MIGRATIONS_DIR,
  schema: "./src/drizzle/schema/index.ts",
})
