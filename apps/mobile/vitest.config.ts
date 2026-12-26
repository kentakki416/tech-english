import { defineConfig } from "vitest/config"

/**
 * react-native を読まない純関数だけをテストする（react-native の本体は Flow の構文で、node では読めない）
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
})
