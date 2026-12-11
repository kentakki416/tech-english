const IDENTIFIER = String.raw`(?:"(?:[^"]|"")+"|[A-Za-z_][A-Za-z0-9_$]*)`

const QUALIFIED_NAME = String.raw`(?:(${IDENTIFIER})\s*\.\s*)?(${IDENTIFIER})`

const CREATE_INDEX_PATTERN = new RegExp(
  String.raw`^CREATE\s+(?:UNIQUE\s+)?INDEX\s+CONCURRENTLY\s+IF\s+NOT\s+EXISTS\s+(${IDENTIFIER})\s+ON\s+(?:ONLY\s+)?${QUALIFIED_NAME}[\s(]`,
  "i",
)

const DROP_INDEX_PATTERN = new RegExp(String.raw`^DROP\s+INDEX\s+CONCURRENTLY\s+IF\s+EXISTS\s+${QUALIFIED_NAME}$`, "i")

const DEFAULT_SCHEMA = "public"

const INVALID_STATEMENT_MESSAGE
  = "online.sql accepts only CREATE [UNIQUE] INDEX CONCURRENTLY IF NOT EXISTS and DROP INDEX CONCURRENTLY IF EXISTS"

export type OnlineStatement = {
  indexName: string
  kind: "createIndex" | "dropIndex"
  schema: string
  sql: string
}

/**
 * 識別子を Postgres が保存する名前にする。引用符つきは引用符を外して "" を " に戻し、引用符の無い識別子は小文字にする（Postgres が小文字にたたむ）
 */
const normalizeIdentifier = (identifier: string): string =>
  identifier.startsWith("\"") ? identifier.slice(1, -1).replace(/""/g, "\"") : identifier.toLowerCase()

/**
 * 識別子を二重引用符で囲み、中の " を "" にする
 */
export const quoteIdentifier = (identifier: string): string => `"${identifier.replace(/"/g, "\"\"")}"`

/**
 * SQL をコメントを除いた文に分ける。
 */
export const splitSqlStatements = (sql: string): string[] => {
  const statements: string[] = []
  let currentStatement = ""
  let position = 0
  /**
   * 部分 index の WHERE に書いた文字列リテラル（引用符・dollar quote）の中の `;` や `--` を、
   * 文の区切りやコメントと取り違えないよう、文字列の中かどうかを追いながら読む。
   */
  while (position < sql.length) {
    const char = sql[position]
    const dollarQuoteEnd = char === "$" ? findDollarQuoteEnd(sql, position) : undefined
    if (char === "'" || char === "\"") {
      const closingQuotePosition = findClosingQuote(sql, position)
      currentStatement += sql.slice(position, closingQuotePosition + 1)
      position = closingQuotePosition + 1
    } else if (dollarQuoteEnd !== undefined) {
      currentStatement += sql.slice(position, dollarQuoteEnd)
      position = dollarQuoteEnd
    } else if (sql.startsWith("--", position)) {
      const lineEnd = sql.indexOf("\n", position)
      position = lineEnd === -1 ? sql.length : lineEnd
    } else if (sql.startsWith("/*", position)) {
      const commentEnd = sql.indexOf("*/", position + 2)
      position = commentEnd === -1 ? sql.length : commentEnd + 2
      /**
       * Postgres はコメントを空白として扱う。詰めると前後の語がつながる（`enabled/*理由*\/IS TRUE`）
       */
      currentStatement += " "
    } else if (char === ";") {
      statements.push(currentStatement)
      currentStatement = ""
      position += 1
    } else {
      currentStatement += char
      position += 1
    }
  }
  statements.push(currentStatement)
  return statements.map((statement) => statement.trim()).filter((statement) => statement.length > 0)
}

const DOLLAR_QUOTE_TAG = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/

/**
 * position が dollar quote（`$$...$$` / `$tag$...$tag$`）の開始なら、閉じた直後の位置を返す。
 * 識別子の途中の `$`（`a$b$c`）は、dollar quote の開始ではない。
 */
const findDollarQuoteEnd = (sql: string, position: number): number | undefined => {
  if (position > 0 && /[A-Za-z0-9_$]/.test(sql[position - 1])) return undefined
  const tag = DOLLAR_QUOTE_TAG.exec(sql.slice(position))?.[0]
  if (!tag) return undefined
  const closingTagPosition = sql.indexOf(tag, position + tag.length)
  return closingTagPosition === -1 ? sql.length : closingTagPosition + tag.length
}

/**
 * openingPosition の引用符を閉じる引用符の位置を返す。閉じていなければ SQL の最後の位置
 */
const findClosingQuote = (sql: string, openingPosition: number): number => {
  const quote = sql[openingPosition]
  let position = openingPosition + 1
  /**
   * 引用符の中では、同じ引用符を 2 つ続けたものが 1 文字の引用符を表すので、2 つ続いたら飛ばして先を見る
   */
  while (position < sql.length) {
    if (sql[position] !== quote) {
      position += 1
    } else if (sql[position + 1] === quote) {
      position += 2
    } else {
      return position
    }
  }
  return sql.length - 1
}

/**
 * online.sql の 1 文を、CREATE INDEX CONCURRENTLY IF NOT EXISTS か DROP INDEX CONCURRENTLY IF EXISTS として読み、index の名前・スキーマと返す。どちらでもなければ undefined
 */
const parseStatement = (sql: string): OnlineStatement | undefined => {
  const createIndexMatch = CREATE_INDEX_PATTERN.exec(sql)
  if (createIndexMatch) {
    const [, indexName, tableSchema] = createIndexMatch
    return {
      indexName: normalizeIdentifier(indexName),
      kind: "createIndex",
      schema: tableSchema ? normalizeIdentifier(tableSchema) : DEFAULT_SCHEMA,
      sql,
    }
  }
  const dropIndexMatch = DROP_INDEX_PATTERN.exec(sql)
  if (dropIndexMatch) {
    const [, indexSchema, indexName] = dropIndexMatch
    return {
      indexName: normalizeIdentifier(indexName),
      kind: "dropIndex",
      schema: indexSchema ? normalizeIdentifier(indexSchema) : DEFAULT_SCHEMA,
      sql,
    }
  }
  return undefined
}

/**
 * online.sql を文に分け、index の作成・削除の文として読む。何度流しても同じ結果になる文（IF NOT EXISTS・IF EXISTS つきの CONCURRENTLY）のほかがあれば throw する
 */
export const parseOnlineSql = (onlineSql: string): OnlineStatement[] => {
  const invalidStatements: string[] = []
  const onlineStatements: OnlineStatement[] = []
  /**
   * 途中で失敗したフォルダを先頭から流し直せるよう、書ける文を何度流しても同じ結果になるものに限る
   */
  for (const statement of splitSqlStatements(onlineSql)) {
    const onlineStatement = parseStatement(statement)
    if (onlineStatement) {
      onlineStatements.push(onlineStatement)
    } else {
      invalidStatements.push(statement)
    }
  }
  if (invalidStatements.length > 0) {
    throw new Error(`${INVALID_STATEMENT_MESSAGE}:\n${invalidStatements.join("\n")}`)
  }
  return onlineStatements
}
