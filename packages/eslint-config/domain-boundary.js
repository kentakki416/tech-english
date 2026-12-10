const { builtinModules } = require("node:module")

/**
 * `domain/` の package が import してよいものを制限する flat config フラグメント（向きはルートの `CLAUDE.md` の「依存の向き」）
 */

/**
 * 禁止リストではなく許可リストにしている。`packages/` に package を足したときに、ここを直さなくても制限の対象になるようにするため。
 * `domain/feature/` に package を足したら、ここにも足す
 */
const ALLOWED_REPO_PACKAGES = ["@repo/api-schema", "@repo/domain", "@repo/grammar-content"]

const REPO_PACKAGE_PATTERN = {
  group: ["@repo/*", ...ALLOWED_REPO_PACKAGES.map((name) => `!${name}`)],
  message: "domain/ は domain/ の中の package だけを import する。packages/（外部サービスにつなぐもの・業務に依らない道具）と app には依存しない",
}

const NODE_BUILTIN_MESSAGE = "@repo/domain と @repo/api-schema は api-schema を通して web・mobile のバンドルに入るので、Node 専用の API を使わない"

/**
 * `patterns` の gitignore 形式の照合だと、組み込みモジュールの名前（`path` など）が `./foo/path` のような相対パスにも当たるため、
 * 名前は `paths` で完全一致させる
 */
const NODE_BUILTIN_PATHS = builtinModules.filter((name) => !name.startsWith("_")).map((name) => ({ message: NODE_BUILTIN_MESSAGE, name }))

const buildConfig = (options) => [
  {
    files: ["**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", options],
    },
  },
]

module.exports = {
  domainBoundary: buildConfig({ patterns: [REPO_PACKAGE_PATTERN] }),
  domainBoundaryForBrowser: buildConfig({
    paths: NODE_BUILTIN_PATHS,
    patterns: [REPO_PACKAGE_PATTERN, { group: ["node:*"], message: NODE_BUILTIN_MESSAGE }],
  }),
}
