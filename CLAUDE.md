# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Turborepo + pnpm モノレポ。

### Apps

- **apps/web**: Next.js 16 web application (port 3000)
- **apps/admin**: Next.js 16 admin dashboard (port 3030)
- **apps/mobile**: Expo/React Native mobile application
- **apps/api**: Express.js API server (port 8080)
- **apps/cron**: 定期実行タスク（タスク 1 回実行で exit するモデル。本番は EventBridge / CronJob 等で起動）
- **apps/worker**: 常駐型 worker（BullMQ ベース）。英文の収集（admin の今すぐ収集）もここで行う

### Packages

- **packages/schema**: Shared Zod schemas (`@repo/api-schema`)
- **packages/db**: DB スキーマ / マイグレーション / client factory (`@repo/db`)。ORM は Drizzle（`createDrizzleClient`）（`packages/db/README.md` 参照）
- **packages/logger**: `ILogger` + pino/winston/console/silent + AsyncLocalStorage context (`@repo/logger`)
- **packages/errors**: `Result<T>` + `ApiError` + 業務エラー生成ヘルパ (`@repo/errors`)
- **packages/redis**: `createRedisClient` factory（BullMQ / Pub/Sub 対応）(`@repo/redis`)
- **packages/queue**: Queue 抽象 (`JobQueue<T>` / `JobProcessor<T>` / `JobConsumer`) + BullMQ 実装 (`@repo/queue`)。ハンドラ側は実装を知らないため、SQS / Cloud Tasks 等への差し替えが可能
- **packages/domain**: api / cron / worker が共有するドメイン型 (`@repo/domain`)。型・定数・純粋関数のみ・依存ゼロ。**Repository interface と Drizzle の型は置かない**。enum 的な値の集合はここが SSOT で、api-schema は `z.enum` をここの定数から作り、DB は Drizzle のスキーマでここの定数から `CHECK` 制約を作る（`packages/domain/README.md` 参照）
- **packages/data-warehouse**: `DataWarehouse` 抽象 + ClickHouse 実装 + `createDataWarehouse` factory (`@repo/data-warehouse`)。分析イベントの書き込み先。ClickHouse の DDL（版管理する migration / CDC の view）と migration コマンドは `clickhouse/` に置き、ライブラリの build には含めない（採用理由・CDC・migration の書き方は `docs/tech-stack/clickhouse/`）
- **packages/events**: 行動イベントの型定義 + `EventTracker` 抽象 + Queue 実装 (`@repo/events`)。送出は fire-and-forget で、失敗を呼び出し元に伝播させない
- **packages/storage**: `createStorage` factory + local / S3 実装 (`@repo/storage`)
- **packages/eslint-config** / **packages/typescript-config**: 共有 lint / tsconfig
- **packages/features/content-extractor**: Markdown / MDX / HTML の本文の抽出と本文候補への切り分け、サイトのページの取得（robots.txt・SSRF 対策）(`@repo/content-extractor`)。本文の抽出は worker の収集（admin の今すぐ収集）と api の URL からの取り込みで共有し、サイトの取得は api の URL からの取り込みだけが使う。env も DB も知らない（`packages/features/content-extractor/README.md` 参照）
- **packages/features/grammar-content**: 文法の解説書の教材の正本（Markdown + YAML）と、build のときの検査と `dist/catalog.json` の書き出し (`@repo/grammar-content`)。実行時は `loadGrammarCatalog()` で JSON を読むだけで、remark などの検査の依存は build のときだけ使う。カタログは正解を含むので web は直接読まず、api が起動時に読んで正解を除いて返す（`GET /api/grammar`。`packages/features/grammar-content/README.md` 参照）

**共通パッケージの方針**: `db` / `logger` / `errors` / `redis` / `storage` は server-side app 横断で使う共通基盤。client は **factory のみを export** し、各 app の `src/index.ts` で 1 回生成して Repository に DI する。新規 server-side app (cron / worker / batch) も同じ流儀に従う。

