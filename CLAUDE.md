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

### ディレクトリ

| 場所 | 置くもの |
| --- | --- |
| `domain/core` | 業務の型・定数・判定と計算（`@repo/domain`）。依存ゼロで、ブラウザでも動くコードだけ。enum 的な値の集合はここが正本で、api-schema の `z.enum` と DB の `CHECK` はここの定数から作る |
| `domain/api-schema` | API の契約（`@repo/api-schema`） |
| `domain/feature/{名前}` | 外部サービスを呼ばない業務のコードのうち、依存（ライブラリ・Node の API）を持つもの、または名前で呼べるひとまとまりの機能（`grammar-content`：文法の教材とその検査、`passage-extractor`：英文の文書を本文候補に切り分ける）。使う app が 1 つでもここに置く |
| `packages/` | 外部サービスにつなぐもの（`db`・`redis`・`queue`・`events`・`data-warehouse`・`storage`）と、業務に依らない道具（`logger`・`errors`・`eslint-config`・`typescript-config`）。client を作るものは factory だけを export し、各 app の `src/index.ts` で 1 回作って Repository に渡す。置いてよいものは下の「packages/ の決まり」 |
| `tools/{名前}`・`scripts/` | app が実行時に読まない道具。依存を持つ package は `tools/`（最初の 1 つで `pnpm-workspace.yaml` に `tools/*` を足す）、シェルのスクリプトは `scripts/`（`scripts/README.md`） |

`domain/` に置くのは、業務の言葉で書かれていて、かつ外部サービス（DB・Redis・S3・ClickHouse・HTTP・Queue）を呼ばないものだけ。業務を知らない道具（errors など）と外部サービスにつなぐ部品は `packages/` か app に置く（下の「packages/ の決まり」）。業務の判定と外部サービスの呼び出しが混ざるものは、判定を domain に、呼び出しを `packages/` か app の client に分ける。package ごとの説明は各 package の README にある。package の名前（`@repo/...`）は置き場所に依らないので、移しても import は変わらない。

型の置き場所は、その型の形を決めているのが業務か、使う場面かで決める。

- 業務が決める形（どの app・どの操作から見ても同じ意味・同じ形のもの）は `domain/core` に置く。業務の記録 1 件、業務で扱う物、業務の値の集合、業務の言葉で呼ぶ状態（提出済みの挑戦）
- 使う場面が決める形は、使う app に置き、項目は `domain/core` の型から `Pick` / `Omit` で取る。1 つの操作の入力と結果、API・画面に返す形、クエリの結果（集計・JOIN）、外の形（DB の Row・外部 API のレスポンス・教材の入力ファイル）
- `domain/` の中のコード（判定・計算・api-schema）と `packages/` が使う型と値は、使う場面が決める形でも `domain/core` に置く。依存の向きのため、それらは app の型を import できない

迷ったら「別の app・別の操作で同じものを扱うとき、同じ形で受け渡すか」を問う。受け渡すなら、業務が決める形。

### 依存の向き

- `apps → packages → domain` と `apps → domain` だけ。`packages/` は `domain/` を import してよい（`db` が `CHECK` の値を domain の定数から作る、など）
- `domain/` は `domain/` の中の package だけを import する。`domain/core` はどの package にも依存しない
- `domain/core` と `domain/api-schema` は web・mobile のバンドルに入るので、Node 専用の API を使わない
- web・admin・mobile が import してよい `@repo/*` は `@repo/api-schema` だけ
- import は lint（`packages/eslint-config` の `domain-boundary.js`・`frontend-boundary.js`）が package ごとの許可リストで止める。`package.json` の `dependencies` は lint が見ないので、レビューで確かめる

### packages/ の決まり

`packages/` は技術の部品の置き場所。用途や業務のまとまりで package を作らない。

1. 1 つの package には、1 つの技術・外部サービス、または業務に依らない道具だけを入れ、名前も技術で付ける（`db`・`redis`・`queue`・`storage`・`logger`）。用途や機能の名前（〜-extractor・collection・import）になるものは置かない。業務なら `domain/feature`、手順なら app の service に置く
2. 業務の判定・計算を書かない。テーブルの定義・ジョブの payload のような、外部サービスに渡す業務の形は置いてよいが、業務の値の集合（enum 的な定数）の正本は `@repo/domain` に置いて import する。送り元の app の名前のような、業務でない値はその package に置いてよい
3. 用途の流れ（取得 → 切り分け → 保存）を package にしない。流れは app の service に書き、部品（I/O は `packages/` か app の client、判定は domain）を呼ぶ
4. 特定の外部 API を呼ぶ client（GitHub・Google・サイトの取得など）は、2 つ以上の app が使うときだけ置き、1 つの app だけが使うなら、その app の `src/client/` に置く。DB・キャッシュ・Queue・ストレージ・分析の書き込み先のような基盤（実装を差し替えられるようにした抽象と factory）は、使う app の数に依らず `packages/` に置く

