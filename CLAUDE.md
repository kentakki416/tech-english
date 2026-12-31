# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Turborepo + pnpm モノレポ。このファイルは「ディレクトリ戦略」「アーキテクチャ戦略」「コーディング規約」「補足」の 4 つの節で書く。app ごとの決まりは各 app の `CLAUDE.md` にある（「補足」の「作業時に参照するドキュメント」）。

## ディレクトリ戦略

### 設計思想

コードを **業務**・**技術**・**手順** に分け、別の場所に置く。

- **業務は `domain/` に置く。** 業務の言葉で書かれていて、かつ外部サービス（DB・Redis・S3・ClickHouse・HTTP・Queue）を呼ばないもの（型・値の集合・判定・計算）。I/O から切り離すので、どの app からも同じ判定を使え、モック無しでテストできる
- **技術は `packages/` か app に置く。** 外部サービスにつなぐ部品と、業務を知らない道具（errors など）。基盤（DB・キャッシュ・Queue など）と、関心ごとが package にまとまるもの・ほかの app でも使いうる部品は `packages/`、その app の手順にしか関わらない client と repository はその app に置く（「packages/ の決まり」の 4）。業務を混ぜないので、実装を差し替えても業務のコードは変わらない
- **手順は `apps/` に置く。** 入口（HTTP・ジョブ・定期実行・画面）と、「取得 → domain の関数で判定・計算 → 保存 → イベントの送出」の流れ

業務の判定と外部サービスの呼び出しが混ざるものは、判定を domain に、呼び出しを `packages/` か app の client に分ける。依存は `apps → packages → domain` の一方向にする（「依存の向き」）。

### ディレクトリと責務

| 場所 | 責務・置くもの |
| --- | --- |
| `apps/api` | Express.js の API サーバー（port 8080）。業務の処理の入口で、web・admin・mobile はすべてここを呼ぶ |
| `apps/web` | Next.js 16 の web アプリ（port 3000） |
| `apps/admin` | Next.js 16 の管理画面（port 3030） |
| `apps/mobile` | Expo / React Native のアプリ |
| `apps/worker` | 常駐の worker（BullMQ）。Queue に積まれた処理（行動イベントの書き込み、英文の収集〈admin の今すぐ収集〉）を行う |
| `apps/cron` | 定期実行のタスク。タスクを 1 回実行して exit する（本番は EventBridge / CronJob 等で起動） |
| `domain/core` | 業務の型・定数・判定と計算（`@repo/domain`）。依存ゼロで、ブラウザでも動くコードだけ。enum 的な値の集合はここが正本で、api-schema の `z.enum` と DB の `CHECK` はここの定数から作る |
| `domain/api-schema` | API の契約（`@repo/api-schema`） |
| `domain/feature/{名前}` | 外部サービスを呼ばない業務のコードのうち、依存（ライブラリ・Node の API）を持つもの、または名前で呼べるひとまとまりの機能（`grammar-content`：文法の教材とその検査、`starter-vocabulary`：単語帳の最初の束の教材とその検査、`passage-extractor`：英文の文書を本文候補に切り分ける）。使う app が 1 つでもここに置く |
| `packages/` | 外部サービスにつなぐもの（`db`・`redis`・`queue`・`events`・`data-warehouse`・`storage`・`otel`）と、業務に依らない道具（`logger`・`errors`・`eslint-config`・`typescript-config`）。外部サービスにつなぐものは factory で作らせ（形は「packages/ の決まり」の 6）、各 app の `src/index.ts` で 1 回作って Repository に渡す。置いてよいものは下の「packages/ の決まり」 |
| `tools/{名前}`・`scripts/` | app が実行時に読まない道具。依存を持つ package は `tools/`（最初の 1 つで `pnpm-workspace.yaml` に `tools/*` を足す）、シェルのスクリプトは `scripts/`（`scripts/README.md`） |
| `infra/terraform` | AWS のインフラ（Terraform） |

package ごとの説明は各 package の README にある。package の名前（`@repo/...`）は置き場所に依らないので、移しても import は変わらない。

### 依存の向き

