const { builtinModules } = require("node:module")

/**
 * `domain/` の package が import してよいものを制限する flat config フラグメント（向きはルートの `CLAUDE.md` の「依存の向き」）
 */

const NODE_BUILTIN_MESSAGE = "@repo/domain と @repo/api-schema は api-schema を通して web・mobile のバンドルに入るので、Node 専用の API を使わない"

/**
 * `patterns` の gitignore 形式の照合だと、組み込みモジュールの名前（`path` など）が `./foo/path` のような相対パスにも当たるため、
 * 名前は `paths` で完全一致させる
 */
const NODE_BUILTIN_PATHS = builtinModules.filter((name) => !name.startsWith("_")).map((name) => ({ message: NODE_BUILTIN_MESSAGE, name }))

/**
 * 禁止リストではなく許可リストにしている。`packages/` に package を足したときに、ここを直さなくても制限の対象になるようにするため
 */
const buildRepoPackagePattern = (allowedRepoPackages) => ({
  group: ["@repo/*", ...allowedRepoPackages.map((name) => `!${name}`)],
  message: "domain/ は packages/（外部サービスにつなぐもの・業務に依らない道具）と app に依存しない。domain/ の中でも、package ごとに許可したものだけを import する",
})

const buildConfig = ({ allowedRepoPackages, isBundledForBrowser }) => [
  {
    files: ["**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        isBundledForBrowser
          ? {
            paths: NODE_BUILTIN_PATHS,
            patterns: [buildRepoPackagePattern(allowedRepoPackages), { group: ["node:*"], message: NODE_BUILTIN_MESSAGE }],
          }
          : { patterns: [buildRepoPackagePattern(allowedRepoPackages)] },
      ],
    },
  },
]

module.exports = {
  apiSchemaBoundary: buildConfig({ allowedRepoPackages: ["@repo/domain"], isBundledForBrowser: true }),
  domainCoreBoundary: buildConfig({ allowedRepoPackages: [], isBundledForBrowser: true }),
  domainFeatureBoundary: buildConfig({ allowedRepoPackages: ["@repo/domain"], isBundledForBrowser: false }),
}