迷ったら、package の名前を技術の名前で言えるか、package の中に業務の値で分岐する `if` や計算が無いかを確かめる。

### 置き場所の決め方

server-side の app（api・cron・worker）でコードを書くときは、次の順に問う。「使う app が 1 つか」では決めない。

1. 外部サービスを呼ぶか → 呼ぶなら、その app の service（手順）・repository・client。2 つ以上の app で同じ client が要るなら `packages/{名前}`（「packages/ の決まり」の 4）
2. 業務の言葉で説明できるか（採点する・期限を決める・公開してよいかを判定する）→ できるなら `domain/core`。依存を持つもの・名前で呼べるひとまとまりの機能なら `domain/feature/{名前}`
3. どちらでもない（JWT・エラーの返し方・cursor）→ その app の `src/lib`。2 つ以上の app で要るなら `packages/{名前}`

service には「取得 → domain の関数で判定・計算 → 保存 → イベントの送出」の手順だけを書く。業務の値で分岐する `if` や計算は domain に置く。

app の間で共通の処理は、判定と計算を domain に置き、repository を呼ぶ手順は各 app の service に書く。repository の interface は app ごとに要る操作が違い、共有すると使わないメソッドが漏れるため。書き込みの順番などがずれるとデータが壊れるときも、手順は package にせず（「packages/ の決まり」の 3）、壊れないことを DB の制約・トランザクションで守る。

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
- スキーマ → `domain/api-schema/CLAUDE.md`（スキーマ命名規則）
- Terraform → `infra/terraform/CLAUDE.md`

ClickHouse などの採用理由と挙動は [`docs/tech-stack/`](docs/tech-stack/README.md)。

## Common Commands (root)

```bash
pnpm dev          # 全アプリを dev 起動
pnpm build        # 全アプリをビルド
pnpm lint         # ESLint
pnpm lint:fix     # ESLint 自動修正
pnpm test         # テスト
pnpm typecheck    # 型チェック（tsc --noEmit。web / admin は next typegen、mobile は expo customize tsconfig.json で route の型を作ってから）。vitest は型を見ないので、CI はこれを別に流す
```

各アプリ固有のコマンドは対応サブディレクトリの `CLAUDE.md` を参照。前提は Node.js `^20.19.4 || ^22.13.0 || >=24.0.0`（依存の `engines` に合わせた範囲。20 系の下限 20.19.4 は mobile の React Native 0.81 / Metro 0.83 の、22 系の下限 22.13 と 21・23 系を外すのは jsdom 29 と Vitest 4 の `engines` による。jsdom 29 は web のテストのほか、api・worker が実行時に読む `@repo/passage-extractor` も使う）/ pnpm >=9（インフラ作業時は Terraform + AWS CLI）。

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
  - どの型を `@repo/domain` に置くかは「ディレクトリ」の型の置き場所で決める。`@repo/domain` にある型を、ほかの app・package で定義し直さない
  - app・package で定義するのは、使う場面が決める形（domain の型に同じ項目があれば `Pick` で取る）、repository の interface と DI の型（`repo: { xxxRepository }` など）、API の契約（`@repo/api-schema`）。web・admin・mobile は `@repo/domain` を import できないので、この決まりの外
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

- スキーマパッケージは依存アプリより先にビルドする必要がある。スキーマ変更時は `cd domain/api-schema && pnpm build`
- **main を取り込んで package が増えた・移ったら、build・test・lint・typecheck の前に `pnpm install` する**（turbo はこれらの前に依存先を build する）。 install するまで、その package の `node_modules` が無く、ほかの package からのリンクも古い場所を指したまま（各 package の tsconfig に `outDir` を書く理由は `packages/typescript-config/README.md`）
- Terraform state は S3 + S3 ネイティブロック（`use_lockfile = true`、Terraform 1.10+）構成（bootstrap で構成済み）
