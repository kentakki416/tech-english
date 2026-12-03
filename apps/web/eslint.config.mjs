import path from "node:path"
import { fileURLToPath } from "node:url"

import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"
import tailwindcss from "eslint-plugin-tailwindcss"

import eslintConfigCommonRules from "@repo/eslint-config/common-rules"
import frontendBoundary from "@repo/eslint-config/frontend-boundary"
import testOnlyExports from "@repo/eslint-config/test-only-exports"

const { commonPlugins, commonRules } = eslintConfigCommonRules

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...tailwindcss.configs["flat/recommended"],
  {
    settings: {
      tailwindcss: {
        /**
         * 書くと既定を置き換えるので、既定の 5 つも並べてから `defineClassNames` を足す。
         * クラスを組み合わせる `buildButtonClassName` は足さない。引数の `variant: "primary"` までクラスとして調べ、error にするため
         */
        callees: ["classnames", "clsx", "ctl", "cva", "tv", "defineClassNames"],
        config: path.resolve(__dirname, "src/app/globals.css"),
        cssFiles: ["src/app/globals.css"],
      },
    },
  },
  /**
   * eslint-config-next の既定の ignores を上書きする
   */
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
    plugins: {
      ...commonPlugins,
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

      "react/jsx-indent": ["error", 2],
      "react/jsx-indent-props": ["error", 2],

      "react/jsx-tag-spacing": ["error", {
        "afterOpening": "never",
        "beforeClosing": "never",
        "beforeSelfClosing": "always",
        "closingSlash": "never",
      }],

      "tailwindcss/classnames-order": "off",
      /**
       * Tailwind v4 は定義の無いクラスを黙って捨て、ビルドも通るので、警告ではなく error にして CI で止める
       */
      "tailwindcss/no-custom-classname": "error",
    },
  },
  ...frontendBoundary,
  ...testOnlyExports,
])

export default eslintConfig
