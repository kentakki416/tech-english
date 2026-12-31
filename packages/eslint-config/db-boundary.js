// `src/` のうち repository 層の外（service・controller など）から、`@repo/db` の Drizzle のテーブル定義と演算子を import させない flat config

const ALLOWED_DB_IMPORT_NAMES = [
  // app の起動の処理で client を作る factory と、その config の型
  "createDrizzleClient",
  "DrizzleClientConfig",
  // DI の型注釈と、終了時の $disconnect() で使う
  "DrizzleClient",
]

const RESTRICTED_IMPORT_MESSAGE =
  "Drizzle のテーブル定義は repository 層の内側に閉じる。業務ロジックでは @repo/domain の型を使う"

const DB_TYPE_ALLOWED_FILES = ["src/repository/**/*.ts"]

module.exports = [
  {
    files: ["src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              allowImportNames: ALLOWED_DB_IMPORT_NAMES,
              message: RESTRICTED_IMPORT_MESSAGE,
              name: "@repo/db",
            },
          ],
        },
      ],
    },
  },
  {
    files: DB_TYPE_ALLOWED_FILES,
    rules: {
      "no-restricted-imports": "off",
    },
  },
]