- `apps → packages → domain` と `apps → domain` だけ。`packages/` は `domain/` を import してよい（`db` が `CHECK` の値を domain の定数から作る、など）
- `domain/` は `domain/` の中の package だけを import する。`domain/core` はどの package にも依存しない
- `domain/core` と `domain/api-schema` は web・mobile のバンドルに入るので、Node 専用の API を使わない
- web・admin・mobile が import してよい `@repo/*` は `@repo/api-schema` だけ
- import は lint（`packages/eslint-config` の `domain-boundary.js`・`frontend-boundary.js`）が package ごとの許可リストで止める。`package.json` の `dependencies` は lint が見ないので、レビューで確かめる

### packages/ の決まり

`packages/` は技術の部品の置き場所。用途や業務のまとまりで package を作らない。

1. 1 つの package には、1 つの技術・外部サービス、または業務に依らない道具だけを入れ、名前も技術で付ける（`db`・`redis`・`queue`・`storage`・`logger`）。用途や機能の名前（〜-extractor・collection・import）になるものは置かない。業務なら `domain/feature`、手順なら app の service に置く
2. 業務の判定・計算を書かない。外部サービスに渡す形（テーブルの定義・ジョブの payload。「型の置き場所」の外部が決める形）は置いてよいが、業務の値の集合（enum 的な定数）の正本は `@repo/domain` に置いて import する。送り元の app の名前のような、業務でない値はその package に置いてよい
3. 用途の流れ（取得 → 切り分け → 保存）を package にしない。流れは app の service に書き、部品（I/O は `packages/` か app の client、判定は domain）を呼ぶ
4. 特定の外部 API を呼ぶ client（GitHub・Google・サイトの取得など）は、ほかの app でも使いうるなら置き、その app の手順にしか関わらないなら、その app の `src/client/` に置く。今使っている app の数では決めない。DB・キャッシュ・Queue・ストレージ・分析の書き込み先のような基盤（実装を差し替えられるようにした抽象と factory）は、使う app の数に依らず `packages/` に置く
5. 今使っている app が 1 つでも、関心ごとが既存の package に入るもの（errors・logger など）と、ほかの app でも使いうるものは `packages/` に置いてよい。同じ関心ごとのコードを 1 か所にまとめ、app ごとに散らばらないようにするため（エラーを文字列にする `describeError` は、cron だけが使っていてもエラーの関心ごとなので `packages/errors` に置く）
6. 外部サービスにつなぐもの（client と、実装を差し替える前提の interface）は、factory で作らせる。理由と、例外にした理由は [`packages/README.md`](packages/README.md)
   - factory は `create<作るもの>(config: <作るもの>Config)` の名前にし、作るものの interface の型を返す
   - 実装を差し替える前提の interface（`DataWarehouse`・`Storage`・`EventTracker`・`JobQueue` など）を返す factory は、実装が 1 つでも config を `type` で分けた union にし、factory の中で実装を選ぶ。app は `type` と、その `type` に要る値だけを渡す
   - package の `src/` は `process.env` を読まない。app は `src/env.ts` で検証した値を factory に渡し、package のコマンド（db・data-warehouse の migrate、db の seed など）はコマンドの `env.ts` で検証した値を使う
   - 実装の class・関数は export しない。export するのは、factory・interface と config の型・interface が受け渡す型・その package が正本の定義（queue のジョブの定義・db のテーブル定義など）
   - 例外: otel は factory ではなく、SDK を起動・終了する関数と、起動したかを返す関数を export し、`OTEL_*` の env を直接読む。redis・db はライブラリの client をそのまま返し、config に `type` が無く、ライブラリの型（db はクエリの演算子も）を export する。logger は factory が無く、package の中で作ったもの（`logger`・`logContext`）を import して使い、env を直接読む。errors・eslint-config・typescript-config は factory が無い。package のコマンドは env を読む（値を読むのはコマンドの `env.ts` だけで、drizzle-kit・clickhouse-migrations の CLI などの子プロセスには親の env を引き継ぐ）
   - env を読まないことと実装を export しないことは、lint では止めていないので、レビューで確かめる
