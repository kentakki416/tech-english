# OpenTelemetry

運用の観測のためのデータ（トレース・ログ・メトリクス）を、送り先に依らない形で記録する仕組み。
api・worker・cron は [`@repo/otel`](../../packages/otel/README.md) で SDK を起動し、OTLP（OTel の送信の形式）で送る。

## 目次

- [何に使っているか](#何に使っているか)
- [採用した理由](#採用した理由)
- [行動イベントとの違い](#行動イベントとの違い)
- [挙動と注意点](#挙動と注意点)
  - [2 段で送る](#2-段で送る)
  - [AWS では Collector をサイドカーに置く](#aws-では-collector-をサイドカーに置く)
  - [トレースは Collector で間引く](#トレースは-collector-で間引く)
  - [送り先に出す前に Collector でも値を伏せる](#送り先に出す前に-collector-でも値を伏せる)
  - [送れなくてもアプリは止まらない](#送れなくてもアプリは止まらない)
  - [終わるときは送り切ってから exit する](#終わるときは送り切ってから-exit-する)
  - [stdout のログに trace_id が付く](#stdout-のログに-trace_id-が付く)
  - [BullMQ のジョブは積んだリクエストと同じトレースになる](#bullmq-のジョブは積んだリクエストと同じトレースになる)
  - [どの app のどのデプロイのデータかを resource で見分ける](#どの-app-のどのデプロイのデータかを-resource-で見分ける)
  - [記録する分だけ CPU とメモリを使う](#記録する分だけ-cpu-とメモリを使う)
  - [ローカルで worker thread を足すとき](#ローカルで-worker-thread-を足すとき)
- [関連ドキュメント](#関連ドキュメント)

## 何に使っているか

| signal | 何を |
|---|---|
| トレース | HTTP の受け・送り、Express のルート、Postgres・Redis の呼び出し（SQL のバインド値と Redis のコマンドの引数は残さない）、BullMQ のジョブを積む・処理する（積んだリクエストと同じトレースにつなぐ） |
| ログ | pino・winston のログのうち warn・error だけ。stdout には今までどおり全レベルを出す |
| メトリクス | HTTP の受け・送りの数と所要時間（受けはルートごと。SDK が Collector に送る通信は、送りに数えない）、Postgres の接続とクエリの所要時間、Node のランタイム（イベントループの遅れ・ヒープ・GC）、BullMQ のジョブの数・処理時間（[下](#bullmq-のジョブは積んだリクエストと同じトレースになる)） |

```mermaid
flowchart LR
    app["api・worker・cron<br/>（OTel の SDK）"] -- "OTLP（HTTP）" --> col["Collector<br/>（ローカルは ClickStack の中、ECS はサイドカー）"]
    col -- "送り先ごとの形式" --> dst["送り先<br/>（ClickStack・Datadog・New Relic など）"]
    app -- "全レベルのログ" --> out[("stdout<br/>（AWS では CloudWatch Logs）")]
```

ローカルは docker compose の ClickStack が受け取り、UI（`http://localhost:8090`）で見る。
AWS（ECS）では Collector をアプリのタスクのサイドカーとして置けるが、送り先が決まるまでどの環境でも無効にしている。そのため `OTEL_EXPORTER_OTLP_ENDPOINT` が無く、SDK を起動しない。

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

### AWS では Collector をサイドカーに置く

ECS では、Collector をアプリと同じタスクのコンテナ（サイドカー）として置く。

- アプリは同じタスクの `localhost:4318` に送るだけで済み、ローカルと同じ設定になる。Collector は `localhost` だけで待つので、タスクの外からは届かない
- 送り先の URL・API キーは Collector のコンテナにだけ渡し、アプリには渡さない。送り先を替えるときは Collector の設定だけを変える
- `localhost` への送信はすぐ終わるので、終わるときの送り切り（5 秒まで）に収まる。送り先への再送は Collector が受け持つ
- タスクと一緒に増え、一緒に止まるので、常に動かすサービスが増えない。Collector を 1 つのサービスとして立てる形は、固定費とアプリからの経路が増えるので採らなかった

代償は、タスクごとに Collector のメモリ（既定で約 150 MiB。memory_limiter の上限の 100 MiB に、その外でプロセスが使う約 50 MiB を足したもの）を使うこと。Collector が止まっても、アプリは送るのに失敗するだけで動き続け、ECS が Collector のコンテナだけを起こし直す。
有効にする手順は [`ecs-workload` の `otel_collector`](../../infra/terraform/aws/modules/ecs-workload/variables.tf) にある。

### トレースは Collector で間引く

Collector は、エラー（`ERROR` の span）を 1 つでも含むトレースと、1 秒を超えたトレースを残し、ほかのトレースを環境ごとに決めた割合だけ残す。ヘルスチェック（`/api/health`・`/api/health/ready`）のトレースは捨てる。
ローカルの ClickStack では間引かない。

SDK では間引かない。SDK はリクエストの始まりで残すかを決めるので、後でエラーになったトレースや遅かったトレースも同じ割合で捨ててしまうため。
送り先の仕組み（Datadog Connector で間引く前の全件から APM のメトリクスを作る、送り先が管理する tail sampling など）も、アプリから全件が届くことを前提にしている。
そのぶん、アプリはすべてのリクエストのトレースを記録して送る（負荷は「[記録する分だけ CPU とメモリを使う](#記録する分だけ-cpu-とメモリを使う)」の、全件をトレースした場合になる）。

トレースは間引くので、件数・エラー率・レイテンシは、トレースから数えずに、SDK が全件から作る HTTP とジョブのメトリクスで見る（ダッシュボードとアラートもメトリクスで作る）。
トレースから数えると、残した割合と、エラー・遅いトレースを割合によらず残すことの両方で、数がずれる。

Collector は、トレースの span がそろうのを最大 30 秒待ってから決める（root の span が届いたトレースは 1〜2 秒で決める）。
サイドカーは自分のタスクの span しか見ないので、api → worker のトレースで worker 側だけがエラーになるか 1 秒を超えると、worker の span は残るが、api の span は割合でしか残らない。
エラーでも遅くもないトレースは、すべてのサービスの Collector が同じ値で trace ID をハッシュして決めるので、api と worker でそろって残るか、そろって捨てられる。

持てるトレースの数は、memory_limiter の上限 1 MiB あたり 10（既定の 100 MiB で 1000）。
決めたトレースも新しいトレースに押し出されるまでこの数に入るので、決めるまでの間に届く数がこれを超えると、決める前に古いトレースから捨てる（エラーのトレースも捨てる）。
既定の値で捨て始めるのは、1 つの Collector に届くトレースが次の数を超えたとき。

- api：root の span が届くので、1〜2 秒で決める。毎秒約 500 件
- worker：root の span（api の HTTP の受け）が届かないので、ジョブのトレースは毎回 30 秒持ってから決める。毎秒約 33 件

超えたら、溢れたサービスの `otel_collector` の `memory_limit_mib` だけを上げ、そのタスクのメモリも上げる（持てるトレースの数も同じ比で増える）。
決める前に捨てたことはログに出ず、Collector 自身のメトリクスでだけ数えるので、送り先を決めるときに Collector 自身のメトリクスも送る。memory_limiter が受け取りを断ったときは、Collector のログに WARN が出る。

サービスをまたぐエラーのトレースを欠けずに残したくなったら、サイドカーから trace ID で振り分ける gateway の Collector を立ててそこで間引くか、送り先が管理する tail sampling に替える。
タスクのメモリを上げきれないほどトレースが増えたら、SDK でも割合で絞り、Collector に届く量を抑える。

### 送り先に出す前に Collector でも値を伏せる

Collector は、送り先に出す前に、span・ログ・メトリクスの属性とログの本文のうち、email・JWT・Bearer トークン・カード番号に当たる部分と、キーの名前に `password`・`token`・`secret`・`authorization`・`cookie` を含む属性の値を伏せる。URL のクエリ文字列で `@` が `%40` になった email も伏せる。ログの属性の入れ子（ロガーの metadata のオブジェクト・配列）は、`user.email`・`issues.0.message` のような平らな属性にしてから伏せるので、送り先でもこの形で見える。HTTP の URL からは、クエリ文字列を消す（受けたリクエストの `url.query` も消す）。
計装が作る値（span の属性・外への HTTP の URL など）のように、ロガーを通らない値にも効く。Collector を通らないローカル（ClickStack に直接送る）と stdout のログには効かない。

span からは、エラーの文を消す（status の message、例外のイベントの `exception.message`・`exception.stacktrace`、BullMQ の失敗のイベントの `bullmq.job.failed.reason`）。
エラーの文には、ユーザーの入力がそのまま入ることがあり（pg の `invalid input syntax for type uuid: "<入力>"` など）、形では伏せきれないため。
例外の型（`exception.type`）と、span の状態の `ERROR` は残すので、どこで何の種類のエラーが起きたかはトレースで分かる。
エラーの理由とスタックは、同じ trace_id の warn・error のログで見る（api のエラーのミドルウェアと、worker の失敗したジョブがログを書く）。
そのため、エラーを受け流してログに書かないと（外部 API の失敗を `Result` のエラーに変えて返す、など）、理由はどこにも残らない。

カード番号は、Collector の正規表現では Luhn の検査ができないので、主なブランドの先頭の数字と桁数で見分ける。16 桁などの数字の ID を伏せることがあるが、観測のデータが読みにくくなるだけで、何も壊れない。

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

### どの app のどのデプロイのデータかを resource で見分ける

トレース・ログ・メトリクスのすべてに、送り元を表す属性（resource）が付く。

| 属性 | 値 | 入れるところ |
|---|---|---|
| `service.name` | `api`・`worker`・`cron` | 各 app の `instrumentation.ts` |
| `service.version` | デプロイしたイメージのタグ（コミットの SHA の先頭 12 桁）。ローカルでは付かない | deploy の workflow が build arg で入れ、`SERVICE_VERSION` として読む |
| `deployment.environment.name` | 環境の名前 | `OTEL_RESOURCE_ATTRIBUTES` |
| `host.*`・`process.*`・`aws.ecs.*` など | 動いているホスト・プロセス・ECS のタスク | SDK が起動時に調べる |

`service.version` で、デプロイの前後でエラーや所要時間が変わったかを比べる。`OTEL_RESOURCE_ATTRIBUTES` に `service.name` 以外の同じ属性を書くと、そちらが優先する（`service.name` は `instrumentation.ts` で渡した値のまま）。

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
