import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    // 失敗したジョブのテストは 1 件ごとにスタックトレースが数十行出て、アサーションの失敗が埋もれるので、テスト中のログを止める
    env: {
      LOGGER_TYPE: "silent",
    },
    globals: true,
    include: ["test/**/*.test.ts"],
  },
})
