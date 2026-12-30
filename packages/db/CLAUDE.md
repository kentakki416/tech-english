# packages/db

DB のテーブル定義・マイグレーション・seed を変えるときの決まりと手順。Drizzle を使う理由は [`docs/tech-stack/drizzle.md`](../../docs/tech-stack/drizzle.md)、マイグレーションの分け方と client の作り方は [`README.md`](./README.md)。

## コマンド

`packages/db` で実行する。`apps/api` からは `pnpm --filter api db:migrate` のように実行すると `.env.local` を読み込んでから委譲する。

| コマンド | 実体 | 用途 |
| --- | --- | --- |
| `db:generate` | `drizzle-kit generate` + 後処理 | スキーマの差分からマイグレーション SQL を作る（DB 接続は不要）。`CREATE INDEX CONCURRENTLY` は `online.sql` に移す |
| `db:migrate` | `migration.sql`（`drizzle-kit migrate`）と `online.sql` を、フォルダの順に適用 | 未適用のマイグレーションを適用する。ローカル / CI / 本番の migration イメージで共通 |
| `db:push` | `drizzle-kit push` | マイグレーションを作らずにスキーマを DB へ直接反映する（ローカルでの試行錯誤用） |
| `db:seed` | `tsx drizzle/seed.ts` | 開発用ユーザー（alice / bob）を投入する。何度流してもよい |
| `db:seed:dictionary` | `tsx drizzle/seed-dictionary.ts` | 英和辞書（EJDict-hand、コミット固定）を取得して `dictionary_entries` に upsert する（約 4.6 万件）。何度流してもよい。`NODE_ENV=production` でもスキップしない（本番は migration イメージを command override で one-shot 起動して流す。初回と辞書の版を上げるときだけ） |
| `db:seed:sample-passages` | `tsx drizzle/seed-sample-passages.ts` | 開発用のサンプル問題（ソース 1 件・公開 1 件・下書き 2 件。本文・設問・用語集・和訳は web のモックのもの）を投入する。admin の問題の確認・公開と reading-practice の画面をローカルで確かめる用。何度流してもよく、流すと問題の状態と内容が初期値に戻る（挑戦の記録は消さない）。`NODE_ENV=production` では実行できない |
| `db:studio` | `drizzle-kit studio` | Drizzle Studio を起動する。画面は `https://local.drizzle.studio` から読み込まれるが、DB への接続はローカルのまま |
| `admin:create` | `tsx drizzle/create-admin.ts` | admin のサインインを許す email を `admins` テーブルに足す（`--email <email>`）。登録済みなら何もしない。dev / min / prd は GitHub Actions の「Admin Create」で流す |
| `user:set-plan` | `tsx drizzle/set-user-plan.ts` | ユーザーのプランか期限を切り替え、`user_plan_changes` テーブルに履歴を 1 行足す（`--email <email> --plan <free\|pro> [--until <時差の付いた日時>] [--note <メモ>]`）。`--until` は `2027-01-31T23:59:59+09:00` のように時差を付ける（日付だけ・時差の無い日時は受けない）。同じプランで期限だけを変えても 1 行足し、プランも期限も変わらなければ何もしない |
| `test` | `tsx --test drizzle/ejdict.test.ts drizzle/plan-change.test.ts drizzle/set-user-plan-args.test.ts && vitest run` | seed とコマンドの引数の純関数のテスト（`drizzle/` は vitest の対象の `test/` の外なので、Node 標準の `node:test` で書く）と、`migrate/` のテスト（vitest）。DB は不要 |

db のコマンド（`db:migrate`・`db:push`・`db:seed`・`db:seed:dictionary`・`db:seed:sample-passages`・`db:studio`・`admin:create`・`user:set-plan`）は、`DATABASE_URL`（無ければローカルの docker compose の DB）に繋ぐ。`DB_NAME=tech-english_test` を付けると、接続先の DB 名だけをテスト用に差し替えられる。

## テーブルを変える

