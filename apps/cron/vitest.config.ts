import { defineConfig } from "vitest/config"

/**
 * テストは DB client を mock していて DB を共有しないので、並列実行（既定）のままにする
 */
export default defineConfig({
  test: {
    /**
     * テスト中のログを止める（出たままだと、アサーションの失敗がログに埋もれる）
     */
    env: {
      LOGGER_TYPE: "silent",
    },
    environment: "node",
    globals: true,
    include: ["test/**/*.test.ts"],
  },
})
