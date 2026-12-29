# @repo/otel

OpenTelemetry（OTel）の Node の SDK を起動・終了する package。api・worker・cron は、本体より先にこの package で SDK を起動し、トレース・warn と error のログ・メトリクスを OTLP で送る。HTTP・Express・Postgres・Redis・pino・winston などの記録（計装）は、この package が SDK に組み込む。アプリのコードは計装のことを知らない。

OTel を採用した理由、行動イベント（`@repo/events`）との違い、Collector で間引く・伏せるときの細かい挙動は [`docs/tech-stack/opentelemetry.md`](../../docs/tech-stack/opentelemetry.md)。

## 目次

- [設計思想](#設計思想)
- [使い方](#使い方)
- [設定（env）](#設定env)
- [Node の app を足すとき](#node-の-app-を足すとき)

## 設計思想

- **送り先はアプリの外で決める。** アプリは OTLP（http/protobuf）で `OTEL_EXPORTER_OTLP_ENDPOINT` に送るだけ。ClickStack・Datadog・New Relic などのどれに送るかは、その先の Collector（ローカルは ClickStack の中の Collector）の設定で決める。送り先を替えても、アプリのコードと依存は変わらない
- **トレースは SDK で間引かない。** 間引くのはアプリの外の Collector で、トレースが終わってから、エラーを含むものと 1 秒を超えたものを残し、ほかを割合で残す。SDK はリクエストの始まりで決めるので、後でエラーになる・遅くなるトレースも同じ割合で捨ててしまうため。件数・エラー率・レイテンシは、間引く前の全件から SDK が作るメトリクスで見る
- **値を伏せるのはロガーと Collector の 2 か所。** ロガー（`@repo/logger`）が伏せたログを、Collector が送り先に出す前にもう一度伏せる。span とメトリクスはロガーを通らないので、Collector でしか伏せられない
- **span にはエラーの文と URL のクエリ文字列を残さない。** Collector で、status の message・例外の message とスタック・クエリ文字列を消す（例外の型は残す）。ユーザーの入力がそのまま入りえて、形では伏せきれないため。エラーの理由とスタックは、同じ trace_id の warn・error のログで見る。エラーを受け流すところでは warn のログを書く（書かないと、理由がどこにも残らない）
- **起動するかは env で決める。** `OTEL_EXPORTER_OTLP_ENDPOINT` があり、`OTEL_SDK_DISABLED` が `true` でないときだけ起動する。起動しないときは、SDK・exporter・計装のモジュールを読み込まない。min の Lambda のコールドスタートを延ばさないため。起動していなくても、`@opentelemetry/api` の呼び出しは何もしないだけで落ちない
- **起動の条件と SDK の組み立ては、この package の 1 か所に置く。** 3 つの app に書き写すと、計装を足すときに直し漏れるため
- **OTLP で送るログは warn 以上に絞る。stdout には今までどおり全部出す。** ログの全量を送ると、ログの量に比例して送り先の費用がかかるため。送る前に SDK の中で捨てるので、Collector の設定に依らない
- **計装は、使っているライブラリの分だけ個別に入れる。** `@opentelemetry/auto-instrumentations-node` は使わない。`fs`・`dns`・`net` などの使わない計装まで入り、イメージと起動時間が増えるため
- **観測のためにアプリを止めない。** 送り先が落ちていても、送れなかった分を捨てるだけで、リクエスト・ジョブは止まらない。終わるときに送り切るのを待つのは 5 秒まで

## 使い方

各 app の `src/instrumentation.ts` で `startTelemetry` を呼び、このファイルを本体より先に読み込む。計装は、対象のライブラリ（`express`・`pg` など）が読み込まれる前に SDK を起動しないと効かないため。

```ts
import { startTelemetry } from "@repo/otel"

import { env } from "./env"

startTelemetry({
  endpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
  exportLogLevel: env.TELEMETRY_LOG_LEVEL,
  sdkDisabled: env.OTEL_SDK_DISABLED,
  serviceName: "api",
  serviceVersion: env.SERVICE_VERSION,
})
```

| 場面 | 読み込み方 |
|---|---|
| ローカル（`pnpm dev`・cron の task のスクリプト） | `tsx watch --import ./src/instrumentation.ts src/index.ts` |
| コンテナ（Dockerfile の runner） | `ENV NODE_OPTIONS="--require /app/dist/instrumentation.js"`。ECS の `command` で CMD を差し替えて別の task を動かしても効くように、CMD ではなく `NODE_OPTIONS` に置く |

プロセスを終える前（`process.exit` の直前）に `await shutdownTelemetry()` を呼ぶ。溜めたトレース・ログ・メトリクスを送り切ってから SDK を止める。待つのは 5 秒までで、過ぎたら送り切れていなくても返り、reject しない。何度呼んでも SDK を止めるのは 1 回だけ。送っている途中の要求は止めないので、そのままではその要求が終わるまでプロセスが残る。`process.exit` を呼ばずに終わる処理でも、呼んだ後に `process.exit` で終える（送り切れなかった分は失われる）。

## 設定（env）

各 app の `env.ts` で検証するもの:

| 変数 | 既定 | 中身 |
|---|---|---|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | なし（SDK を起動しない） | 送り先。SDK が signal ごとに `/v1/traces`・`/v1/metrics`・`/v1/logs` を足す |
| `OTEL_SDK_DISABLED` | `false` | `true` なら、endpoint があっても起動しない |
| `TELEMETRY_LOG_LEVEL` | `warn` | OTLP で送るログの最低のレベル（`debug`・`info`・`warn`・`error`）。stdout に出すログには効かない |
| `SERVICE_VERSION` | なし（`service.version` を付けない） | すべての signal の `service.version` に入れる値。デプロイしたイメージには、deploy の workflow がイメージのタグを build arg で入れる。空文字は未設定と同じ |

SDK が `process.env` から直接読むもの（OTel の標準の変数なので `env.ts` には書かない）のうち、変えることがありそうなもの:

| 変数 | 既定 | 中身 |
|---|---|---|
| `OTEL_RESOURCE_ATTRIBUTES` | なし | すべての signal に付ける属性。環境の名前を `deployment.environment.name=local` のように渡す。`service.version` を書くと、`SERVICE_VERSION` より優先する |
| `OTEL_LOG_LEVEL` | なし（SDK の warn・error をどこにも出さない） | SDK 自身のログのレベル。`warn` にすると、送るのに失敗したことが stdout・stderr に出る |
| `OTEL_TRACES_SAMPLER`・`OTEL_TRACES_SAMPLER_ARG` | `parentbased_always_on` | トレースのサンプリング。10% にするなら `parentbased_traceidratio` と `0.1`。ECS では渡さず、全件を Collector に送って Collector で間引く（[理由](../../docs/tech-stack/opentelemetry.md#トレースは-collector-で間引く)） |
| `OTEL_BSP_SCHEDULE_DELAY`・`OTEL_BSP_MAX_EXPORT_BATCH_SIZE`・`OTEL_BSP_MAX_QUEUE_SIZE`・`OTEL_BSP_EXPORT_TIMEOUT` | 5000 ms・512 件・2048 件・30000 ms | トレースをまとめて送る間隔・1 回で送る件数・溜めておける件数（超えた分は捨てる）・1 回の送信を待つ時間 |
| `OTEL_BLRP_SCHEDULE_DELAY`・`OTEL_BLRP_MAX_EXPORT_BATCH_SIZE`・`OTEL_BLRP_MAX_QUEUE_SIZE`・`OTEL_BLRP_EXPORT_TIMEOUT` | 1000 ms・512 件・2048 件・30000 ms | ログの同じ設定 |
| `OTEL_METRIC_EXPORT_INTERVAL`・`OTEL_METRIC_EXPORT_TIMEOUT` | 60000 ms・30000 ms | メトリクスを送る間隔と、1 回の送信を待つ時間 |
| `OTEL_TRACES_EXPORTER`・`OTEL_METRICS_EXPORTER` | `otlp` | `none` にすると、その signal だけ送らない |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/protobuf` | トレース・メトリクスの送り方 |

ログだけは、SDK の既定ではなくこの package が送り方を組み立てる（warn より下を捨てる処理を挟むため）。そのため、ログの送り方は `http/protobuf` に固定で、`OTEL_LOGS_EXPORTER`・`OTEL_EXPORTER_OTLP_LOGS_PROTOCOL` は効かない。`OTEL_BLRP_*` は効く。

## Node の app を足すとき

1. `package.json` の `dependencies` に `@repo/otel` を足す
2. `src/env.ts` に、上の 4 つの変数を足す（api・worker・cron と同じ書き方）
3. `src/instrumentation.ts` を足し、`serviceName` にその app の名前を、`serviceVersion` に `SERVICE_VERSION` を渡す
4. `dev` などのスクリプトに `--import ./src/instrumentation.ts`、Dockerfile の runner に `NODE_OPTIONS` を足す（[使い方](#使い方)の表）。Dockerfile の runner の最後（`CMD` の直前）に `ARG SERVICE_VERSION` と `ENV SERVICE_VERSION=${SERVICE_VERSION}` を置き、deploy の workflow のイメージのビルドで、ECR に push するタグと同じ値を `--build-arg SERVICE_VERSION=<タグ>` で渡す（値を書かないと docker はシェルの env から取り、無ければ空文字になって `service.version` が付かない）
5. プロセスを終えるところで `await shutdownTelemetry()` を呼び、その後に `process.exit` で終える（`process.exit` を呼ばずに終わっていた処理も）
6. ECS で動かすなら、Terraform の `ecs-workload` に `otel_collector` を渡す（api・worker・cron と同じ書き方）
