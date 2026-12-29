# @repo/db

DB のテーブル定義・マイグレーション・client の factory をまとめた package。api・cron・worker は、この package を通して DB を読み書きする。ORM とマイグレーションには Drizzle（`drizzle-orm`・`drizzle-kit`）を使う。Drizzle を選んだ理由と、マイグレーション・接続・`CHECK` 制約・リードレプリカの挙動は [`docs/tech-stack/drizzle.md`](../../docs/tech-stack/drizzle.md)。テーブルを変えるときのコマンドと手順は [`CLAUDE.md`](./CLAUDE.md)。

## 目次

- [ディレクトリの分け方](#ディレクトリの分け方)
- [マイグレーションの分け方](#マイグレーションの分け方)
- [client の生成と DI](#client-の生成と-di)

## ディレクトリの分け方

- **`src/`**：app が実行時に読むもの。テーブル定義（1 テーブル 1 ファイル）・client の factory。接続先は env を読まずに引数で受け取る
- **`drizzle/`**：マイグレーションのファイルと、seed・運用のスクリプト（開発用のユーザー・英和辞書の投入・プランの切り替えなど）。app は読まない
- **`migrate/`**：マイグレーションを作る・流すコマンドの実体（drizzle-kit の前後の処理）と、db のコマンドが読む env の検証

テーブル定義の列の値の集合と JSON の中身の型は、`@repo/domain` の定数・型から作る（値の集合の正本は domain）。


## マイグレーションの分け方

マイグレーションは、作るとフォルダごとに `migration.sql`（1 トランザクションで流す文）と `online.sql`（トランザクションの外で流す文。ある場合だけ）に分かれる。`db:migrate` は両方をフォルダの名前順に流し、ローカル・テスト・CI・本番で同じコマンドを使う。

通常の `CREATE INDEX` は、作成が終わるまで対象テーブルへの書き込みを止める。行数の多いテーブルでは、スキーマの index に `.concurrently()` を付けて、書き込みを止めない `CREATE INDEX CONCURRENTLY` で作る。

ただし `CREATE INDEX CONCURRENTLY` は、Postgres の制約でトランザクションの中では実行できない。Drizzle は `migration.sql` を 1 つのトランザクションで流すので、この文だけを `online.sql` に分け、同じフォルダの `migration.sql` の後にトランザクションの外で流す。

```ts
(table) => [index("auth_accounts_user_id_idx").on(table.userId).concurrently()]
```

## client の生成と DI

- **factory だけを export し、singleton は持たない。** 接続は各 app の起動の入口（cron はタスクの実行の入口）で 1 回だけ生成し、Repository に DI する。
- テーブル定義（`users` / `passages` …）とクエリ演算子（`eq` / `and` …）も `@repo/db` から import する。使ってよいのは各 app の `src/repository/**` だけ（`@repo/eslint-config/db-boundary` が lint で強制）。
- 接続先は各 app の `src/env.ts` で検証した値を `url`（read replica は `replicaUrl`）で渡す。package は env を読まない。
- `onError` に各 app の logger を渡す。

```ts
/** 利用側 (apps/*/src/index.ts): factory で 1 回だけ生成し Repository に DI する */
import { createDrizzleClient } from "@repo/db"

const db = createDrizzleClient({
  onError: (error) => {
    logger.error("db idle client error", error)
  },
  replicaUrl: env.DATABASE_REPLICA_URL,
  url: env.DATABASE_URL,
})
const userRepository = new DrizzleUserRepository(db)

process.on("SIGTERM", async () => {
  await db.$disconnect()
})
```

```ts
/** Repository 実装 (apps/*/src/repository/drizzle/): 行の型はテーブル定義から導出する */
import { DrizzleClient, eq, users } from "@repo/db"

type UserRow = typeof users.$inferSelect

const [row] = await this._db.select().from(users).where(eq(users.id, id))
```
