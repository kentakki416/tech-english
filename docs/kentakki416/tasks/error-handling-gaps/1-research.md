# 調査 — 致命的なエラーのログと、Google の code の失敗の扱いを直す

- 確かめたリビジョン: tech-english `origin/main`（`3bcaa682`、2026-12-31）

## 要件

1. api の `uncaughtException`・`unhandledRejection` で、Error でない値（文字列・`undefined` など）を throw・reject されても、その値が error のログに残る
2. worker は、どこでも catch されなかった throw・reject（`uncaughtException`・`unhandledRejection`）を、logger の error のログに残し（OTel にも送り）、exit 1 で終える
3. cron も 2 と同じにする
4. Google の認可 code が期限切れ・使い回しで交換できないとき、`POST /api/auth/google` と `POST /api/admin/auth/google` は 4xx を返し、ログは error にしない
5. 1〜4 は、project-template で入れた対応（project-template の PR #214）と同じにする

<details><summary>元の文</summary>

project-template で 3 つの指摘（api の `unhandledRejection` の `reason as Error`・worker と cron の `uncaughtException`・`unhandledRejection` の未登録・Google の認可 code の期限切れ・使い回しが 500 と error のログになる）を 1 つの PR で直した後の依頼（2026-12-31）:

> 終わったら、tech-englishの方にも同じ対応を入れておいて

</details>

## 今の実装

### 範囲

- api: プロセスの `uncaughtException`・`unhandledRejection` を受けて終える処理（`exitOnFatalError`）。Google でログインする `POST /api/auth/google`（利用者）と `POST /api/admin/auth/google`（admin）、GitHub でログインする `POST /api/auth/github`（利用者）
- worker: 起動の処理と、SIGTERM・SIGINT で閉じる graceful shutdown。`uncaughtException`・`unhandledRejection` は登録していない
- cron: task を 1 回実行して exit する `runTask`。すべての task（`src/task/` の 6 つ）が `runTask` で動く。SIGTERM・SIGINT は登録しているが、`uncaughtException`・`unhandledRejection` は登録していない
- web・admin: Google のサインインから戻ったリクエストを受け、api の Google ログインを呼ぶ Route Handler

api の `exitOnFatalError`・Google の client と 2 つの service、worker の graceful shutdown、cron の `runTask` は、project-template の修正前と同じ作り（変数名のほかは同じ）。

### 挙動

| 条件 | 起きること | 出典 |
|---|---|---|
| api で、Error でない値で reject・throw され、どこでも catch されない | `reason as Error`・`error: Error` のまま logger に渡すので、ログの `err` が `{}` になり、値が残らない。exit 1 は同じ | C1, C2, C3 |
| worker・cron で、await の鎖の外で throw・reject（タイマー・イベントのリスナ・await しない Promise） | Node の既定の動きで、stderr にスタックを出して exit 1。logger と OTel を通らない | C4, C5 |
| `POST /api/auth/google`・`POST /api/admin/auth/google` で、Google が code を `invalid_grant` で拒む | `getToken` が投げたものを Service・Controller は catch せず、500 と error のログ | C6, C7, C8 |
| `POST /api/auth/github` で、GitHub が code を拒む（`bad_verification_code` など） | client が info のログ（`GitHubOAuthClient: Authorization code was rejected`、GitHub のエラー種別だけ）を出して `null` を返し、service が 401 `"GitHub authorization code is invalid"` を返す。Client ID・Secret の誤りは throw | C9, C10 |
| web の Google の callback で、api が 2xx 以外を返す | `fetchApiJsonWithTimeout` が投げ、`.catch(() => null)` でサインイン画面に `error=auth_failed` で戻す | C11 |
| admin の Google の callback で、api が 403 を返す | `not_admin`。403 以外の 2xx 以外は `auth_failed` | C12 |

`invalid_grant` が 500 になることは、テストでも前提になっている（C13）。mobile は Google ログインの API を呼んでいない。

<details><summary>コード・ドキュメント（13 件）</summary>

| # | 場所 | 何をしているか |
|---|---|---|
| C1 | `apps/api/src/index.ts:860` | `unhandledRejection` の `reason` を `reason as Error` で渡す |
| C2 | `apps/api/src/index.ts:844` | `exitOnFatalError(message, error: Error)`。`uncaughtException`（857 行目）の値もそのまま渡す |
| C3 | `packages/logger/src/pino-logger.ts:78` | `error` に渡された値の `message` と `stack` を読む |
| C4 | `apps/worker/src/runtime/graceful-shutdown.ts:49` | SIGTERM・SIGINT だけを登録する |
| C5 | `apps/cron/src/run-task.ts:62` | SIGTERM・SIGINT だけを登録する |
| C6 | `apps/api/src/client/google-oauth.ts:51` | `getToken` の失敗をそのまま投げる |
| C7 | `apps/api/src/service/auth-service.ts:72` | `getUserInfo` を catch せずに呼ぶ |
| C8 | `apps/api/src/service/admin-auth-service.ts:27` | `getUserInfo` を catch せずに呼ぶ |
| C9 | `apps/api/src/client/github-oauth.ts:133` | GitHub の `error` が Client ID・Secret の誤りなら throw、ほかは info のログを出して `null` |
| C10 | `apps/api/src/service/auth-service.ts:153` | `null` を 401 の業務エラーで返す（ログはここでは出さない） |
| C11 | `apps/web/src/app/api/auth/callback/google/route.ts:45` | api の失敗を `null` にして `auth_failed` |
| C12 | `apps/admin/src/app/api/auth/callback/google/route.ts:61` | 403 なら `not_admin`、ほかの 2xx 以外は `auth_failed` |
| C13 | `apps/api/test/controller/auth/google.test.ts:186`、`apps/api/test/service/auth-service/authenticateWithGoogle.test.ts:209` | `getUserInfo` が投げると 500、Service は例外を伝える、を確かめるテスト |

</details>

### ライブラリと外部サービス

| もの | バージョン | わかったこと | 出典 |
|---|---|---|---|
| google-auth-library | 10.9.1（gaxios 7.3.1） | `getToken` は token のエンドポイントが 400 を返すと `GaxiosError` を投げ、`response.data.error` にエンドポイントの `error` が入る。400 ではリトライしない。`GaxiosError` は入口から export されていない | テストで確認: ローカルのサーバーで 400 `invalid_grant`・400 `redirect_uri_mismatch` を返すと、どちらも `GaxiosError`・`response.data.error` にその値・要求は 1 回で、`require("google-auth-library").GaxiosError` は `undefined` だった |
| BullMQ | 6.9.3 | project-template と同じ版。`close()` で新しいジョブを取らなくなり、exit で lock が切れた処理中のジョブは stalled として待ちに戻る | project-template の調査 |

### 未確認のこと

- 本物の Google の token エンドポイントが、期限切れ・使い回しの code に返す JSON（project-template では、通らない code を本物の Google に送って `invalid_grant` が返ることを確かめた）

## 質問

なし
