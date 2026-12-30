const { defineConfig } = require("eslint/config")
const expoConfig = require("eslint-config-expo/flat")
const tailwindcss = require("eslint-plugin-tailwindcss")

const { commonNamingConvention, commonPlugins, commonRules } = require("@repo/eslint-config/common-rules")
const frontendBoundary = require("@repo/eslint-config/frontend-boundary")
const testOnlyExports = require("@repo/eslint-config/test-only-exports")

/**
 * 共通の naming-convention の variable の決まりから、`unstable_` で始まる変数を外したもの。Expo Router の `unstable_settings` を export するため
 */
const mobileNamingConvention = commonNamingConvention.map((entry) =>
  entry.selector === "variable"
    ? { ...entry, filter: { match: false, regex: "^unstable_" } }
    : entry,
)

const MOBILE_ENV_ACCESS_MESSAGE =
  "EXPO_PUBLIC_* は直接参照せず `import { env } from \"@/env\"` を経由する（src/env.ts の Zod 検証を通すため）"

module.exports = defineConfig([
  expoConfig,
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parserOptions: {
        ecmaVersion: 2020,
        project: "./tsconfig.json",
        sourceType: "module",
      },
    },
    plugins: {
      ...commonPlugins,
      tailwindcss: tailwindcss,
    },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: "./tsconfig.json",
        },
      },
    },
    rules: {
      ...commonRules,

      "@typescript-eslint/naming-convention": ["error", ...mobileNamingConvention],

      "react/jsx-indent": ["error", 2],
      "react/jsx-indent-props": ["error", 2],

      "react/jsx-tag-spacing": ["error", {
        "afterOpening": "never",
        "beforeClosing": "never",
        "beforeSelfClosing": "always",
        "closingSlash": "never",
      }],

      "tailwindcss/classnames-order": "error",
      "tailwindcss/no-custom-classname": "error",
    },
  },
  ...frontendBoundary,
  ...testOnlyExports,
  // EXPO_PUBLIC_* は src/env.ts でだけ読む。ほかで直に読むと Zod の検証を通らず、未設定のままでも起動してしまう
  {
    files: ["**/*.ts", "**/*.tsx"],
    ignores: ["src/env.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          message: MOBILE_ENV_ACCESS_MESSAGE,
          selector:
            "MemberExpression[object.object.name=\"process\"][object.property.name=\"env\"][property.name=/^EXPO_PUBLIC_/]",
        },
        {
          message: MOBILE_ENV_ACCESS_MESSAGE,
          selector:
            "MemberExpression[object.object.name=\"process\"][object.property.name=\"env\"][property.value=/^EXPO_PUBLIC_/]",
        },
      ],
    },
  },
  {
    // scripts は Node で直に実行するので、expo の設定に無い Node の __dirname を使えるようにする
    files: ["scripts/**/*.js"],
    languageOptions: {
      globals: { __dirname: "readonly" },
    },
  },
  {
    // app-example は reset-project.js が元のコードを移す先。tsconfig.json で型検査から外しているので、lint からも外す
    ignores: ["app-example/*", "dist/*"],
  },
])