**置き場所の決め方**: server-side の app（api・cron・worker）で新しいコードを書くときは、次の 1 から順に当てはめ、最初に当たったところに置く。web・admin・mobile は lint（`packages/eslint-config/frontend-boundary.js`）で `@repo/api-schema` 以外の `@repo/*` を import できないので、5 を除いてこの決め方の外にある。

1. 依存ゼロの、業務の定義・定数・規則（enum 的な値の集合・型・定数・純粋関数）→ `packages/domain`。使う app が 1 つでも、定義と定数はここに集める。Repository の interface・Drizzle の型・Node 専用の API は置かない（`packages/domain/README.md`）。API の request / response の形 → `packages/schema`
2. 共通基盤（上の「共通パッケージの方針」の 5 つに `queue`・`data-warehouse`・`events` を加えた、永続化・メッセージング・ログ・エラー・分析など app をまたぐ関心の基盤）と同じ種類のもの → `packages/{名前}`。client を作るものは factory だけを export する。基盤が持つ定数（Queue の名前など）もその package に置く。lint と tsconfig の共有の設定（`eslint-config`・`typescript-config`）も `packages/` に置く
3. 各 app の controller / service / job のハンドラ（その入口の処理の流れ）、入口の都合だけの処理（request の値の読み取り・レスポンスへの変換など）、その app の実行の設定だけの定数（認証を求めないパス・スケジュール・閾値など）、その app の service だけが使う小さな補助（`src/lib`）→ その app の中（`apps/{app}/src`）。ほかの処理を書きたくなったら、1 か 6 に移す
4. repository と、外部サービスを呼ぶ client（`apps/api/src/client/` など）→ その app の中。repository の interface は app ごとに要る操作が違い、共有すると使わないメソッドが漏れるため。同じ操作を 2 つ以上の app で共通にしたくなったら、その操作だけを 6 の `packages/features/{名前}` に移す。repository は移した先でも `src/repository/` に置き、その package の `eslint.config.js` に app と同じ `db-boundary` の lint を入れる（テーブル定義を import してよいのは `src/repository/**` だけ）。client は移した先の package にそのまま置く。DB などの client は今までどおり各 app の `src/index.ts` で作って渡す
5. app が実行時に読まない道具のうち、依存を持つ workspace の package にするもの（書き出し・生成など。対象の app を問わない）→ `tools/{名前}`（最初の 1 つを置くときに `pnpm-workspace.yaml` に `tools/*` を足す）。依存を持たないシェルのスクリプトは `scripts/`（`scripts/README.md`）
6. 1〜5 に当たらない処理（外部ライブラリや I/O を持つもの、業務に依らない汎用の処理）のうち、2 つ以上の app で共通するもの、または名前で呼べるひとまとまりの機能（本文の抽出・教材とその検査など）→ `packages/features/{名前}`。ひとまとまりの機能は、使う app が 1 つでもここに置く。web などの `src/features/`（画面の機能ごとの API の呼び出し）とは別のもの。`domain` に入れないのは、依存を持つと `domain` の依存ゼロが崩れ、業務に依らない処理が業務の定義に混ざるため。機能ごとに別の package にし（まとめて 1 つにしない）、使わない app に依存を持ち込まない

package の名前（`@repo/...`）は置き場所に依らないので、移しても import は変わらない。

**env の検証は各 app の `src/env.ts` にインラインで定義する**（Zod スキーマ + `safeParse → process.exit(1)`）。共通の env 検証パッケージは持たず、`apps/{app}/src/env.ts` 単独で env 仕様が完結するようにする。`apps/web` / `apps/admin` は `server-only` でガードして client component からの import を防ぐ。`apps/mobile` は RN に server が無く `process.exit` も使えないため、`EXPO_PUBLIC_*` を静的に列挙して検証し、不正なら throw する（詳細は `apps/mobile/CLAUDE.md`）。

### Infra

- **infra/terraform**: AWS Infrastructure as Code

### 作業時に参照するドキュメント

