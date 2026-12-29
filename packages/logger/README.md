# @repo/logger

server-side app 共通のロガー。**ILogger インターフェース + 複数実装 (pino / winston / console / silent) + AsyncLocalStorage によるリクエストコンテキスト** を提供する。

## 目次

- [設計の意図](#設計の意図)
- [役割](#役割)
- [使い方](#使い方)
  - [通常のログ出力](#通常のログ出力)
  - [テスト](#テスト)
- [実装の選び方](#実装の選び方)

## 設計の意図

**ロガーは 1 つだけ作り、最初にメソッドが呼ばれたときに作る。** logger は middleware・テスト・各層で使い回すので、1 つに固定する。`import { logger }` した時点で作ると、dev では pino-pretty の worker thread が起動するなどの副作用が、logger を使わない app（queue の producer など）にも出るので、`logger.info` などが呼ばれるまで作らない。テストが `vi.spyOn(logger, "warn")` で差し替えられるよう、`logger` は Proxy で包まず、メソッドを持つ object にしている（Proxy だとメソッドがプロパティとして無く、`vi.spyOn` が使えない）。

**実装の class は export しない。** app は `logger` だけを使う。

## 役割

- 全 server-side app (api / cron / worker) で **同じ構造化ログ** を出力
- 環境変数 `LOGGER_TYPE` で実装を切り替え可能（コードは無変更）
- リクエスト / ジョブごとの `requestId` / `userId` を `AsyncLocalStorage` で全ログに自動付与
- `password` / `token` / `authorization` 等の機密キーを **自動マスク（`[REDACTED]`）** し、平文流出を防ぐ（pino は native redact、console / winston は `redactMetadata` で再帰的に置換）
- Express / Next.js に依存しないため cron / worker からも使える

## 使い方

### 通常のログ出力

```ts
import { logger } from "@repo/logger"

logger.info("user created", { userId: 42 })
logger.warn("rate limit close", { remaining: 5 })
logger.error("payment failed", { orderId: 100, error: e })
```

### テスト

テストでは `LOGGER_TYPE=silent` でログを抑える。ログを出したかを確かめるときは、`logger` のメソッドを差し替え、テストごとに戻す。`logger` はテストのファイルの中で 1 つなので、戻さないと前のテストの呼び出しも数えてしまう。

```ts
import { logger } from "@repo/logger"

afterEach(() => {
  vi.restoreAllMocks()
})

it("失敗したら warn を残す", () => {
  const warn = vi.spyOn(logger, "warn")
  // ...
  expect(warn).toHaveBeenCalledTimes(1)
})
```

## 実装の選び方

| 実装 | 用途 |
| --- | --- |
| `pino`（デフォルト・推奨） | 本番。最高速 + 構造化 JSON |
| `winston` | 既存資産との互換が必要な場合 |
| `console` | ローカル開発で人が読む |
| `silent` | テスト時（ログを抑制） |