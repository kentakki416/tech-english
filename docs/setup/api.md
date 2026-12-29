# apps/api セットアップ手順

`apps/api`（Express.js + TypeScript の API サーバー）のローカル開発環境セットアップ手順。設計思想・テストの方針は [`apps/api/README.md`](../../apps/api/README.md) を参照。

## 目次

- [1. 前提ツール](#1-前提ツール)
- [2. 依存パッケージのインストール](#2-依存パッケージのインストール)
- [3. 環境変数 (.env.keys) の配置](#3-環境変数-envkeys-の配置)
- [4. Postgres / Redis を起動](#4-postgres--redis-を起動)
- [5. マイグレーションとシードデータ](#5-マイグレーションとシードデータ)
- [6. 開発サーバー起動](#6-開発サーバー起動)
- [7. テスト実行](#7-テスト実行)

## 1. 前提ツール

- Node.js `^22.15.0 || >=24.0.0`
- pnpm >= 9.0.0
- Docker (Postgres / Redis をローカル起動するため)

```bash
node --version
pnpm --version
docker --version
```

## 2. 依存パッケージのインストール

ワークスペース全体のインストールは **プロジェクトルートから** 実行する。

```bash
cd <project-root>
pnpm install
```

## 3. 環境変数 (.env.keys) の配置

`apps/api/.env.local` は [dotenvx](https://dotenvx.com/) で暗号化されている。復号鍵 `.env.keys` を管理者から受け取り、**プロジェクトルートに配置**する (`apps/api/.env.keys` はルートへのシンボリックリンク)。

```
<project-root>/
├── .env.keys                       ← ここに配置
└── apps/api/.env.keys              → ../../.env.keys (シンボリックリンク、git 管理)
```

詳細はルート README の [env は dotenvx で管理する](../../README.md#env-は-dotenvx-で管理する) を参照。

> ⚠️ `apps/api` ディレクトリで `cd` してから `dotenvx set` を叩くと、シンボリックリンクが実体ファイルで上書きされて鍵が壊れる。値の追加・更新は **必ずプロジェクトルートから** `npx dotenvx set KEY "value" -f apps/api/.env.local` を実行すること。

## 4. Postgres / Redis を起動

プロジェクトルートの `docker-compose.yaml` で Postgres 16 と Redis 7 が定義されている。

```bash
cd <project-root>
docker compose up -d
docker compose ps           # postgres / redis が healthy か確認
```

| サービス | 接続情報 |
|---|---|
| Postgres | `postgresql://postgres:password@localhost:5433/tech-english_dev` |
| Redis | `redis://localhost:6380` |
| ClickHouse | `http://localhost:8124`（DB: `tech_english` / user: `default` / password: `password`） |
| ClickStack（OpenTelemetry の送り先） | UI `http://localhost:8090` / OTLP `http://localhost:4318` |

接続情報は `apps/api/.env.local` の `DATABASE_URL` / `REDIS_URL` と一致している前提。

## 5. マイグレーションとシードデータ

スキーマとマイグレーションは `packages/db` にあり（Drizzle）、`apps/api` 側のスクリプトから `.env.local` を読み込んで委譲する。コマンドと手順は [`packages/db/CLAUDE.md`](../../packages/db/CLAUDE.md)。

```bash
cd apps/api
pnpm db:migrate             # 未適用の migration を適用
pnpm db:seed                # シードデータ投入 (任意)
pnpm db:seed:dictionary     # 英和辞書（EJDict-hand）の投入。GitHub から取得する。単語の意味を引く API に必要
pnpm db:studio              # Drizzle Studio で DB を見る (任意)
```

スキーマを変えたときは `pnpm db:generate` で migration を作ってから `pnpm db:migrate` で適用する。

ClickHouse（行動イベントの `events`。Postgres から取り込む CDC と view は既定では作らない）は、Postgres の migration の後に別のコマンドで適用する。`docker compose up` だけでは作られない。詳細は [`docs/tech-stack/clickhouse/migration.md`](../tech-stack/clickhouse/migration.md)。

```bash
cd <project-root>
pnpm --filter @repo/data-warehouse dwh:migrate
```

ローカル DB を空から作り直す手順は [`packages/db/CLAUDE.md`](../../packages/db/CLAUDE.md#ローカル-db-の作り直し) を参照。

## 6. 開発サーバー起動

```bash
cd apps/api
pnpm dev                    # tsx watch でホットリロード (port 8080)

# ヘルスチェック
curl http://localhost:8080/api/health
```

## 7. テスト実行

`apps/api` のテストは「Service ユニットテスト」(DB 不要) と「Controller インテグレーションテスト」(実 DB / 実 Redis 使用) の 2 種類。

```bash
cd apps/api
pnpm test                   # 全テスト (TEST_DB_NAME の DB、未設定なら tech-english_test に対して db:migrate 後に実行)
pnpm test test/service      # パスで絞り込む (引数は vitest run に渡る。先に db:migrate が走るので Postgres は要る)
pnpm test:watch             # watch モード
pnpm test:coverage          # カバレッジ計測 (coverage/ に出力)
```

> インテグレーションテストはテスト用 DB (`tech-english_test`) を使う。DB は Postgres コンテナの初回起動時に `infra/postgres/init/` が作り、`pnpm test` が毎回 `db:migrate` を流す。worktree ごとに DB を分けて並行で流すときは、下の「worktree ごとに分けて流す」の手順で `TEST_DB_NAME`・`TEST_REDIS_DB` を付ける。

### worktree ごとに分けて流す

Postgres と Redis は全員で 1 つのコンテナを使う。既定のまま 2 つの worktree が同時にテストを流すと、互いの TRUNCATE と FLUSHDB でテストのデータを消し合って、関係の無いテストが落ちる。branch ごとに migration が違うと、ほかの branch が足したテーブルも DB に残る。並行で作業する（AI のエージェントを含む）ときは、worktree ごとに DB 名と Redis の DB の番号を分ける。

```bash
# 1. 初回だけ、自分のテストの DB を作る（Postgres のコンテナが作るのは tech-english_test だけ。migration は pnpm test が毎回流す）
docker exec tech-english-postgres psql -U postgres -c 'CREATE DATABASE "tech-english_<名前>_test"'

# 2. env を前に付けて流す。Redis の番号は 2〜15 から、ほかの worktree と重ならないものを選ぶ
cd apps/api
TEST_DB_NAME=tech-english_<名前>_test TEST_REDIS_DB=<番号> pnpm test

# 3. worktree を消すときに、DB も消す。migration を作り直したときや、同じ worktree で別の branch に移ったときは、消してから 1 で作り直す
docker exec tech-english-postgres psql -U postgres -c 'DROP DATABASE IF EXISTS "tech-english_<名前>_test" WITH (FORCE)'
```

- 3 で作り直すのは、DB に前の migration の適用履歴とテーブルが残るため。Drizzle は適用済みかを migration の名前で照合するので、作り直した migration が `already exists` で止まったり、残ったテーブルでテーブルの一覧を見るテスト（`user-delete-cascade.test.ts` など）が落ちたりする
- DB を作らずに流すと、migration が `database "tech-english_<名前>_test" does not exist` で止まる
- `TEST_REDIS_DB` は付け忘れたり 1 にしたりすると止まる。DB だけを分けると、Redis は既定で流す worktree と DB 1 を共有したまま、互いの FLUSHDB で refresh token などを使うテストが落ちるため
- ルートの `pnpm test`（turbo）から流しても、2 つの env は api のテストに渡る（`turbo.json` の `passThroughEnv`）

テストの方針は [`apps/api/README.md`](../../apps/api/README.md) の「テストの方針」、書き方の決まり（describe の分け方・アサーションの方針）は [`apps/api/CLAUDE.md`](../../apps/api/CLAUDE.md) の「テスト戦略」を参照。
