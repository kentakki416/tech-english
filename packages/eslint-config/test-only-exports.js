/**
 * テスト以外のファイルでの `forTesting`（テストからだけ使う export。規約はルートの CLAUDE.md）の
 * import / re-export / プロパティ参照を error にする flat config フラグメント
 *
 * 既存の no-restricted-syntax / no-restricted-imports は app ごとの設定（mobile の env 参照、
 * db-boundary、frontend-boundary）で上書きし合うため、専用のルールにしている。
 *
 * **限界**: `export * from "./x"` で `forTesting` を持つファイルを re-export しても検出できない。
 * その場合は index.ts で名前を列挙して re-export する（規約に記載）。
 */

const FOR_TESTING_NAME = "forTesting"

const TEST_FILE_PATTERNS = [
  "**/test/**",
  "**/tests/**",
  "**/__tests__/**",
  "**/e2e/**",
  "**/*.test.ts",
  "**/*.test.tsx",
  "**/*.spec.ts",
  "**/*.spec.tsx",
]

/**
 * import / export の指定子の名前を返す（識別子なら name、文字列リテラルなら value）
 */
const readSpecifierName = (node) => (node.type === "Identifier" ? node.name : node.value)

const noForTestingImport = {
  /**
   * テスト以外のファイルで、forTesting を re-export・import・プロパティ参照する箇所を報告するリスナを返す
   */
  create: (context) => {
    /**
     * node を restricted のメッセージで報告する
     */
    const report = (node) => context.report({ messageId: "restricted", node })
    return {
      /**
       * `export { forTesting } from "./x"` を報告する
       */
      "ExportNamedDeclaration[source] > ExportSpecifier": (node) => {
        if (readSpecifierName(node.local) === FOR_TESTING_NAME) report(node)
      },
      /**
       * `import { forTesting }` を報告する
       */
      ImportSpecifier: (node) => {
        if (readSpecifierName(node.imported) === FOR_TESTING_NAME) report(node)
      },
      /**
       * `x.forTesting` の参照を報告する（`x["forTesting"]` は見ない）
       */
      MemberExpression: (node) => {
        if (!node.computed && node.property.name === FOR_TESTING_NAME) report(node)
      },
    }
  },
  meta: {
    docs: {
      description: "テストからだけ使う export（forTesting）をテスト以外のコードから使わない",
    },
    messages: {
      restricted: "forTesting はテストからだけ使う export。テスト以外のコードから使わない",
    },
    schema: [],
    type: "problem",
  },
}

const testOnlyExportsPlugin = {
  rules: {
    "no-for-testing-import": noForTestingImport,
  },
}

module.exports = [
  {
    files: ["**/*.ts", "**/*.tsx"],
    ignores: TEST_FILE_PATTERNS,
    plugins: {
      "test-only-exports": testOnlyExportsPlugin,
    },
    rules: {
      "test-only-exports/no-for-testing-import": "error",
    },
  },
]
