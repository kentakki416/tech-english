# tech-english

Turborepo + pnpm モノレポのフルスタックアプリケーションテンプレート。

Web / Admin / Mobile のフロントエンド、Express の API、定期実行タスク（cron）、常駐 worker と、それらが共有する DB / ロガー / エラー型 / キュー / 分析イベント基盤を最初から揃えています。AWS（ECS Fargate）へのデプロイ用 Terraform と GitHub Actions も含まれます。

- **このテンプレートから新しいプロジェクトを作る** → [新規プロジェクトを作る](#新規プロジェクトを作る)
- **既存プロジェクトの開発に参加する** → [ローカル開発を始める](#ローカル開発を始める) → [ドキュメント案内](#ドキュメント案内)

## 目次

- [新規プロジェクトを作る](#新規プロジェクトを作る)
  - [1. テンプレートをコピーする](#1-テンプレートをコピーする)
  - [2. プロジェクト名を置き換える](#2-プロジェクト名を置き換える)
  - [3. 環境変数の鍵を作り直す](#3-環境変数の鍵を作り直す)
  - [4. AWS にデプロイする（必要になったら）](#4-aws-にデプロイする必要になったら)
- [ローカル開発を始める](#ローカル開発を始める)
  - [前提ツール](#前提ツール)
  - [手順](#手順)
  - [ポート](#ポート)
  - [よく使うコマンド](#よく使うコマンド)
- [構成](#構成)
  - [技術スタック](#技術スタック)
- [ドキュメント案内](#ドキュメント案内)
  - [技術スタックの採用理由と挙動](#技術スタックの採用理由と挙動)
  - [セットアップ・運用](#セットアップ運用)
  - [各 app](#各-app)
  - [仕様・設計](#仕様設計)
  - [Claude Code](#claude-code)
- [開発のルール](#開発のルール)
  - [env は dotenvx で管理する](#env-は-dotenvx-で管理する)
  - [コーディング規約](#コーディング規約)

## 新規プロジェクトを作る

### 1. テンプレートをコピーする

```bash
# プロジェクト名を指定する
./scripts/setup/copy-template.sh ../my-new-app my-new-app

# プロジェクト名を省略すると、コピー先のディレクトリ名が使われる
./scripts/setup/copy-template.sh ~/workspace/my-new-app
```

git 管理のファイルのうちコミット済みの内容（HEAD）だけを、`.env.keys`（各 app の symlink）/ `pnpm-lock.yaml` / `.serena` を除いてコピーし、ルート `package.json` の `name` を置換します。コミットしていない変更はコピーされません。

### 2. プロジェクト名を置き換える

コピー元のプロジェクト名（`tech-english`）がコード内に残っています。

```bash
git grep -n "tech-english"
```

主な箇所は `README.md` / `docker-compose.yaml`（コンテナ名・DB 名）/ `infra/terraform/`（bootstrap の state バケット名など）/ `.github/workflows/` です。

### 3. 環境変数の鍵を作り直す

コピーした各 app の `.env.local` は、テンプレートの鍵で暗号化されたままです。新しいプロジェクト用の鍵で暗号化し直してください。コマンドは **必ずプロジェクトルートで** 実行します（理由は [env は dotenvx で管理する](#env-は-dotenvx-で管理する) を参照）。

```bash
# 1. テンプレートの .env.keys を一時的にルートへ置き、平文に戻す
for app in api web admin mobile cron worker; do
  npx dotenvx decrypt -f apps/$app/.env.local
done
rm .env.keys

# 2. 新しい鍵で暗号化する（ルートに新しい .env.keys が生成される）
for app in api web admin mobile cron worker; do
  npx dotenvx encrypt -f apps/$app/.env.local
done

# 3. 各 app からルートの .env.keys を参照する symlink を張り直す
for app in api web admin mobile cron worker; do
  ln -s ../../.env.keys apps/$app/.env.keys
done
```

生成された `.env.keys` は git に入りません。チームメンバーにはリポジトリ外の安全な経路で渡してください。

### 4. AWS にデプロイする（必要になったら）

初回セットアップ（bootstrap → account → GitHub Environments → env apply → DNS 委任 → seed-secrets → image push）は [docs/setup/infra.md](docs/setup/infra.md) の手順に従います。

## ローカル開発を始める

### 前提ツール

- Node.js `^22.15.0 || >=24.0.0`
- pnpm >= 9
- Docker（Postgres / Redis / ClickHouse / ClickStack をローカルで起動するため）

### 手順

```bash
# 1. 依存をインストールする
pnpm install

# 2. 管理者から受け取った .env.keys をプロジェクトルートに置く
#    （各 app の .env.keys はルートへの symlink として git 管理されている）

# 3. Postgres / Redis / ClickHouse / ClickStack（OpenTelemetry の送り先）を起動する
docker compose up -d

# 4. Drizzle の migration を適用する
pnpm --filter api db:migrate

# 5. ClickHouse の migration を適用する（events テーブル）
#    Postgres からの CDC は既定では作らない（docs/tech-stack/clickhouse/cdc.md の「ローカルの CDC」）
pnpm --filter @repo/data-warehouse dwh:migrate

# 6. 全アプリを起動する
pnpm dev
```

app 単体で起動するときは `pnpm --filter <app> dev`（例: `pnpm --filter web dev`）を使います。API のテスト実行や seed 投入などの詳細は [docs/setup/api.md](docs/setup/api.md) を参照してください。

### ポート

| サービス | URL / 接続先 |
|---|---|
| web | http://localhost:3000 |
| admin | http://localhost:3030 |
| api | http://localhost:8080 |
| Postgres | `localhost:5433` |
| Redis | `localhost:6380` |
| ClickHouse | `localhost:8124`（HTTP）/ `localhost:9003`（native） |
| ClickStack（トレース・ログ・メトリクスの UI） | http://localhost:8090 |
| ClickStack（OTLP の受け口） | `localhost:4318`（HTTP）/ `localhost:4317`（gRPC） |

ミドルウェアのポートは、他プロジェクトとの衝突を避けるため既定値からずらしています（ClickStack の OTLP の受け口は、アプリが送る先の既定値に合わせて既定値のままです）。変えたい場合は `POSTGRES_PORT` などの環境変数で上書きできます（`docker-compose.yaml` を参照）。

### よく使うコマンド

```bash
pnpm dev          # 全アプリを dev 起動
pnpm build        # 全アプリをビルド
pnpm lint         # ESLint
pnpm lint:fix     # ESLint 自動修正（ファイル変更後に実行する）
pnpm test         # テスト
```

## 構成

```mermaid
graph TB
    subgraph Apps
        Web["apps/web<br/>Next.js 16 :3000"]
        Admin["apps/admin<br/>Next.js 16 :3030"]
        Mobile["apps/mobile<br/>Expo / React Native"]
        API["apps/api<br/>Express 5 :8080"]
        Cron["apps/cron<br/>定期実行タスク (1 回実行で exit)"]
        Worker["apps/worker<br/>常駐 worker"]
    end

    subgraph DomainDir["domain/（業務を知り、外部サービスを呼ばない）"]
        Schema["api-schema<br/>Zod スキーマ"]
        Domain["core<br/>業務の型・判定"]
        Feature["feature/*<br/>教材の検査・本文の切り分け"]
    end

    subgraph Packages["packages/（外部サービスにつなぐもの・業務に依らない道具）"]
        DB["db<br/>Drizzle"]
        Logger["logger"]
        Errors["errors<br/>Result&lt;T&gt;"]
        RedisPkg["redis"]
        Queue["queue<br/>JobQueue 抽象"]
        Events["events<br/>行動イベント"]
        DWH["data-warehouse<br/>ClickHouse"]
        Storage["storage<br/>local / S3"]
    end

    subgraph Middleware
        PostgreSQL[(PostgreSQL 16)]
        Redis[(Redis 7)]
        ClickHouse[(ClickHouse)]
    end

    Web --> API
    Admin --> API
    Mobile --> API

    Web --> Schema
    Admin --> Schema
    Mobile --> Schema
    API --> Schema

    Schema --> Domain
    Feature --> Domain
    DB --> Domain

    API --> Domain
    API --> Feature
    API --> DB
    API --> Errors
    API --> Events
    API --> Queue
    API --> RedisPkg
    Cron --> Domain
    Cron --> Feature
    Cron --> DB
    Cron --> Errors
    Cron --> Storage
    Worker --> Domain
    Worker --> Feature
    Worker --> DB
    Worker --> Errors
    Worker --> Queue
    Worker --> RedisPkg
    Worker --> DWH

    Events --> Queue
    Events --> Domain
    Queue --> Errors
    Queue --> RedisPkg
    DB --> PostgreSQL
    RedisPkg --> Redis
    DWH --> ClickHouse
```

矢印は「左が右を使う」の向きです。`logger` はすべての server-side app と大半の package が、`otel` はすべての server-side app が使うため省略しています。

| パッケージ | 役割 |
|---|---|
| [domain/api-schema](domain/api-schema/README.md) | API のリクエスト / レスポンスの Zod スキーマ（`@repo/api-schema`）。フロントと API で共有する |
| [domain/core](domain/core/README.md) | 業務が決める形の型と、業務の判定・計算（純粋関数） |
| [domain/feature/grammar-content](domain/feature/grammar-content/README.md) | 文法の教材の正本と、build のときの検査・カタログの書き出し |
| [domain/feature/passage-extractor](domain/feature/passage-extractor/README.md) | 英文の文書（Markdown / MDX / HTML）の本文の抽出と、本文候補への切り分け |
| [domain/feature/starter-vocabulary](domain/feature/starter-vocabulary/README.md) | 単語帳の最初の束の教材と、その検査 |
| [packages/db](packages/db/README.md) | DB スキーマ / migration / client factory（Drizzle） |
| [packages/logger](packages/logger/README.md) | `ILogger` と pino / winston / console / silent 実装 |
| [packages/errors](packages/errors/README.md) | `Result<T>` / `ApiError` / 業務エラー生成ヘルパ |
| [packages/redis](packages/redis/README.md) | `createRedisClient` |
| [packages/queue](packages/queue/README.md) | `JobQueue` / `JobConsumer` の抽象と BullMQ 実装 |
| [packages/events](packages/events/README.md) | 行動イベントの型と `EventTracker`（fire-and-forget で送出） |
| [packages/data-warehouse](packages/data-warehouse/README.md) | `DataWarehouse` 抽象と ClickHouse 実装。ClickHouse のテーブル・view の migration |
| [packages/storage](packages/storage/README.md) | `createStorage` と local / S3 実装 |
| [packages/otel](packages/otel/README.md) | OpenTelemetry の SDK の起動と終了。トレース・warn 以上のログ・メトリクスを OTLP で送る |
| [packages/eslint-config](packages/eslint-config/README.md) / [packages/typescript-config](packages/typescript-config/README.md) | 共有 lint / tsconfig |

`packages/` の作り方（factory で作らせる・実装を export しない）の理由は [packages/README.md](packages/README.md) にまとめています。

### 技術スタック

採用した理由と、使うときに知っておくべき挙動は [docs/tech-stack/](docs/tech-stack/README.md) にまとめています（今は Drizzle / ClickHouse / OpenTelemetry）。

#### モノレポ・ビルド
![Turborepo](https://img.shields.io/badge/Turborepo-EF4444?style=for-the-badge&logo=turborepo&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white)

#### バックエンド
![Express](https://img.shields.io/badge/Express%205-000000?style=for-the-badge&logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Drizzle](https://img.shields.io/badge/Drizzle%201.0-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![BullMQ](https://img.shields.io/badge/BullMQ-DC382D?style=for-the-badge&logo=redis&logoColor=white)

#### フロントエンド
![Next.js](https://img.shields.io/badge/Next.js%2016-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React%2019-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS%20v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

#### モバイル
![Expo](https://img.shields.io/badge/Expo%2054-000020?style=for-the-badge&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native%200.81-61DAFB?style=for-the-badge&logo=react&logoColor=black)

#### 認証
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Google OAuth](https://img.shields.io/badge/Google%20OAuth-4285F4?style=for-the-badge&logo=google&logoColor=white)

#### データベース・キャッシュ・分析
![PostgreSQL](https://img.shields.io/badge/PostgreSQL%2016-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis%207-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![ClickHouse](https://img.shields.io/badge/ClickHouse-FFCC01?style=for-the-badge&logo=clickhouse&logoColor=black)

#### テスト
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

#### ロギング・環境変数
![Pino](https://img.shields.io/badge/Pino-687634?style=for-the-badge&logo=pino&logoColor=white)
![OpenTelemetry](https://img.shields.io/badge/OpenTelemetry-000000?style=for-the-badge&logo=opentelemetry&logoColor=white)
![dotenvx](https://img.shields.io/badge/dotenvx-000000?style=for-the-badge&logo=dotenv&logoColor=white)

#### インフラ・CI/CD
![AWS](https://img.shields.io/badge/AWS-232F3E?style=for-the-badge&logo=amazonwebservices&logoColor=white)
![ECS Fargate](https://img.shields.io/badge/ECS%20Fargate-FF9900?style=for-the-badge&logo=amazonecs&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-7B42BC?style=for-the-badge&logo=terraform&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

## ドキュメント案内

### 技術スタックの採用理由と挙動

技術ごとに、採用した理由と使うときに知っておくべき挙動をまとめています。入口は [docs/tech-stack/README.md](docs/tech-stack/README.md) です。

| ドキュメント | 内容 |
|---|---|
| [drizzle.md](docs/tech-stack/drizzle.md) | Postgres の ORM（Prisma から移った理由 / マイグレーション / 接続 / CHECK 制約 / リードレプリカ） |
| [clickhouse/](docs/tech-stack/clickhouse/README.md) | 行動イベントの分析先（採用理由 / 方式の選択 / ホスティング / 集計クエリの注意 / CDC / migration） |
| [opentelemetry.md](docs/tech-stack/opentelemetry.md) | 運用の観測（採用理由 / 行動イベントとの違い / 2 段の送り方 / 送れないとき・終わるときの挙動 / 負荷） |

### セットアップ・運用

| ドキュメント | 内容 |
|---|---|
| [docs/setup/api.md](docs/setup/api.md) | API のローカル起動・テスト実行の詳細 |
| [docs/setup/infra.md](docs/setup/infra.md) | AWS インフラの初回セットアップ |
| [infra/README.md](infra/README.md) | インフラ構成 / dev と prd の差分 / デプロイフロー / 日常運用コマンド |

### 各 app

設計と運用方針は各 app の README、実装時の規約は各 app の `CLAUDE.md` にあります。

| app | 内容 |
|---|---|
| [apps/api](apps/api/README.md) | レイヤードアーキテクチャ / Result 型 / DI / テスト戦略 |
| [apps/web](apps/web/README.md) | Web アプリ |
| [apps/admin](apps/admin/README.md) | 管理画面 |
| [apps/mobile](apps/mobile/README.md) | モバイルアプリ |
| [apps/cron](apps/cron/README.md) | 定期実行タスク（本番は EventBridge 等で起動） |
| [apps/worker](apps/worker/README.md) | Queue を処理する常駐 worker |

### 仕様・設計

機能の設計書は main には置かず、`kentakki416` ブランチ（main に merge しない）の `docs/kentakki416/tasks/{feature}/` で管理する。機能の一覧は `git fetch origin kentakki416` してから `git show origin/kentakki416:docs/kentakki416/tasks/README.md` で読む。新機能は実装前にそこへ設計書を作る。

### Claude Code

| ドキュメント | 内容 |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Claude Code 向けのプロジェクト全体ガイド |
| [.claude/README.md](.claude/README.md) | Agents / Commands / Skills の設定 |
| [docs/mcp.md](docs/mcp.md) | MCP サーバーの一覧・使い方・追加方法 |

MCP サーバーの設定はルートの `.mcp.json` にあります。起動時に読み込ませるには `claude --mcp-config=./.mcp.json` を使います。

## 開発のルール

### env は dotenvx で管理する

env を必要とする app / package は、例外なく [dotenvx](https://dotenvx.com/) で管理します。

- 値は各 app の `.env.local` に置き、ルートの `.env.keys` で暗号化してコミットする
- 起動スクリプトは `dotenvx run -f .env.local -- <command>` を経由する。スクリプトに `DATABASE_URL=...` のように env を直書きしたり、独自の env ローダを持ち込まない
- 本番はコンテナ / CI 側が env を渡す。dotenvx は既にセットされた env を上書きしないため、`dotenvx run` を経由したままでも本番の値が優先される

値の追加・更新は **必ずプロジェクトルートで** 実行します。app のディレクトリに `cd` して実行すると、symlink の `.env.keys` が実体ファイルで上書きされ、app ごとに別の鍵が生成されてしまいます。

```bash
npx dotenvx set KEY "value" -f apps/<app>/.env.local   # 値を追加・更新する
npx dotenvx get -f apps/<app>/.env.local               # 復号した値を確認する
```

新しく env を必要とする app / package を追加したら、`ln -s ../../.env.keys <dir>/.env.keys` で symlink を張り、`.env.local` を作って `dotenvx run` 経由で起動します。

### コーディング規約

命名・コメント・関数の書き方など、lint で強制できない規約は [CLAUDE.md の「コーディング規約」](CLAUDE.md#コーディング規約) にまとめています。ファイルを変更したら `pnpm lint:fix` を実行してください。
