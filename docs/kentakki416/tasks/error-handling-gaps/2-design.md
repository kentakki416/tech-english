# 設計 — 致命的なエラーのログと、Google の code の失敗の扱いを直す

前提: [1-research.md](1-research.md)

## 設計

### 方針

project-template の PR #214（セルフレビューの指摘を直した後の head）と同じ作りにする。違うのは、Google の code を拒まれたときの文言とログの置き場所で、tech-english の GitHub ログイン（C9・C10）の前例に合わせる。

- **致命的なエラー（要件 1〜3）:** error のログに出す → 新しい仕事を受けなくする → OTel に送り切る → exit 1。回復は試みない。catch されなかった値は、`packages/errors` に足す投げない `convertThrownValueToError` で Error にし、ログを出すところを try、終える処理を finally に置く（1 回だけ動くようにするフラグを立てた後で `String()` やログの書き込みが投げると、その例外は 2 回目として捨てられ、ログも exit もせずに動き続けるため。project-template の PR #214 の 2 回目のセルフレビューで足した）
- **Google の code（要件 4）:** `GoogleOAuthClient` が `invalid_grant` のときだけ、info のログ（`GoogleOAuthClient: Authorization code was rejected`、Google のエラー種別だけ）を出して `null` を返し、ほかの失敗は今までどおり投げる。service は `null` を 401 `"Google authorization code is invalid"` の業務エラーにして返す（ログは出さない）。Controller はほかの業務エラーと同じく `sendError` で返す（warn のログ）

### api（要件 1・4）

- `apps/api/src/index.ts` の `exitOnFatalError` の引数を `uncaughtValue: unknown` にし、中で `convertThrownValueToError` で Error にする。`uncaughtException`・`unhandledRejection` は受けた値をそのまま渡す
- `IGoogleOAuthClient.getUserInfo` の戻り値を `Promise<GoogleUserInfo | null>` にする。`invalid_grant` は `GaxiosError` の形（`response.data.error`）を Zod のスキーマで見分ける（`GaxiosError` は export されていないため。1-research の「ライブラリと外部サービス」）
- `authenticateWithGoogle`・`authenticateAdminWithGoogle` は、`null` なら `err(unauthorizedError("Google authorization code is invalid"))` を返す

| API | 今 | 変えた後 |
|---|---|---|
| `POST /api/auth/google` | `invalid_grant` で 500、error のログ | 401、info（client）と warn（`API business error`）のログ。`user_logged_in` は記録しない |
| `POST /api/admin/auth/google` | 同じく 500 | 同じく 401。refresh token を保存しない |

### worker（要件 2）

`apps/worker/src/runtime/exit-on-fatal-error.ts` を作り、`setupExitOnFatalError({ consumers })` を `src/index.ts` の `setupGracefulShutdown` の隣で呼ぶ。1 回目だけ動き、error のログ → `process.exitCode = 1` → すべての consumer の `close()` を呼び、待たない（D2）→ `shutdownTelemetry()` → `process.exit()`。`graceful-shutdown.ts` の成功のときの `process.exit(0)` を `process.exit()` にする。

### cron（要件 3）

`apps/cron/src/run-task.ts` の `runTask` の中で、SIGTERM・SIGINT の隣に `uncaughtException`・`unhandledRejection` を登録する。1 回目だけ動き、error のログ（`${name} uncaught exception`・`${name} unhandled rejection`）→ `process.exitCode = 1` → DB の切断は待たない（D2）→ `shutdownTelemetry()` → `process.exit()`。

### 文書

| 文書 | 直すこと |
|---|---|
| `apps/worker/CLAUDE.md` | `src/index.ts` の流れに致命的なエラーの処理の登録を足し、graceful shutdown の段落の後に、致命的なエラーのときの終え方を書く |
| `apps/worker/README.md` | 「止めるときは処理中のジョブを待つ」に、致命的なエラーのときだけは待たずに終えることを足す |
| `apps/cron/CLAUDE.md` | 終了コードの表の「失敗」の行に、`uncaughtException`・`unhandledRejection` を足す |
| `apps/api/src/controller/README.md` | `POST /api/auth/google`・`POST /api/admin/auth/google` の行に、認可 code が無効なときの 401 を書く |

