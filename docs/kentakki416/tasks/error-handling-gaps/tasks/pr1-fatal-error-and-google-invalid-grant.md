# PR 1 — 致命的なエラーのログと終え方を直し、Google の `invalid_grant` を 401 にする

## 何をするか

api・worker・cron で、どこでも catch されなかった throw・reject を、値を Error に包んで error のログに出し、OTel に送り切ってから exit 1 で終える。Google が認可 code を `invalid_grant` で拒んだときは、500 ではなく 401 を返す。前後の PR は無い。

## 対象

- API: `POST /api/auth/google`・`POST /api/admin/auth/google`（認証不要）。冪等性は今と同じ（code は 1 回しか使えない）
- プロセス: api・worker・cron の `uncaughtException`・`unhandledRejection`
- 設計: [2-design.md](../2-design.md)

## 処理の流れ

Google の code:

1. `GoogleOAuthClient.getUserInfo` で `getToken(code)` を try で呼ぶ
2. 投げたものが `googleInvalidGrantErrorSchema` に合えば、info のログ（`GoogleOAuthClient: Authorization code was rejected`、`{ error }`）を出して `null` を返す。合わなければそのまま投げる
3. service は `null` なら `err(unauthorizedError("Google authorization code is invalid"))` を返す
4. Controller は今までどおり `sendError` で 401 を返す

致命的なエラー:

1. 1 回目でなければ何もしない
2. `process.exitCode = 1` にする（api は `process.exit(1)` で終える）
3. try の中で、`convertThrownValueToError` で Error にして error のログに出す
4. finally の中で、api は接続を切り、worker は consumer の `close()` を呼んで待たず、cron は DB の切断を待たずに、`shutdownTelemetry()` で送り切ってから exit する

## 変えるファイル

| ファイル | 新規・変更 | 要点 |
|---|---|---|
| `packages/errors/src/error-message.ts`・`src/index.ts`・`README.md` | 変更 | 投げない `convertThrownValueToError` を足して export し、README の節を「投げられた値をログに残す形にする」にする |
| `packages/errors/test/error-message.test.ts`・`vitest.config.ts`・`tsconfig.json`・`tsconfig.build.json`・`package.json` | 新規・変更 | `packages/logger` と同じ形で vitest を足し（`tsconfig.json` に `test` と `vitest/globals` を足し、build は `tsconfig.build.json`、lint は `test` も見る）、Error・文字列・`undefined`・数値・`Object.create(null)`・取り消した Proxy を確かめる |
| `apps/api/src/index.ts` | 変更 | `exitOnFatalError` の引数を `uncaughtValue: unknown` にして中で `convertThrownValueToError` で Error にし、終える処理を finally に置く。2 つのハンドラは値をそのまま渡す |
| `apps/api/src/client/google-oauth.ts` | 変更 | `googleInvalidGrantErrorSchema` を足し、`invalid_grant` で info のログと `null`。interface の戻り値と説明を直す |
| `apps/api/src/service/auth-service.ts`・`admin-auth-service.ts` | 変更 | `null` なら 401。関数の説明に 401 を足す |
| `apps/api/src/controller/auth/google.ts`・`controller/admin/auth/google.ts` | 変更 | `execute` の説明に 401 を足す |
| `apps/api/src/controller/README.md` | 変更 | 2 つの行に 401 を足す |
| `apps/api/test/client/google-oauth.test.ts` | 変更 | 異常系を 3 つ足す |
| `apps/api/test/service/auth-service/authenticateWithGoogle.test.ts`・`admin-auth-service/authenticateAdminWithGoogle.test.ts` | 変更 | `null` のときの 401 を足し、mock の型を `GoogleUserInfo \| null` にする |
| `apps/api/test/controller/auth/google.test.ts`・`controller/admin/auth/google.test.ts` | 変更 | `null` のときの 401 を足す（500 のテストは残す） |
| `apps/worker/src/runtime/exit-on-fatal-error.ts` | 新規 | `setupExitOnFatalError({ consumers })` |
| `apps/worker/src/index.ts` | 変更 | `setupGracefulShutdown` の隣で呼ぶ。関数の説明を直す |
| `apps/worker/src/runtime/graceful-shutdown.ts` | 変更 | 成功のときの `process.exit(0)` を `process.exit()` にし、説明を直す |
| `apps/cron/src/run-task.ts` | 変更 | `runTask` に 2 つのハンドラを足し、説明を直す |
| `apps/worker/CLAUDE.md`・`apps/worker/README.md`・`apps/cron/CLAUDE.md` | 変更 | 2-design.md の「文書」 |

<details><summary>コード例</summary>

```ts
const googleInvalidGrantErrorSchema = z.object({
  response: z.object({
    data: z.object({
      error: z.literal("invalid_grant"),
    }),
  }),
})

let tokens: Credentials
try {
  const tokenResponse = await oauth2Client.getToken(code)
  tokens = tokenResponse.tokens
} catch (error) {
  const invalidGrantError = googleInvalidGrantErrorSchema.safeParse(error)
  if (invalidGrantError.success) {
    logger.info("GoogleOAuthClient: Authorization code was rejected", { error: invalidGrantError.data.response.data.error })
    return null
  }
  throw error
}
```

</details>

## 動作確認

- テスト
  - 正常系: 今のテストがそのまま通る
  - 異常系: client は `invalid_grant` で `null`、`redirect_uri_mismatch` と応答の無いエラーは投げる。service は `null` で 401 `UNAUTHORIZED`、トークンを発行しない。Controller は 401 と `{ error, status_code: 401 }`、ユーザーと refresh token を残さない
  - 足したテストが、直す前のコードで落ちることを確かめてから直す
- 手で確かめること
  - api を起動し、`throw "文字列"`・`Promise.reject("文字列")` を一時的に足して、ログの message に値が入り exit 1 になる
  - api を起動し、通らない code を 2 つの API に送って、401 になり error のログが出ない
  - worker で、タイマーの中の throw と、SIGTERM の直後の throw が、error のログと exit 1 になる
  - cron で、await しない reject・タイマーの中の throw が error のログと exit 1、`select 1` だけの task は exit 0 のまま
