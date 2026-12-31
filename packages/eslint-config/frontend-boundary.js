// フロント（Next.js・Expo）が import してよい `@repo/*` を `@repo/api-schema` だけにする flat config

const ALLOWED_REPO_PACKAGES = ["@repo/api-schema"]

const RESTRICTED_IMPORT_MESSAGE =
  "フロントは Express API 経由でデータを取得する。共有するのは @repo/api-schema の契約だけ。" +
  "server 専用パッケージ（db / logger / redis / queue / storage）は client bundle に混入するため import しない"

module.exports = [
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@repo/*", ...ALLOWED_REPO_PACKAGES.map((name) => `!${name}`)],
              message: RESTRICTED_IMPORT_MESSAGE,
            },
          ],
        },
      ],
    },
  },
]