各ディレクトリでの作業時は **対応する `CLAUDE.md` を参照してください**:

- API → `apps/api/CLAUDE.md`（レイヤードアーキテクチャ / Result型 / テスト戦略 / dotenvx / Admin方針 / DI assembly）
- Web → `apps/web/CLAUDE.md`
- Admin → `apps/admin/CLAUDE.md`
- Mobile → `apps/mobile/CLAUDE.md`
- Cron → `apps/cron/CLAUDE.md`（task / repository 構造 / env 検証 / runTask と終了コード / Docker / 本番起動想定）
- Worker → `apps/worker/CLAUDE.md`（Queue 抽象 / BullMQ → 他実装への切り替え方 / 新 Queue の追加手順 / 冪等性）
- スキーマ → `packages/schema/CLAUDE.md`（スキーマ命名規則）
- Terraform → `infra/terraform/CLAUDE.md`

アーキテクチャ・規約のトピック別まとめは [`docs/onboarding/`](docs/onboarding/README.md)（人間向けキャッチアップ。正典は各 `CLAUDE.md`）。ClickHouse などの採用理由と挙動は [`docs/tech-stack/`](docs/tech-stack/README.md)。

## Common Commands (root)

```bash
pnpm dev          # 全アプリを dev 起動
pnpm build        # 全アプリをビルド
pnpm lint         # ESLint
pnpm lint:fix     # ESLint 自動修正
pnpm test         # テスト
pnpm typecheck    # 型チェック（tsc --noEmit。web / admin は next typegen、mobile は expo customize tsconfig.json で route の型を作ってから）。vitest は型を見ないので、CI はこれを別に流す
```

各アプリ固有のコマンドは対応サブディレクトリの `CLAUDE.md` を参照。前提は Node.js `^20.19.4 || ^22.13.0 || >=24.0.0`（依存の `engines` に合わせた範囲。20 系の下限 20.19.4 は mobile の React Native 0.81 / Metro 0.83 の、22 系の下限 22.13 と 21・23 系を外すのは jsdom 29 と Vitest 4 の `engines` による。jsdom 29 は web のテストのほか、api・worker が実行時に読む `@repo/content-extractor` も使う）/ pnpm >=9（インフラ作業時は Terraform + AWS CLI）。

## Code Style

ESLint v9 flat config。**ファイル変更後は `pnpm lint:fix` を実行し、コミットの前に `coding-style` skill で lint が見ない規約（以下）を差分に対して見直す。** ルールの実体は `packages/eslint-config/`。セミコロン / クォート / インデント / import 順 / 命名（case）/ クラスメンバーの修飾子と `_` プレフィックス / `@repo/db`（Drizzle）と `@repo/*` の import 境界は**すべて lint が強制する**ので、ここには列挙しない。

lint で強制できていない規約は以下。

- **関数名は動詞から始める**。boolean を返す判定関数は `is` / `should` / `can` / `has` で始める
  - 例外: 複数条件をまとめて検証するものは `check` / `verify` / `validate` 可（`checkOrderPreconditions`）
  - 例外: 処理を実行して成否を返すものは動作の動詞のまま（`tryRefresh`）
  - 抽象的すぎる名前を避ける（`parseAmount` ✗ → `convertCommaAmountToNumber` ✓）
- **オブジェクトのキーはアルファベット順**（2 個以上）。`id` は先頭、`createdAt` / `updatedAt` / `deletedAt` は末尾
- **バレルエクスポート（index.ts）はファイル名順**
- **server-side の app（api・cron・worker）と package で業務の概念を受け渡す型（関数の引数・戻り値、repository の入出力）は、`@repo/domain` の型から `Pick` / `Omit` で作る**（`apps/api/src/repository/memo-repository.ts`）。domain に無い項目だけを `&` で足し、項目を手で書き写さない。書き写すと、domain の型を直したときに写した側だけ古いまま残るため
  - 業務の概念の型（エンティティ・値の集合・教材・本文候補など）の正本は `@repo/domain`。ほかの app・package で定義し直さない
  - 自分で定義してよいのは、外の形（外部 API のレスポンス・DB の Row・教材の入力ファイル）、repository の interface と DI の型（`repo: { xxxRepository }` など）、API の契約（`@repo/api-schema`）だけ。web・admin・mobile は `@repo/domain` を import できないので、この決まりの外
