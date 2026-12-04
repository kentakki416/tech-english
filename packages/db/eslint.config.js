const baseConfig = require("@repo/eslint-config")

/**
 * migrate/ は build でも migrate/tsconfig.json で型を確かめるので、ESLint の型情報も同じ tsconfig から取る
 */
module.exports = [
  ...baseConfig,
  {
    files: ["migrate/**/*.ts"],
    languageOptions: {
      parserOptions: {
        project: "./migrate/tsconfig.json",
      },
    },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: "./migrate/tsconfig.json",
        },
      },
    },
  },
]
