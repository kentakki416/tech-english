import { fileURLToPath } from "node:url"

import { defineConfig } from "vitest/config"

/**
 * テストは DB も api も使わないので、並列実行（既定）のままにする
 */
export default defineConfig({
  resolve: {
    alias: {
      /**
       * `server-only` は react-server の条件で読まないと throw する。Server Component として読んだときと同じ空のモジュールにし、
       * `import "server-only"` を持つモジュールの純関数もテストできるようにする
       */
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
    tsconfigPaths: true,
  },
  test: {
    /**
     * `@/env` のうち既定値の無いものだけを置く。テストは `.env.local` を復号せずに動かす（CI には復号の鍵が無い）
     */
    env: {
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    },
    globals: true,
    projects: [
      {
        extends: true,
        test: {
          environment: "node",
          include: ["test/**/*.test.ts"],
          name: "unit",
        },
      },
      {
        extends: true,
        test: {
          environment: "jsdom",
          /**
           * Node 25 以降はグローバルに組み込みの localStorage を持ち、Vitest 4 はグローバルに既にある名前を jsdom から写さないので、
           * `localStorage.setItem` が関数でなくなる。組み込みのものを切る。このフラグを知らない Node 20 には渡さない
           */
          execArgv: process.allowedNodeEnvironmentFlags.has("--no-experimental-webstorage") ? ["--no-experimental-webstorage"] : [],
          include: ["test/**/*.test.tsx"],
          name: "component",
        },
      },
    ],
  },
})
