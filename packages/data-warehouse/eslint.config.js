const baseConfig = require("@repo/eslint-config")

module.exports = [
  ...baseConfig,
  // clickhouse/ の migration コマンドはライブラリの build（src/ → dist/）に含めないので、型情報は clickhouse/tsconfig.json から取る
  {
    files: ["clickhouse/**/*.ts"],
    languageOptions: {
      parserOptions: {
        project: "./clickhouse/tsconfig.json",
      },
    },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: "./clickhouse/tsconfig.json",
        },
      },
    },
  },
]
