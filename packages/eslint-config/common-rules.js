const stylistic = require("@stylistic/eslint-plugin")

/**
 * commonRules の formatting のルールが使う plugin（`@stylistic`）
 */
const commonPlugins = {
  "@stylistic": stylistic,
}

/**
 * naming-convention の selector ごとの設定。ルールの options は後の config で配列ごと置き換わるので、selector を 1 つだけ変えたい config が map で書き換えられるよう、配列のまま export する
 */
const commonNamingConvention = [
  {
    format: ["camelCase", "UPPER_CASE", "PascalCase"],
    selector: "variable",
  },
  {
    format: ["camelCase", "PascalCase"],
    selector: "function",
  },
  {
    format: ["PascalCase"],
    selector: "typeLike",
  },
  {
    format: ["camelCase"],
    leadingUnderscore: "require",
    modifiers: ["private"],
    selector: "memberLike",
  },
]

const commonRules = {
  "@stylistic/indent": ["error", 2, { SwitchCase: 0 }],

  "no-console": ["warn", { allow: ["warn", "error"] }],

  "@typescript-eslint/no-unused-vars": [
    "warn",
    {
      args: "after-used",
      argsIgnorePattern: "^_",
      ignoreRestSiblings: true,
      varsIgnorePattern: "^_",
    },
  ],

  "@stylistic/object-curly-spacing": ["error", "always"],
  "@stylistic/quotes": ["error", "double"],
  "@stylistic/semi": ["error", "never"],
  "@stylistic/no-multiple-empty-lines": ["error", { max: 1, maxBOF: 0, maxEOF: 0 }],
  "@stylistic/padded-blocks": ["error", "never"],
  "@stylistic/no-trailing-spaces": "error",
  "@stylistic/no-multi-spaces": "error",

  "import/order": [
    "error",
    {
      alphabetize: {
        caseInsensitive: true,
        order: "asc",
      },
      groups: [
        "builtin",
        "external",
        "internal",
        "parent",
        "sibling",
        "index",
      ],
      "newlines-between": "always",
      pathGroups: [
        {
          group: "internal",
          pattern: "@repo/**",
          position: "before",
        },
      ],
      pathGroupsExcludedImportTypes: ["builtin"],
    },
  ],
  "import/no-duplicates": ["error", { "prefer-inline": true }],

  "@typescript-eslint/no-empty-function": "error",
  "@typescript-eslint/no-explicit-any": "warn",
  "@typescript-eslint/no-unnecessary-type-assertion": "error",
  "@typescript-eslint/promise-function-async": "warn",

  /**
   * 本体の `no-return-await` は v8.46.0 で deprecated になり、本体に置き換えのルールも無いので、Promise かを型で見分けるこのルールを使う
   */
  "@typescript-eslint/return-await": "error",

  "@typescript-eslint/explicit-member-accessibility": [
    "error",
    {
      accessibility: "explicit",
      overrides: {
        constructors: "off",
      },
    },
  ],

  "@typescript-eslint/naming-convention": ["error", ...commonNamingConvention],

  eqeqeq: ["error", "always"],
  "no-unneeded-ternary": "error",
  "no-var": "error",
  "prefer-arrow-callback": "error",
  "prefer-const": "error",
  "prefer-template": "error",
}

module.exports = {
  commonNamingConvention,
  commonPlugins,
  commonRules,
}