7. `src/` の型と定数は、次のように置く。理由は [`packages/README.md`](packages/README.md)
   - `types/` に置く型：interface と、package の外に export する型。package の中の 2 つ以上のファイルで使う型。`const/` の定数から作る型。interface の名前に `I` を付けない
   - `const/` に置く定数（値だけを持つもの。リテラル・`as const` のオブジェクトと配列）：package の外に export する定数。package の中の 2 つ以上のファイルで使う定数。enum 的な定数（取りうる値を並べ、そこから型を作るもの。型を作らない値の並び〈logger の伏せるキーの一覧など〉は含めない）
   - 上の 2 つに当たっても `types/`・`const/` に置かないもの：factory の config の型（`StorageConfig` など）は factory のファイルに、config に含める実装ごとの config（`ClickHouseConfig`）はその実装のファイルに置く。package が正本を持つ定義（queue のジョブの定義・db のテーブルの定義）は、定数・型・関数をまとめて専用のディレクトリに置く。redis・db がライブラリの client から作る型（`DrizzleClient` など）は client のファイルに置く。package の中で作るインスタンス（`logger`・`logContext` など）は、作るファイルに置く
   - どれにも当たらないもの（1 つのファイルでしか使わず、package の外に export しない型・定数）は、使うファイルに書く
   - `types/`・`const/` は 1 トピック 1 ファイルにし、ファイル名は interface かトピックの名前を kebab-case にする（`EventTracker` なら `types/event-tracker.ts`、logger の定数なら `const/logger.ts`）。`index.ts` は置かない（`domain/core` と同じ）。置くものが無い package には作らない

迷ったら、package の名前を技術の名前で言えるか、package の中に業務の値で分岐する `if` や計算が無いかを確かめる。

### 置き場所の決め方

server-side の app（api・cron・worker）でコードを書くときは、次の順に問う。「使う app が 1 つか」では決めない。

1. 外部サービスを呼ぶか → 呼ぶなら、その app の service（手順）・repository・client。ほかの app でも使いうる client は `packages/{名前}`（「packages/ の決まり」の 4）
2. 業務の言葉で説明できるか（採点する・期限を決める・公開してよいかを判定する）→ できるなら `domain/core`。依存を持つもの・名前で呼べるひとまとまりの機能なら `domain/feature/{名前}`
3. どちらでもない（JWT・エラーの返し方・cursor）→ 既存の package の関心ごと（errors・logger など）に入るものと、ほかの app でも使いうるものは `packages/{名前}`、その app の事情にしか関わらないものはその app の `src/lib`。今使っている app の数では決めない。同じ関心ごとのコードを 1 か所にまとめ、散らばらないようにするため

service には「取得 → domain の関数で判定・計算 → 保存 → イベントの送出」の手順だけを書く。業務の値で分岐する `if` や計算は domain に置く。

app の間で共通の処理は、判定と計算を domain に置き、repository を呼ぶ手順は各 app の service に書く。repository の interface は app ごとに要る操作が違い、共有すると使わないメソッドが漏れるため。書き込みの順番などがずれるとデータが壊れるときも、手順は package にせず（「packages/ の決まり」の 3）、壊れないことを DB の制約・トランザクションで守る。

### 型の置き場所

型の置き場所は、その型の形を誰が決めているか（業務・使う場面・外部）で決める。

- **業務が決める形は `domain/core` に置く。** どの app・どの操作から見ても同じ意味・同じ形のもの。業務の記録 1 件（テーブルの 1 行が表すもの）、業務で扱う物（教材・本文候補）、業務の値の集合、業務の言葉で呼ぶ状態（提出済みの挑戦）
- **使う場面が決める形は、その操作を持つ場所に置く**（app の操作なら app、package の関数の入力と結果ならその package）。1 つの操作の入力と結果、service が API・画面のために返す形（View）、クエリの結果（集計・JOIN）。API の契約そのものは `@repo/api-schema` の Zod のスキーマから作る（domain の `Date` と API の文字列のように形が違うため）。項目は `domain/core` の型から `Pick` / `Omit` で取り、足りない項目だけ `&` で足す
- **外部が決める形は、その外部につなぐ場所に置く。** DB の Row（`packages/db` と repository の実装）、外部 API のレスポンス（client）、ジョブの payload（`packages/queue`）、教材の入力ファイル。外部の仕様に合わせて書き、domain の型から `Pick` / `Omit` で作らない。列の値の集合・JSON の中身のように業務が決める部分には、domain の型・定数を使う

使う場面が決める形でも、domain の判定・計算（`rules/`）の引数と戻り値と、api-schema の `z.enum`・DB の `CHECK` に使う値の集合は `domain/core` に置く。依存の向きのため、domain と packages は app の型を import できない。