### 観点

| 観点 | どうするか |
|---|---|
| 画面 | 対象外（web・admin の Route Handler は、api が 2xx 以外なら `auth_failed` に戻す。admin の 403 は変わらない） |
| API | `POST /api/auth/google`・`POST /api/admin/auth/google` で、`invalid_grant` のときだけ 500 → 401。スキーマは変えない |
| テーブル | 対象外（DB を変えない） |
| 処理の流れ | 上の各節 |
| 自動リトライ | worker の処理中のジョブは、exit の後に lock が切れると BullMQ が待ちに戻す（D2）。`getToken` は 400 をリトライしない |
| 冪等性 | worker のジョブは冪等にする決まりなので、2 回処理されても壊れない |
| 同時実行 | 致命的なエラーの処理は 1 回目だけ動く。graceful shutdown・シグナルの途中で来ても、終了コードは 0 にならない |
| 権限 | 対象外（無効な code でトークンを発行しないのは今と同じ） |
| 失敗したとき | `shutdownTelemetry()` は送り切るのを打ち切るので、送れなくても exit する |
| 既存データの移行 | 対象外 |
| ログと監視 | `invalid_grant` が error から info と warn に変わり、error のアラートから外れる。worker・cron の致命的なエラーが logger の error のログと OTel に出る |
| リリースと戻し方 | api・worker・cron をそれぞれデプロイする。戻すときは PR を revert する |
| テスト | 下の節 |

### テスト

| 対象 | 種類 | 確かめること |
|---|---|---|
| `GoogleOAuthClient.getUserInfo` | ユニット（既存の `test/client/google-oauth.test.ts` に足す） | `getToken` が `invalid_grant` で拒むと `null`、`redirect_uri_mismatch` と応答を持たないエラーはそのまま投げる |
| `authenticateWithGoogle`・`authenticateAdminWithGoogle` | ユニット | `getUserInfo` が `null` なら 401 `UNAUTHORIZED` を返し、アカウント・admin を引かず、トークンを発行しない |
| `POST /api/auth/google`・`POST /api/admin/auth/google` | インテグレーション | `getUserInfo` が `null` なら 401 と `{ error, status_code: 401 }`、ユーザーも refresh token も残さない |
| api・worker・cron の致命的なエラー | 手で確かめる | 一時的に Error でない値の throw・reject を足して起動し、error のログ（message に値が入る）と exit 1 を見る。足したコードは消す |

### やらないこと

| やらないこと | 理由 | 着手するきっかけ |
|---|---|---|
| 既存の `value instanceof Error ? value : new Error(String(value))` の箇所を `convertThrownValueToError` に置き換える | どこもフラグの後ではないので、`String()` が投げても例外は捨てられない。今回と関係ない差分が増える | errors を直す PR |
| `POST /api/auth/github` の行に 401 を書く | GitHub は今回の対象外で、挙動も変えない | API の一覧を見直すとき |
| web・admin の Route Handler を直す | api が 401 になっても同じ画面に戻る | 無効な code のときに別の文言を出したくなったとき |

## PR の分け方

| PR | 作るもの | 前提の PR |
|---|---|---|
| 1 | api・worker・cron: 致命的なエラーのログと終え方を直し、Google の `invalid_grant` を 401 にする | — |

## 質問

### D1 — Google の code が無効なとき、どの status で返すか

project-template の同じタスクの D1 で、401 `UNAUTHORIZED` に決まった（文言は project-template では `"Invalid authorization code"`）。tech-english には同じ API に GitHub の前例（401 `"GitHub authorization code is invalid"`、client で info のログ）があるので、文言とログの置き場所はそれに合わせる。

**回答**: a（project-template の D1 の回答、2026-12-31。文言は tech-english の GitHub の前例に合わせる）

### D2 — 致命的なエラーのとき、処理中のもの（worker のジョブ・cron の DB の切断）を待つか

project-template の同じタスクの D2 で、待たない（api と揃える）に決まった。

**回答**: a（project-template の D2 の回答、2026-12-31）
