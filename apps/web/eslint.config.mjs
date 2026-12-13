import { readFileSync } from "node:fs"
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

const FOCUS_RING_FILE = "src/components/ui/focus-ring-class-name.ts"

/**
 * FOCUS_RING_CLASS の文字列を定数のファイルから読み、クラスごとに分けて返す。読めないときは throw する
 */
const readFocusRingClasses = () => {
  /**
   * 書き写すと、輪の見た目を変えたときにこの規則だけ古いまま残るため、定数のファイルから読む
   */
  const source = readFileSync(path.resolve(__dirname, FOCUS_RING_FILE), "utf8")
  const match = source.match(/export const FOCUS_RING_CLASS = defineClassNames\("([^"]+)"\)/)
  if (!match) throw new Error(`${FOCUS_RING_FILE} から FOCUS_RING_CLASS の文字列を読めない`)
  return match[1].split(" ")
}

/**
 * FOCUS_RING_CLASS のクラスを順序に依らず全部含む文字列に一致する、正規表現の本体を作る
 */
const buildFocusRingPattern = () => readFocusRingClasses()
  .map(className => className.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"))
  /**
   * 後ろに `[\w-]` が続くもの（`outline-offset-20` など）は別のクラスなので一致させない
   */
  .map(className => `(?=[\\s\\S]*${className}(?![\\w-]))`)
  .join("")

/**
 * `Literal`（JSX の属性の文字列を含む）と `TemplateElement` の値が pattern に一致するものを選ぶ
 */
const selectStringsMatching = pattern => `:matches(Literal[value=/${pattern}/], TemplateElement[value.raw=/${pattern}/])`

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
  {
    files: ["src/**/*.ts", "src/**/*.tsx"],
    /**
     * `src/app/mock` はダミーのデータで描くデザインモックで、利用者が使う画面ではないため外す
     */
    ignores: [FOCUS_RING_FILE, "src/app/mock/**"],
    rules: {
      /**
       * 後ろの設定が同じ規則に選択子を渡すと、この配列は置き換わる。web でほかの選択子を足すときは、この配列に入れる
       */
      "no-restricted-syntax": [
        "error",
        {
          message: `フォーカスの輪は ${FOCUS_RING_FILE} の定数を使う。クラスを書き写さない`,
          selector: selectStringsMatching(buildFocusRingPattern()),
        },
        {
          message: `フォーカスの輪に ring（box-shadow）を使わない。forced-colors で消えるので、${FOCUS_RING_FILE} の outline の定数を使う`,
          selector: selectStringsMatching("focus-visible:ring"),
        },
        /**
         * `components/ui` の中の部品は相対パスで Lumi を読むので、この規則に当たらない
         */
        {
          message: "ルミは @/components/ui/MotionSettingLumi で出す。Lumi を直に使うと、設定の「キャラクターの動きを止める」がオンでも動く",
          selector: "ImportDeclaration[source.value='@/components/ui/Lumi']",
        },
      ],
    },
  },
  ...frontendBoundary,
  ...testOnlyExports,
])

export default eslintConfig
