import { defineConfig } from "vitest/config"

/**
 * 定数・型・純粋関数だけで DB などの外部依存が無いので、並列実行（既定）のままにする
 */
export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["test/**/*.test.ts"],
  },
})
