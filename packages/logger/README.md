# @repo/logger

server-side app 共通のロガー。**ILogger インターフェース + 複数実装 (pino / winston / console / silent) + AsyncLocalStorage によるリクエストコンテキスト** を提供する。

## 目次

- [設計の意図](#設計の意図)
- [役割](#役割)
- [使い方](#使い方)
  - [通常のログ出力](#通常のログ出力)
  - [ログに残さないもの](#ログに残さないもの)
  - [テスト](#テスト)
- [実装の選び方](#実装の選び方)

## 設計の意図

**ロガーは 1 つだけ作り、最初にメソッドが呼ばれたときに作る。** logger は middleware・テスト・各層で使い回すので、1 つに固定する。`import { logger }` した時点で作ると、dev では pino-pretty の worker thread が起動するなどの副作用が、logger を使わない app（queue の producer など）にも出るので、`logger.info` などが呼ばれるまで作らない。テストが `vi.spyOn(logger, "warn")` で差し替えられるよう、`logger` は Proxy で包まず、メソッドを持つ object にしている（Proxy だとメソッドがプロパティとして無く、`vi.spyOn` が使えない）。

**実装の class は export しない。** app は `logger` だけを使う。

## 役割

- 全 server-side app (api / cron / worker) で **同じ構造化ログ** を出力
- 環境変数 `LOGGER_TYPE` で実装を切り替え可能（コードは無変更）
- リクエスト / ジョブごとの `requestId` / `userId` を `AsyncLocalStorage` で全ログに自動付与
- 機密キー（`password`・`token`・`authorization` など）の値と、文字列の中の email・JWT・Bearer トークン（`Bearer` の後の部分）・カード番号を **自動で `[REDACTED]` にする**。message・metadata（キーと値。入れ子・配列の中も）・error の message と stack に効き、stdout にも OTLP にも元の値は出ない
  - カード番号は、区切りの無い 13〜19 桁の数字か、スペース・ハイフンでカードに印字される並び（4 桁ずつ、Amex・Diners の 4-6-5・4-6-4）に区切った数字のうち、主なブランドの先頭の数字で始まり、Luhn の検査に通るものだけを伏せる。英字に接した数字（UUID などの ID の一部）と、カードの並びにならない数の列（英文の中の `80 443 8080 8443` など）は伏せない。ID・時刻（ミリ秒の epoch は 13 桁）・英文の中の数字を伏せないため
  - 自動で伏せるのは機密キーの値と、email・JWT・Bearer トークン・カード番号の形の値だけで、氏名・ユーザーが入力した文章はそのまま出る
- Express / Next.js に依存しないため cron / worker からも使える

## 使い方

### 通常のログ出力

```ts
import { logger } from "@repo/logger"

logger.info("user created", { userId: 42 })
logger.warn("rate limit close", { remaining: 5 })
logger.error("payment failed", error, { orderId: 100 })
```

### ログに残さないもの

メールアドレス・氏名・ユーザーが入力した値（辞書で引いた単語など）は、metadata にもメッセージの文字列にも入れない。ログは外部のサービスに送られて保存され、後から消しにくいため。誰の記録かは ID（`userId`・`adminId`・Google や GitHub のアカウントの ID）で示す。admin が登録した公開の値（ソースのリポジトリ・取り込むページの URL など）は個人の情報ではないので、出してよい。ロガーが自動で伏せるのは「役割」に書いたものだけで、それ以外はそのまま出る。ライブラリの error は、入力された値を message に入れることがある（drizzle-orm は、失敗したクエリのバインド値を入れる）。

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