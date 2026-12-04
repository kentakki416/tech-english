const baseConfig = require("@repo/eslint-config")

/**
 * migrate/ と drizzle/ のコマンドはライブラリの build（src/ → dist/）に含めないため、型情報はそれぞれの tsconfig.json から取る
 */
const buildCommandConfig = (directory) => ({
  files: [`${directory}/**/*.ts`],
  languageOptions: {
    parserOptions: {
      project: `./${directory}/tsconfig.json`,
    },
  },
  settings: {
    "import/resolver": {
      typescript: {
        alwaysTryTypes: true,
        project: `./${directory}/tsconfig.json`,
      },
    },
  },
})

module.exports = [
  ...baseConfig,
  buildCommandConfig("migrate"),
  buildCommandConfig("drizzle"),
]