迷ったら、その型の項目が変わるきっかけを次の順に問う。① つなぐ先の都合（テーブルの列の持ち方・外部 API の仕様・ジョブの受け渡し）だけを変えたときにも変わるなら、外部が決める形 ② 画面・API・操作・クエリを変えたときにも変わるなら、使う場面が決める形 ③ 業務の決まりが変わったときだけ変わるなら、業務が決める形。型の書き方は「コーディング規約」。

## アーキテクチャ戦略

### 全体像

```mermaid
flowchart LR
    web["web（Next.js）"] -- サーバー側から --> api["api（Express）"]
    admin["admin（Next.js）"] -- サーバー側から --> api
    mobile["mobile（Expo）"] --> api
    api --> db[(PostgreSQL)]
    api --> redis[(Redis)]
    api -- ジョブを積む --> queue[["Queue（BullMQ）"]]
    queue --> worker
    worker --> db
    worker --> dwh[(ClickHouse)]
    cron --> db
    cron --> s3[(S3)]
```

### 業務の処理は api に集める

- web・admin・mobile は DB を直接触らず、必ず api を呼ぶ。業務の処理と判定を api（と domain）の 1 か所に置き、web と mobile で同じ処理を使うため
- 画面で業務の判定の結果が要るときは、api がレスポンスに入れる（`can_see_detailed_analytics: boolean` など）。画面に判定を書き写さない
- 画面と api の契約は `@repo/api-schema`。web・admin・mobile が import してよい `@repo/*` はこれだけ（「依存の向き」）

### web・admin（Next.js）からの api の呼び方

- ブラウザから api を直接呼ばない。Next.js のサーバー側から呼び、access token は cookie に置いて、Next.js のサーバーが api への `Authorization` に付ける
- 取得は Server Component。Client Component から動的に取るとき（一覧の続き・入力中の候補など、URL に出さない取得）は Route Handler
- 変更は Server Action。web では Server Action を取得に使わない（admin は、画面を開いた後の続きの読み込みにも使う。`apps/admin/CLAUDE.md`）。ファイルのアップロードや外部に公開する API は Route Handler
- Server Action と Route Handler には業務の処理を書かず、入力の検証 → api の呼び出し → revalidate / redirect だけにする（置き方は `apps/web/CLAUDE.md`・`apps/admin/CLAUDE.md`）

### mobile からの api の呼び方

- mobile は api を直接呼ぶ（`EXPO_PUBLIC_API_URL`）。`EXPO_PUBLIC_*` はバンドルに入ってアプリから読めるので、秘密の値は api の env に置き、api を通して扱う

### 重い処理・非同期の処理は worker、時刻で動く処理は cron

- リクエストの中で終わらせなくてよい処理・時間がかかる処理・失敗したらやり直したい処理は、api が Queue（`@repo/queue`。今は BullMQ）に積み、worker が処理する
  - 行動イベント：service が `EventTracker`（`@repo/events`）に渡すと Queue に積まれ、worker が ClickHouse にまとめて書く（送出を無効にした構成〈`EVENT_TRACKER_TYPE=none`〉では、どこにも送らない）。service は送出を `await` せず、送り先を知らない
  - 英文の収集（admin の今すぐ収集）：api は収集の記録を作って Queue に積み、202 を返す
- Queue は at-least-once なので、worker のジョブは同じものが何度届いても壊れない作り（冪等）にする（`apps/worker/CLAUDE.md`）
- 時刻で決まる処理と、画面を通さずに運用する人が手で起動する処理（読み上げの音声の生成など。どのタスクがいつ動くかは `apps/cron/src/task/README.md`）は cron のタスクにする。1 回実行して exit し、常駐しない

### インフラ

- AWS を Terraform（`infra/terraform`）で作る。`dev` / `prd` は VPC・ECS・RDS・ALB、`min` は固定費を抑えた本番構成（api は Lambda + API Gateway、DB・Redis は外部サービス、worker は `enable_worker` のときだけ Fargate Spot）
- api は Lambda でも動かすので、1 リクエストを Lambda のタイムアウト（29 秒。API Gateway の HTTP API の上限 30 秒より短くしている）に収め、レスポンスを返した後に処理を続けない（Lambda は返した時点で実行環境を凍結する）。長い処理は worker に回す
- 読み上げの音声は S3 + CloudFront で配信する（開発環境は api の `/media`）。bucket と配信は Terraform では作っておらず、cron・api の env で渡す。行動イベントの分析先は ClickHouse（AWS では ClickHouse Cloud）
- ECS では OTel の Collector を、アプリのタスクのサイドカーとして置く（`ecs-workload` の `otel_collector`。今はどの環境も無効）
- ClickHouse などの採用理由と挙動は [`docs/tech-stack/`](docs/tech-stack/README.md)

