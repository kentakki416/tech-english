import { defineConfig } from "drizzle-kit"

import { env } from "../migrate/env"

export default defineConfig({
  dbCredentials: {
    url: env.DATABASE_URL,
  },
  dialect: "postgresql",
  out: env.DRIZZLE_MIGRATIONS_DIR,
  // drizzle-kit は packages/db を cwd にして動かすので、packages/db から見た相対パスで書く
  schema: "./src/drizzle/schema/index.ts",
})