- **React JSX props**: callbacks last, shorthand first, reserved first
- **Function style**: api / cron / worker は `const` + アロー関数、web / admin / mobile のコンポーネントは `function`
- **コメントに書くのは「名前と型から読めない挙動」か「なぜその選択にしたか（採らなかった案・外部の制約）」だけ**。書きたくなったら、先に名前で表せないか考える
  - 名前の言い換え・呼び出し元や置き場所・変更の経緯（コミット / PR に書く）はコメントにしない
  - 同じ制約・理由は、その制約を持つ定義の側に 1 か所だけ書く。呼び出し側では繰り返さない
  - 内部関数が外側の変数を読み書きするときは、その挙動（何度呼んでも 1 回しか動かない など）を 1 行で書く。引数と戻り値に出ないため
- **ブロックコメントは `/** */`**（`//` は使わない）。1 行の内容でも複数行形式で書く
- **web / admin で server 側の処理（API 呼び出し・env 参照）を書くモジュールは先頭に `import "server-only"` を置く**。client component から import されたらビルドが落ちるようにするため（lint では検出できない）
- **テストのためだけに export する関数・定数は、ファイル末尾の `export const forTesting = { ... }` にまとめる**。個別に `export` しない。テスト側は `const { xxx } = forTesting` で取り出す
  - `forTesting` を持つファイルを `index.ts` で `export *` しない（名前を列挙して re-export する）。`export *` だと公開 API に漏れ、同じ index で 2 つ以上あると TS2308 で衝突する
  - テスト以外から `forTesting` を使うと lint エラーになる（`packages/eslint-config/test-only-exports.js`）

lint 設定自体を触るときの注意:

- `eslint-config-next` / `eslint-config-expo` を使う app では `@typescript-eslint` を再定義しない（"Cannot redefine plugin"）
- `commonRules` を spread する config には `plugins: { ...commonPlugins }` も並べる（plugin 未登録の namespace を rules で参照すると ESLint が起動時に落ちる）
- import 境界の lint が防げるのは直接 import だけで、`interface` の戻り値経由の型伝播は防げない（`packages/eslint-config/README.md`）

## Documentation Guidelines

- 仕様書・設計書は **main には置かず、`kentakki416` ブランチの `docs/kentakki416/tasks/{feature}/` にだけ置く**（main に merge しないブランチ。読むときは `git fetch origin kentakki416` してから `git show origin/kentakki416:docs/kentakki416/tasks/...`）。**コードのコメントや main のドキュメントから、設計書へのリンク・パスと、設計書の名前・節名での参照（「〜 README「〜」」など）を書かない**（設計書が変わったときに更新漏れが起きるため。辿り方はルートの `README.md` に 1 か所だけ書いてある）。**実装前に必ず `design-feature` skill で作成する**（構成・テンプレート・step の書き方は同 skill が持つ）。デザインモックは `design-mock` skill
- ドキュメントは日本語で書く
- **図は Mermaid で書く**（フロー図 / シーケンス図 / ER 図 / 状態遷移図）。ASCII アートは使わない

## PR

- **マージの前に、CodeRabbit の未解決のスレッドを確かめる。** 直したものは resolve し、直さないものは PR 本文に理由を書いてから resolve する。未解決のまま残すと、直さないと決めたのか見落としたのかが後から分からない

## Important Notes

- スキーマパッケージは依存アプリより先にビルドする必要がある。スキーマ変更時は `cd packages/schema && pnpm build`
- Terraform state は S3 + S3 ネイティブロック（`use_lockfile = true`、Terraform 1.10+）構成（bootstrap で構成済み）
