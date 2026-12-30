# @repo/errors

業務エラーを **値として** 返すための `Result<T>` 型と、`ApiError` を作る関数を提供する package。server-side の app で使う。

## 目次

- [設計の意図](#設計の意図)
- [使い方](#使い方)
  - [成功と業務エラーを返す](#成功と業務エラーを返す)
  - [業務エラーの種類](#業務エラーの種類)
  - [呼び出し側で分ける](#呼び出し側で分ける)
  - [投げられた値をログに残す形にする](#投げられた値をログに残す形にする)

## 設計の意図

- **業務エラーは throw せず、`Result` の値で返す。** 入力の誤り・重複・見つからない のように業務で起こりうるエラーは戻り値で表す。DB の障害のような想定外のエラーだけを throw し、`Result` には乗せない
- **`Result<T>` は判別できる union にする。** 呼び出し側は `.ok` で分けないと値を取り出せないので、業務エラーの扱い忘れが型で分かる
- **`ApiError` は HTTP のステータスと種類を持つ。** api は受け取った `ApiError` をそのままレスポンスにできる
- **型と関数だけを持つ。** singleton も factory も持たず、ほかの `@repo/*` にも依存しない（Node でもブラウザでも動く）。業務を知らない道具なので `domain/` ではなく `packages/` に置く

## 使い方

### 成功と業務エラーを返す

```ts
// apps/api/src/service/tag-service.ts
import { err, notFoundError, ok, type Result } from "@repo/errors"

export const deleteTag = async (id: number, repo: TagRepo): Promise<Result<{ deleted: true }>> => {
  if (!(await repo.tagRepository.delete(id))) {
    return err(notFoundError("Tag not found"))
  }
  return ok({ deleted: true })
}
```

### 業務エラーの種類

| 関数 | ステータス | 使うとき |
| --- | --- | --- |
| `badRequestError(message, details?)` | 400 | 入力が業務の条件を満たさない。原因が複数あるときは `details`（`code`・`message`・`path` を持つ `ApiErrorDetail[]`）で並べる |
| `unauthorizedError(message)` | 401 | 本人を確かめられない |
| `forbiddenError(message, details?)` | 403 | 本人だが、その操作を許されていない。画面が理由ごとに案内を出し分けるときは `details` で理由の `code` を渡し、案内に使う値を `meta` に入れる |
| `notFoundError(message)` | 404 | 対象が無い |
| `conflictError(message, details?)` | 409 | 今の状態と食い違う（重複・同時の操作） |
| `payloadTooLargeError(message)` | 413 | リクエストの body が上限より大きい |
| `unsupportedMediaTypeError(message)` | 415 | リクエストの body の形式（charset・Content-Encoding など）に対応しない |
| `serviceUnavailableError(message)` | 503 | その環境では機能を使えない（外部サービスの鍵を設定していない環境など） |

### 呼び出し側で分ける

```ts
const result = await deleteTag(id, { tagRepository })
if (!result.ok) {
  // !result.ok の中では、result.error が ApiError になる
  return err(result.error)
}
const { deleted } = result.value
```

### 投げられた値をログに残す形にする

`catch`・`uncaughtException`・`unhandledRejection` で受けた値（`unknown`）をログや記録に残すときに使う。

- `convertErrorToMessage(error)`: メッセージだけを返す
- `describeError(error)`: `エラーの種類: メッセージ` の形で返す（種類で失敗を見分けたいとき）
- `convertThrownValueToError(thrownValue)`: logger の `error` に渡せる Error にする。Error はそのまま返し、Error かを調べるか String にすると投げる値（`Object.create(null)`・取り消した Proxy など）でも投げない

api での返し方（Controller が `sendError` を通して返す・try/catch を書かない）は [`apps/api/CLAUDE.md`](../../apps/api/CLAUDE.md) の「エラーハンドリング」。