テーブルを変えるときは、スキーマを変えてマイグレーションを作り、適用する（マイグレーションの分け方は [`README.md`](./README.md#マイグレーションの分け方)、挙動は [`docs/tech-stack/drizzle.md`](../../docs/tech-stack/drizzle.md#マイグレーション)）。

1. `src/drizzle/schema/` のテーブル定義を変える
    - 制約・index には名前を渡し、unique は `{table}_{columns}_key`、index は `{table}_{columns}_idx`、外部キーは `{table}_{columns}_fkey`、CHECK は `{table}_{columns}_check`、複合の主キーは `{table}_pkey` にそろえる。名前を省くと drizzle-kit は index に `{table}_{columns}_index`、外部キーに参照先まで入れた `{table}_{columns}_{参照先のテーブル}_{参照先のカラム}_fkey`、`unique()` に `{table}_{columns}_unique` を付けるので、既存の名前とそろわなくなる
2. `pnpm --filter api db:generate --name=<変更の名前>` でマイグレーションを作る
3. `drizzle/migrations/<日時>_<名前>/` に次のファイルが生成される。生成された SQL を確認する
    - `migration.sql`
    - `online.sql`（`.concurrently()` を付けた index の差分があるときだけ）
    - `snapshot.json`
4. `pnpm --filter api db:migrate` でローカルの DB に適用する
5. スキーマとマイグレーションのフォルダを一緒にコミットする（dev / min / prd には deploy の migrate ジョブが適用する）

### `db:generate` が生成するファイル

| ファイル | 流し方 | 中身 |
| --- | --- | --- |
| `migration.sql` | 未適用分をまとめて 1 トランザクション（`online.sql` を持つフォルダがあれば、そこで区切る）。途中で失敗すると、そのトランザクションの分はロールバックされる | テーブル・カラム・制約の変更 |
| `online.sql`（ある場合だけ） | 同じフォルダの `migration.sql` の適用後に、トランザクションの外で 1 文ずつ | `CREATE INDEX CONCURRENTLY`（書き込みを止めずに index を作る） |
| `snapshot.json` | 流さない | その時点のスキーマ。drizzle-kit が次の差分を出すのに使う |

`db:migrate` は、フォルダの名前順に両方を流す。ローカル・テスト・CI・本番で同じコマンドを使う。`drizzle-kit migrate` を直接実行すると `online.sql` が飛ばされるので、必ず `db:migrate` を使う。

## ローカル DB の作り直し

ローカルの dev / test DB を空から作り直す手順（中のデータは消える）。マイグレーションの適用履歴と DB の中身がずれて `db:migrate` が `relation "users" already exists` などで失敗するときに使う。

ClickHouse の CDC（replication slot）を作っているときは、dev DB をそのままでは `DROP DATABASE` できないので、先に CDC を外す（CDC は既定では作らない。[ローカルの CDC](../../docs/tech-stack/clickhouse/cdc.md#ローカルの-cdc)）。

```bash
# 1. ClickHouse の CDC を外す（Postgres 側の replication slot / publication も一緒に消える。CDC が無ければ何もしない）
docker exec tech-english-clickhouse clickhouse-client --query "DROP DATABASE IF EXISTS pg_cdc"

# 2. dev / test DB を作り直す（WITH (FORCE) は起動中の api などの接続を切ってから消す）
docker exec tech-english-postgres psql -U postgres \
  -c 'DROP DATABASE IF EXISTS "tech-english_dev" WITH (FORCE)' -c 'CREATE DATABASE "tech-english_dev"' \
  -c 'DROP DATABASE IF EXISTS "tech-english_test" WITH (FORCE)' -c 'CREATE DATABASE "tech-english_test"'

# 3. マイグレーションと seed を流す
pnpm --filter api db:migrate
pnpm --filter api db:seed
pnpm --filter api db:seed:dictionary
pnpm --filter cron import:starter-vocabulary   # 単語帳の最初の束（@repo/starter-vocabulary を build してから）

# 4. CDC を使っていたときだけ張り直す（ClickHouse の migration は CDC を毎回作り直す）
DATA_WAREHOUSE_CDC=materialized_postgresql pnpm --filter @repo/data-warehouse dwh:migrate
```

test DB は `pnpm --filter api test` が実行のたびにマイグレーションを流すので、作り直した後は空のままでよい。
