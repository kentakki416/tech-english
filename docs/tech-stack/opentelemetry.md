# OpenTelemetry

運用の観測のためのデータ（トレース・ログ・メトリクス）を、送り先に依らない形で記録する仕組み。
api・worker・cron は [`@repo/otel`](../../packages/otel/README.md) で SDK を起動し、OTLP（OTel の送信の形式）で送る。

## 目次

- [何に使っているか](#何に使っているか)
- [採用した理由](#採用した理由)
- [行動イベントとの違い](#行動イベントとの違い)
- [挙動と注意点](#挙動と注意点)
  - [2 段で送る](#2-段で送る)
  - [送れなくてもアプリは止まらない](#送れなくてもアプリは止まらない)
  - [終わるときは送り切ってから exit する](#終わるときは送り切ってから-exit-する)
  - [stdout のログに trace_id が付く](#stdout-のログに-trace_id-が付く)
  - [BullMQ のジョブは積んだリクエストと同じトレースになる](#bullmq-のジョブは積んだリクエストと同じトレースになる)
  - [記録する分だけ CPU とメモリを使う](#記録する分だけ-cpu-とメモリを使う)
  - [ローカルで worker thread を足すとき](#ローカルで-worker-thread-を足すとき)
- [関連ドキュメント](#関連ドキュメント)

## 何に使っているか

| signal | 何を |
|---|---|
| トレース | HTTP の受け・送り、Express のルート、Postgres・Redis の呼び出し（SQL のバインド値と Redis のコマンドの引数は残さない）、BullMQ のジョブを積む・処理する（積んだリクエストと同じトレースにつなぐ） |
| ログ | pino・winston のログのうち warn・error だけ。stdout には今までどおり全レベルを出す |
| メトリクス | HTTP のリクエスト数と所要時間（ルートごと）、Postgres の接続とクエリの所要時間、Node のランタイム（イベントループの遅れ・ヒープ・GC）、BullMQ のジョブの数・処理時間（[下](#bullmq-のジョブは積んだリクエストと同じトレースになる)） |

```mermaid
flowchart LR
    app["api・worker・cron<br/>（OTel の SDK）"] -- "OTLP（HTTP）" --> col["Collector<br/>（ローカルは ClickStack の中）"]
    col -- "送り先ごとの形式" --> dst["送り先<br/>（ClickStack・Datadog・New Relic など）"]
    app -- "全レベルのログ" --> out[("stdout<br/>（AWS では CloudWatch Logs）")]
```

ローカルは docker compose の ClickStack が受け取り、UI（`http://localhost:8090`）で見る。
AWS では今は送り先を設定しておらず（`OTEL_EXPORTER_OTLP_ENDPOINT` が無い）、SDK を起動しない。

## 採用した理由

- **送り先を後から決められる。** ベンダーの SDK（dd-trace・newrelic など）で計装すると、送り先を替えるときに計装も書き直すことになる。OTel で計装すれば、送り先を替えるのは Collector の設定だけで済み、アプリは変わらない
- **主な送り先に送れる。** ClickStack・New Relic は OTLP をそのまま受け取り、Datadog には Collector の exporter か Datadog の Agent から送れる
- **使っているライブラリの計装が揃っている。** HTTP・Express・pg・ioredis・pino・winston の計装を OTel のプロジェクトが持っていて、アプリのコードを変えずに記録できる

## 行動イベントとの違い

行動イベント（[`@repo/events`](../../packages/events/README.md)）も「何が起きたか」を記録するが、目的と落としてよいかが違うので、仕組みを分けている。

| | OpenTelemetry | 行動イベント |
|---|---|---|
| 何のため | 運用（遅い・落ちている・エラーが出ている）を調べる | 業務の分析（誰が何をしたか） |
| 落としてよいか | よい。送れなかった分と、サンプリングで記録しなかった分は捨てる | よくない。Queue に積み、worker が ClickHouse に書く（at-least-once） |
| 置き場所 | 送り先（ClickStack など） | 行動イベントの ClickHouse（[`clickhouse/`](./clickhouse/README.md)） |

運用のデータは、行動イベントの ClickHouse に入れない。ローカルでも、ClickStack は行動イベントの ClickHouse とは別のコンテナにしている。

## 挙動と注意点

### 2 段で送る

アプリ → Collector と、Collector → 送り先の 2 段で、段ごとに別々に束ねる。

| 段 | 束ね方 | 決めるところ |
|---|---|---|
| アプリ → Collector | トレースは 5 秒ごと、ログは 1 秒ごと（どちらも 512 件たまったらすぐ）、メトリクスはアプリのメモリで集計して 60 秒ごとに送る | SDK の既定。変えるときは `OTEL_*` の env（[`packages/otel/README.md`](../../packages/otel/README.md#設定env)） |
| Collector → 送り先 | 送り先の受け取りの上限と課金に合わせて束ね、失敗したら再送する | Collector の設定 |

アプリから見た送り先は、いつも同じホストの Collector（`http://localhost:4318`）なので、送り先を替えてもアプリの側の設定は変えない。

### 送れなくてもアプリは止まらない

Collector が落ちている・受け取りを断るときは、SDK が数回再送し、それでも送れなければその分を捨てる。送信はリクエスト・ジョブの処理とは別に動くので、アプリは止まらず遅れもしない。
送り待ちを溜めておけるのは、トレース・ログとも 2048 件まで。超えた分は捨て、観測のためにアプリのメモリを使い切らないようにしている。

送れなかったことは、`OTEL_LOG_LEVEL=warn` を渡すと SDK が stdout・stderr に出す。

### 終わるときは送り切ってから exit する

SIGTERM などで終わるときは、`process.exit` の前に `shutdownTelemetry()` で溜めた分を送り切る。待つのは 5 秒までで、過ぎたら残りを捨てて exit する。
exit の直前に出した warn・error のログ（cron の失敗など）も、このときに送られる。

### stdout のログに trace_id が付く

SDK を起動しているときは、pino・winston が stdout に出すログに `trace_id`・`span_id` が付く。送り先のトレースから、同じリクエストのログを引ける。
SDK を起動しない環境では付かないので、ログをリクエストごとにまとめるには、今までどおり `requestId` を使う。

### BullMQ のジョブは積んだリクエストと同じトレースになる

BullMQ の計装は SDK に登録するものではなく、Queue・Worker を作るときに渡すものなので、[`@repo/queue`](../../packages/queue/README.md) が bullmq-otel を渡している。SDK を起動していない環境では何も記録しない。

```mermaid
sequenceDiagram
    participant A as api
    participant R as Redis
    participant W as worker
    A->>A: HTTP のリクエストの span
    A->>R: ジョブを積む（span「add」。トレースの文脈をジョブに入れる）
    R->>W: ジョブを取り出す
    W->>W: ジョブに入った文脈を親にして、処理の span「process」を作る
    W->>W: 処理の中の DB・ClickHouse・GitHub の呼び出しは「process」の子になる
```

- **api のリクエストから worker の処理までが 1 本のトレースになる。** 積むときにトレースの文脈をジョブに入れ、worker はそれを親にして処理の span を作る。api が積む行動イベント（`track-event`）と admin の今すぐ収集（`collect-source`）のどちらもつながる
- **失敗したジョブの処理の span は、状態を ERROR にしている。** BullMQ は span に例外を記録するだけで状態を変えないので、`@repo/queue` が ERROR にする。リトライされる失敗も ERROR になる
- **deploy の入れ替わりの間も壊れない。** 計装の無い古い api が積んだジョブも、計装の無い古い worker が計装つきのジョブを処理するのも、そのまま動く。その間のトレースがつながらないだけ
- worker は止まったジョブ（stalled）を探すたびに、queue ごとに 1 本のトレース（`moveStalledJobsToWait`）を作る。間隔は BullMQ の既定の 30 秒

| メトリクス | 何を | 記録する側 |
| --- | --- | --- |
| `bullmq.jobs.added` | 積んだジョブの数 | 積む側（api） |
| `bullmq.jobs.completed` | 完了したジョブの数 | worker |
| `bullmq.jobs.failed` | 最終的に失敗したジョブの数。リトライに回る失敗は数えない | worker |
| `bullmq.jobs.delayed`・`bullmq.jobs.retried` | リトライに回ったジョブの数。間隔を空けるリトライ（`@repo/queue` の既定はこちら）は `delayed`、すぐやり直すリトライは `retried` に数える | worker |
| `bullmq.job.duration` | 1 回の処理にかかった時間（ms） | worker |
| `bullmq.queue.jobs` | queue の状態（waiting・active・delayed・failed など）ごとのジョブの数。滞留に気付くため | worker（SDK を起動しているときだけ、worker が処理するすべての queue について 30 秒ごとに Redis に問い合わせる） |

どのメトリクスにも、queue の名前（`bullmq.queue.name`）が付く。worker のタスクが複数あると、`bullmq.queue.jobs` は同じ queue の同じ値を台数分記録するので、送り先では max か最後の値を見る。

### 記録する分だけ CPU とメモリを使う

負荷のほとんどは、送ることではなく、リクエストごとに span を作って記録すること。
ローカルで、DB と Redis に 1 回ずつ触るだけの軽い API に負荷を掛けて比べると、SDK を起動したときに処理できたリクエストの数は、全件をトレースすると約半分、10% にサンプリングすると約 3 分の 2 だった（1 リクエストあたり数十 µs の CPU が増え、メモリは 120 MB ほど増えた）。
ms 単位の処理（DB のクエリなど）をするリクエストでは、増える割合は小さくなる。

### ローカルで worker thread を足すとき

ローカルでは `tsx --import ./src/instrumentation.ts` で計装を先に読み込む。Node は、このような起動のフラグを worker thread にも引き継ぐ。
一方、tsx は worker thread では TypeScript を読めるようにしないので、引き継いだ worker thread は起動時に `ERR_MODULE_NOT_FOUND` で落ちる。
worker thread を作るときは、`new Worker(file, { execArgv: [] })` のように、フラグを引き継がないようにする（`@repo/logger` の pino-pretty の transport も、そうしている）。

## 関連ドキュメント

- [`packages/otel/README.md`](../../packages/otel/README.md) — SDK の起動と終了、`OTEL_*` の env の一覧、app を足すときに要るもの
- [`clickhouse/`](./clickhouse/README.md) — 行動イベントの分析先
