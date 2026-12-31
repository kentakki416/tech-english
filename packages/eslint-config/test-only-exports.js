// テスト以外のファイルで `forTesting`（テストからだけ使う export）を使ったら error にする flat config。
// `export * from "./x"` の文そのものは報告できない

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

/**
 * forTesting を使った箇所を報告するルール。no-restricted-syntax・no-restricted-imports は app ごとの設定と上書きし合うので、専用のルールにしている
 */
const noForTestingImport = {
  /**
   * forTesting の re-export・import・プロパティ参照を報告するリスナを返す
   */
  create: (context) => {
    /**
     * node を restricted のメッセージで報告する
     */
    const report = (node) => context.report({ messageId: "restricted", node })
    return {
      // `export { forTesting } from "./x"` を報告する
      "ExportNamedDeclaration[source] > ExportSpecifier": (node) => {
        if (readSpecifierName(node.local) === FOR_TESTING_NAME) report(node)
      },
      // `import { forTesting }` を報告する
      ImportSpecifier: (node) => {
        if (readSpecifierName(node.imported) === FOR_TESTING_NAME) report(node)
      },
      // `x.forTesting` の参照を報告する（`x["forTesting"]` は見ない）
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