### 観測（OpenTelemetry）

- api・worker・cron は `@repo/otel` で OTel の SDK を起動し、トレース・warn と error のログ・メトリクスを OTLP で `OTEL_EXPORTER_OTLP_ENDPOINT` に送る。endpoint が無い環境（今の dev・prd・min）では SDK を起動しない
- 送り先（ClickStack・Datadog・New Relic など）は、アプリの外の Collector の設定で決める。アプリに持たせるのは同じホストの Collector の URL（`http://localhost:4318`）までで、送り先の URL・API キーは持たせない
- ライブラリの計装は `@repo/otel` にまとめる。使うライブラリ（DB・メッセージングなど）を足したら、計装も `@repo/otel` に足す。BullMQ のように、SDK に登録するのではなくライブラリの options で渡す計装は、そのライブラリを包む package（`@repo/queue`）で渡す
- 運用を調べるためのもの（遅い・落ちている・エラー）は OTel、業務の分析に使うもの（誰が何をしたか）は行動イベント（`@repo/events`）に記録する。OTel のデータは捨ててよいが、行動イベントは捨てない
- stdout のログは今までどおり全レベルを出す。OTLP で送るログは warn 以上だけ
- トレースを間引くのは Collector（ECS のサイドカー）で、エラーを含むトレースと遅いトレースは残す。SDK では間引かない（理由は [`packages/otel/README.md`](packages/otel/README.md#設計思想)）。件数・エラー率・レイテンシは、トレースからではなくメトリクスで見る（トレースは間引くので数がずれる）
- 採用理由と挙動は [`docs/tech-stack/opentelemetry.md`](docs/tech-stack/opentelemetry.md)

### 設定（env）

**env の検証は各 app の `src/env.ts` にインラインで定義する**（Zod スキーマ + `safeParse → process.exit(1)`）。共通の env 検証パッケージは持たず、`apps/{app}/src/env.ts` 単独で env 仕様が完結するようにする。`apps/web` / `apps/admin` は `server-only` でガードして client component からの import を防ぐ。`apps/mobile` は RN に server が無く `process.exit` も使えないため、`EXPO_PUBLIC_*` を静的に列挙して検証し、不正なら throw する（詳細は `apps/mobile/CLAUDE.md`）。

## コーディング規約

ESLint v9 flat config。**ファイル変更後は `pnpm lint:fix` を実行し、コミットの前に `coding-style` skill で lint が見ない規約（以下の決まりと、コメントの書き方）を差分に対して見直す。** ルールの実体は `packages/eslint-config/`。セミコロン / クォート / インデント / import 順 / 命名（case）/ クラスメンバーの修飾子と `_` プレフィックス / `@repo/db`（Drizzle）と `@repo/*` の import 境界は**すべて lint が強制する**ので、ここには列挙しない。

### 命名

- **関数名は動詞から始める**。boolean を返す判定関数は `is` / `should` / `can` / `has` で始める
  - 例外: 複数条件をまとめて検証するものは `check` / `verify` / `validate` 可（`checkOrderPreconditions`）
  - 例外: 処理を実行して成否を返すものは動作の動詞のまま（`tryRefresh`）
  - 例外: router・middleware のように、作るもの・役割の種類を名前で表すものは名詞のまま（`passageRouter`・`authMiddleware`）
  - 抽象的すぎる名前を避ける（`parseAmount` ✗ → `convertCommaAmountToNumber` ✓）

### 並び順

- **オブジェクトのキーはアルファベット順**（2 個以上）。`id` は先頭、`createdAt` / `updatedAt` / `deletedAt` は末尾
- **バレルエクスポート（index.ts）はファイル名順**
- **React JSX props**: callbacks last, shorthand first, reserved first

### 型

- **server-side の app（api・cron・worker）と package で業務の概念を受け渡す型（関数の引数・戻り値、repository の入出力）は、`@repo/domain` の型から `Pick` / `Omit` で作る**（`apps/api/src/repository/reminder-setting-repository.ts`）。domain に無い項目だけを `&` で足し、項目を手で書き写さない。書き写すと、domain の型を直したときに写した側だけ古いまま残るため。外部が決める形（DB の Row・外部 API のレスポンス・ジョブの payload）は除く（「型の置き場所」）
  - どの型を `@repo/domain` に置くかは「ディレクトリ戦略」の「型の置き場所」で決める。`@repo/domain` にある型を、ほかの app・package で定義し直さない
  - app・package で定義するのは、使う場面が決める形（domain の型に同じ項目があれば `Pick` で取る）、外部が決める形、repository の interface と DI の型（`repo: { xxxRepository }` など）、API の契約（`@repo/api-schema`）。web・admin・mobile は `@repo/domain` を import できないので、この決まりの外

### 関数

- **Function style**: api / cron / worker は `const` + アロー関数、web / admin / mobile のコンポーネントは `function`
- **関数と class の constructor の引数は、3 つまでを目安にし、多くても 5 つまでにする**。4〜5 つになってもよいが、5 つを超えるときは、関係する引数を 1 つのオブジェクトにまとめて減らす
- **repository を受け取る関数と class の constructor（api・cron・worker の service・controller など）は、repository（とトランザクションを張る `TransactionRunner`）は 1 つでも `repo: { xxxRepository }` に、それ以外の依存（client・`EventTracker` など）は `deps: { … }` にまとめて受け取る**。repository や依存が増えても、引数の形を変えずに済むため。`repo`・`deps` の中の項目は引数の数に数えないので、依存が多いことを理由に class や関数を分けない
- **関数と constructor には、呼ぶ先が使う値だけを渡す**。受け取った `repo`・`deps` を丸ごと別の関数に渡さず、呼ぶ先の引数の型にある項目だけを取り出して渡す（`issueTokens(user.id, { refreshTokenRepository: repo.refreshTokenRepository }, { tokenGenerators: deps.tokenGenerators })`）。`repo`・`deps` の型にも、その関数と渡す先が使う項目だけを書く。TypeScript は、変数で渡したオブジェクトに引数の型に無い項目があってもエラーにしないので、型チェックでは気づけないため。渡す変数と呼ぶ先の引数の型の項目が同じなら、丸ごと渡してよい

### モジュール

- **web / admin で server 側の処理（API 呼び出し・env 参照）を書くモジュールは先頭に `import "server-only"` を置く**。client component から import されたらビルドが落ちるようにするため（lint では検出できない）
- **テストのためだけに export する関数・定数は、ファイル末尾の `export const forTesting = { ... }` にまとめる**。個別に `export` しない。テスト側は `const { xxx } = forTesting` で取り出す
  - `forTesting` を持つファイルを `index.ts` で `export *` しない（名前を列挙して re-export する）。`export *` だと公開 API に漏れ、同じ index で 2 つ以上あると TS2308 で衝突する
  - テスト以外から `forTesting` を使うと lint エラーになる（`packages/eslint-config/test-only-exports.js`）

### lint の設定を触るときの注意

- `eslint-config-next` / `eslint-config-expo` を使う app では `@typescript-eslint` を再定義しない（"Cannot redefine plugin"）
- `commonRules` を spread する config には `plugins: { ...commonPlugins }` も並べる（rules で参照した namespace の plugin を、そのファイルに当たるどの config も登録していないと、ESLint はそのファイルを lint するときに `could not find plugin` で止まる）
- import 境界の lint が防げるのは直接 import だけで、`interface` の戻り値経由の型伝播は防げない（`packages/eslint-config/README.md`）

## 補足

### コマンド（ルート）

```bash
pnpm dev          # 全アプリを dev 起動
pnpm build        # 全アプリをビルド
pnpm lint         # ESLint
pnpm lint:fix     # ESLint 自動修正
pnpm test         # テスト
pnpm typecheck    # 型チェック（tsc --noEmit。web / admin は next typegen、mobile は expo customize tsconfig.json で route の型を作ってから）。vitest は型を見ないので、CI はこれを別に流す
```

各アプリ固有のコマンドは対応サブディレクトリの `CLAUDE.md` を参照。前提は Node.js `^22.15.0 || >=24.0.0`（依存の `engines` に合わせた範囲。下限 22.15 は OpenTelemetry の SDK の、23 系を外すのは jsdom 29 と Vitest 4 の `engines` による。jsdom 29 は web のテストのほか、api・worker が実行時に読む `@repo/passage-extractor` も使う）/ pnpm >=9（インフラ作業時は Terraform + AWS CLI）。

### 作業時に参照するドキュメント

各ディレクトリでの作業時は **対応する `CLAUDE.md` を参照してください**:

- API → `apps/api/CLAUDE.md`（レイヤードアーキテクチャ / Result型 / テスト戦略 / dotenvx / Admin方針 / DI assembly）
- API の一覧 → `apps/api/src/controller/README.md`（メソッド・パス・認証・何をする API か）
- Web → `apps/web/CLAUDE.md`
- Admin → `apps/admin/CLAUDE.md`
- Mobile → `apps/mobile/CLAUDE.md`
- Cron → `apps/cron/CLAUDE.md`（task / repository 構造 / env 検証 / runTask と終了コード / Docker / 本番起動想定）
- cron のタスクの一覧 → `apps/cron/src/task/README.md`（起動の名前・何をするか・いつ実行されるか）
- Worker → `apps/worker/CLAUDE.md`（Queue 抽象 / BullMQ → 他実装への切り替え方 / 新 Queue の追加手順 / 冪等性）
- スキーマ → `domain/api-schema/CLAUDE.md`（スキーマ命名規則）
- DB → `packages/db/CLAUDE.md`（コマンド / テーブルを変える手順）
- Terraform → `infra/terraform/CLAUDE.md`

### ドキュメントの書き方

- 仕様書・設計書は **main には置かず、`kentakki416` ブランチの `docs/kentakki416/tasks/{feature}/` にだけ置く**（main に merge しないブランチ。読むときは `git fetch origin kentakki416` してから `git show origin/kentakki416:docs/kentakki416/tasks/...`）。**コードのコメントや main のドキュメントから、設計書へのリンク・パスと、設計書の名前・節名での参照（「〜 README「〜」」など）を書かない**（設計書が変わったときに更新漏れが起きるため。辿り方はルートの `README.md` に 1 か所だけ書いてある）。**実装前に必ず `design-feature` skill で作成する**（構成・テンプレート・step の書き方は同 skill が持つ）。デザインモックは `design-mock` skill
- ドキュメントは日本語で書く
- **ディレクトリの `README.md` には、そのディレクトリが何か・設計思想（なぜその形にしたか、採らなかった案）・使い方・ディレクトリの分け方だけを書く。** 実装の細部・具体的なファイルのパス・タスクやエンドポイントの一覧は書かない（関係の無い PR で README の差分が増え、更新漏れで古くなるため）。それらはコードの説明コメントか、そのコードの近くに書く
- **例外として、API の一覧（`apps/api/src/controller/README.md`）と cron のタスクの一覧（`apps/cron/src/task/README.md`）は、一覧として保守する。** コードを読まずに、どの API・タスクがあり、いつ動くかを分かるようにするため。API を足す・パスや認証や役割を変える・消すときは API の一覧を、cron のタスクを足す・スケジュール（`infra/terraform` の EventBridge Scheduler）を変える・消すときはタスクの一覧を、同じ PR で直す。一覧はこの 2 か所にだけ置き、ほかの md からはここを指す
- **`CLAUDE.md` には、そのディレクトリで作業するときの決まり（コマンド・規約・手順）を書く。** ルートの `README.md` はプロジェクト全体の案内・オンボーディング・環境構築の手順で、役割が違う
- **図は Mermaid で書く**（フロー図 / シーケンス図 / ER 図 / 状態遷移図）。ASCII アートは使わない

### PR

- **マージの前に、CodeRabbit の未解決のスレッドを確かめる。** 直したものは resolve し、直さないものは PR 本文に理由を書いてから resolve する。未解決のまま残すと、直さないと決めたのか見落としたのかが後から分からない

### 注意

- スキーマパッケージは依存アプリより先にビルドする必要がある。スキーマ変更時は `cd domain/api-schema && pnpm build`
- **main を取り込んで package が増えた・移ったら、build・test・lint・typecheck の前に `pnpm install` する**（turbo はこれらの前に依存先を build する）。 install するまで、その package の `node_modules` が無く、ほかの package からのリンクも古い場所を指したまま（各 package の tsconfig に `outDir` を書く理由は `packages/typescript-config/README.md`）
- Terraform state は S3 + S3 ネイティブロック（`use_lockfile = true`、Terraform 1.10+）構成（bootstrap で構成済み）
