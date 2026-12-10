# @repo/api-schema

API の契約（リクエスト・レスポンスのスキーマ）を Zod で定義する package。api と web・admin・mobile の両方が使い、画面が import してよい唯一の `@repo/*`。

## 目次

- [設計の意図](#設計の意図)
- [概要](#概要)
- [使い方](#使い方)
  - [スキーマの定義](#スキーマの定義)
  - [API (controller) での利用](#api-controller-での利用)
  - [web での利用](#web-での利用)
- [Zod エラーのハンドリング](#zod-エラーのハンドリング)
- [開発ルール](#開発ルール)
- [注意事項](#注意事項)

## 設計の意図

**Zod スキーマを単一の正本にし、TypeScript 型は `z.infer` で自動生成する**（手書きの interface は持たない）。リクエスト / レスポンス契約を API とフロント間で型安全に共有する。

> 💡 エンドポイントの種類ごとに個別のスキーマを定義する（共通のスキーマを作らない）。エンドポイントごとに独立して検証でき、片方の変更がもう片方に漏れないため。

## 概要

- Zod スキーマによる API のバリデーションと TypeScript 型の自動生成
- API サーバー (`apps/api`) とフロントエンド (`apps/web`, `apps/admin`, `apps/mobile`) で共通利用

## 使い方

### スキーマの定義

API ごとに Zod のスキーマを定義し、package の入口から export する。型は `z.infer` でスキーマから作る。

### API (controller) での利用

Controller は `parseRequest` / `parseResponse` ヘルパ越しにスキーマで入出力を検証する。

```typescript
import { createMemoRequestSchema, createMemoResponseSchema } from "@repo/api-schema"
import { parseRequest, parseResponse } from "../../lib/parse-schema"

async execute(req: Request, res: Response) {
  /** リクエスト body を検証（戻り値は createMemoRequest 型に確定） */
  const data = parseRequest(createMemoRequestSchema, req.body)

  const result = await service.memo.createMemo(data, { memoRepository: this._memoRepository })
  if (!result.ok) return sendError(req, res, result.error)

  /** レスポンスも返却前に検証する */
  const response = parseResponse(createMemoResponseSchema, { /* ... */ })
  return res.status(201).json(response)
}
```

### web での利用

基本は **型として** import する（ローカル独自定義は禁止）。API レスポンスを runtime 検証したい Route Handler でのみ `.parse()` を使う。

```typescript
/** 型として利用（Server Component / features） */
import type { GetUserResponse } from "@repo/api-schema"
const user = await apiClient.get<GetUserResponse>("/api/user")

/** Route Handler で API レスポンスを runtime 検証 */
import { authGoogleResponseSchema } from "@repo/api-schema"
const json = authGoogleResponseSchema.parse(await apiRes.json())
```

## Zod エラーのハンドリング

Zod 検証の失敗は **API と web で扱いが異なる**。

| 側 | 検証対象 | 失敗時の扱い |
| --- | --- | --- |
| **API: リクエスト** | `parseRequest`（`safeParse`）で body / params / query | `RequestSchemaMismatchError` を throw → グローバル例外ハンドラが **400**（`logger.warn`） |
| **API: レスポンス** | `parseResponse`（`safeParse`）で返却前の値 | `ResponseSchemaMismatchError` を throw → **500**（サーバ起因の契約違反、`logger.error`） |
| **web** | Route Handler で API レスポンスを `.parse()` | `ZodError` を throw → Next.js のエラー境界で処理（型用途では runtime 検証しない） |

- **API は Controller で try/catch しない。** Zod 失敗は専用エラーにラップして throw し、`unhandledExceptionHandler` が 400 / 500 に一元的に振り分ける（詳細は [`apps/api/CLAUDE.md`](../../apps/api/CLAUDE.md)）。
- web は `@repo/api-schema` の **型を信頼して使う**のが基本で、runtime 検証は「契約をその場で固めたい Route Handler」に限定する。

## 開発ルール

スキーマの命名・ファイルの分け方・コメントの形・Zod で検証する範囲は [`CLAUDE.md`](./CLAUDE.md)。

## 注意事項

- スキーマを変更した場合は `pnpm build` で再ビルドが必要です
- 新しい API エンドポイントを追加する際は、先にこのパッケージでスキーマを定義してください