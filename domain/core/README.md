# @repo/domain

業務が決める形の型と、業務の判定・計算を置くパッケージ。フロントエンド からは import しない（[フロントからは使わない](#フロントからは使わない)）。

## 目次

- [なぜ共有するのか](#なぜ共有するのか)
- [domain型の変換](#domain型の変換)
- [値の集合は domain が SSOT](#値の集合は-domain-が-ssot)
- [フロントからは使わない](#フロントからは使わない)
- [型を domain に置くか](#型を-domain-に置くか)
- [置くもの / 置かないもの](#置くもの--置かないもの)
- [ディレクトリ構成](#ディレクトリ構成)
- [DB の取得結果が絡むルール](#db-の取得結果が絡むルール)
- [使い方](#使い方)

## なぜ共有するのか

`apps/api` / `apps/cron` / `apps/worker` などの各バックエンドで同じDBのテーブルを触る可能性がある。そのためdomain 型を app ごとに複製しても独立性は得られず、片方だけ更新される drift のリスクだけが増える。

## domain型の変換
Repository 実装が「DB row → domain」を変換し、Controller が「domain → API 契約」を変換する。

| 層 | 定義場所 | 例（`User.createdAt`） |
| --- | --- | --- |
| DB row | `@repo/db` のテーブル定義（`typeof users.$inferSelect`） | `createdAt: Date`（列は `created_at`） |
| **domain** | **`domain/core`（このパッケージ）** | `createdAt: Date` |
| API 契約 | `@repo/api-schema` | `created_at: string`（JSON 直列化 + snake_case） |

## 値の集合は domain が SSOT

プランのような enum 的な値の集合は domain にだけ定義し、DB と API 契約はそれを参照する。オブジェクト型（`User` など）は層ごとに形が違うため層ごとに定義するが、文字列の集合はどの層でも同じ値なので 1 か所に寄せられる。

プランのサンプル（値・型・ルールを `const/` / `types/` / `rules/` に分ける。詳細は[ディレクトリ構成](#ディレクトリ構成)）:

```typescript
/** src/const/plan.ts ── 値だけを持つ */
export const PLANS = ["free", "pro"] as const

/** src/types/plan.ts ── 型は定数から導出する（値を書き写さない） */
export type Plan = (typeof PLANS)[number]

/** src/rules/plan.ts ── 検証用の type guard と業務ルール */
export const isPlan = (value: string): value is Plan => (PLANS as readonly string[]).includes(value)
export const isPlanAtLeast = (plan: Plan, required: Plan): boolean => PLANS.indexOf(plan) >= PLANS.indexOf(required)
```

| 参照する側 | 参照方法 |
| --- | --- |
| API 契約（`@repo/api-schema`） | `z.enum(PLANS)` のように domain の定数から作る。値を直接書かない |
| DB（`packages/db`） | Drizzle のスキーマで domain の定数から列の型と `CHECK` 制約を作る（`text(..., { enum: PLANS })` + `check()`。詳細は `docs/tech-stack/drizzle.md`） |
| フロント | domain は import せず、api-schema のスキーマから取る（例: 選択肢一覧は `planSchema.options`） |

- TS の `enum` ではなく `as const` の配列 + union 型で定義する（`z.enum` にそのまま渡せる）
- 値の追加・削除は `db:generate` で `CHECK` の差し替えマイグレーションを作る（drizzle-kit が自動生成する）
- **domain に値を足すと API 契約も変わる。** 値の追加は API 契約の変更としてレビューする（ストア配布済みの古い mobile アプリは新しい値に追従できない）

## フロントからは使わない

web / admin / mobile は DB を直接触らず、必ず Express API からデータを受け取る。フロントの手元に届くのは API 契約の形（`created_at: string`）であって domain 型（`createdAt: Date`）ではないため、domain 型で型付けすると実際のデータと食い違う。フロントが使う型は `@repo/api-schema` 側になる。

この制限は `@repo/eslint-config/frontend-boundary` が lint で強制している（フロントに許可する `@repo/*` は `@repo/api-schema` のみ）。

domain の純粋関数や定数がフロントで必要になった場合も、domain を import せずに次のように対応する。

- 純粋関数（例: `listLockedGrammarChapterKeys`）の結果: API が計算結果をレスポンスに含める（例: `locked_chapter_keys`）。ルールが server 側の 1 か所に閉じる
- 値の集合（例: 選択肢一覧）: api-schema のスキーマから取る。api-schema は domain の定数から作られているので値はずれない

## 型を domain に置くか

型の置き場所は、その型の形を誰が決めているか（**業務**・**使う場面**・**外部**）で決める。

| 形を決めているもの | 置き場所 | 例 |
| --- | --- | --- |
| 業務（どの app・どの操作から見ても同じ意味・同じ形） | `domain/core` | 業務の記録 1 件（`ReadingAttempt`）、値の集合（`Plan`）、業務の言葉で呼ぶ状態（提出済みの挑戦の `SubmittedReadingAttempt`） |
| 使う場面（1 つの操作・画面・クエリでしか成り立たない形） | その操作を持つ app（package の関数の入力と結果はその package）。項目は domain の型から `Pick` / `Omit` で取り、足りない項目だけ `&` で足す | 1 つの操作の入力（`CreateReadingAttemptInput`）、API・画面に返す形（`VocabularyWordView`）、クエリの結果（問題の題名と設問の数を JOIN した `AliveInProgressAttempt`） |
| 外部（DB・外部 API・Queue） | その外部につなぐ場所（`packages/`、app の client・repository の実装）。外部の仕様に合わせて書き、domain の型から `Pick` / `Omit` で作らない（列の値の集合・JSON の中身のように業務が決める部分は domain の型・定数を使う） | DB の Row（`typeof users.$inferSelect`）、外部 API のレスポンス（`GoogleUserInfo`）、ジョブの payload、入力ファイル |

使う場面が決める形でも、次のものは domain に置く。依存の向き（`apps → packages → domain`）のため、domain と packages は app の型を import できない。

- domain の判定・計算（`rules/`）の引数と戻り値
- api-schema の `z.enum` と DB の `CHECK` に使う値の集合

迷ったら、その型の項目が変わるきっかけを次の順に問う。① つなぐ先の都合（テーブルの列の持ち方・外部 API の仕様・ジョブの受け渡し）だけを変えたときにも変わるなら外部 ② 画面・API・操作・クエリを変えたときにも変わるなら使う場面 ③ 業務の決まりが変わったときだけ変わるなら業務が決める形。

使う場面が決める形は、domain の型から作る。項目を手で書き写すと、domain の型を直したときに写した側だけ古いまま残る。

```typescript
import type { ReadingAttempt } from "@repo/domain"

/** apps/api/src/repository/reading-attempt-repository.ts ── 挑戦を始めるときに使う項目だけを取る */
export type CreateReadingAttemptInput = Pick<ReadingAttempt, "passageId" | "startedAt" | "timeLimitSeconds" | "userId">
```

## 置くもの / 置かないもの

| 置く | 置かない |
| --- | --- |
| 業務が決める形の型（[型を domain に置くか](#型を-domain-に置くか)） | ❌ 使う場面・外部が決める形の型（[型を domain に置くか](#型を-domain-に置くか) の例外を除く） |
| ドメインの不変条件を表す純粋関数（例: `isPlanAtLeast(plan, required)`） | ❌ Repository interface |
| ドメインエラー | ❌ Drizzle の型・client・テーブル定義 |
| 値の集合を表す定数（例: `PLANS`） | ❌ logger / env / I/O / 外部通信 |
| | ❌ Node 専用 API（`fs` / `Buffer` など） |

**Repository interface を置いてはいけない。** 必要な操作は app ごとに異なる（`passages` テーブルでも、api は一覧と管理画面の操作 / cron は問題の生成の `claimNextCollected`・`saveDraft` など / worker は収集の `insertIgnoringDuplicates`・`rejectCollected` など）ため、共有 interface を作ると不要なメソッドが各 app に漏れ出す。interface は各 app の `src/repository/` に残す（app の間で共通の処理の扱いは、ルートの `CLAUDE.md` の「置き場所の決め方」）。

**依存ゼロを保つ。** `dependencies` は空のまま維持する。型・定数・純粋関数だけなので runtime 依存は不要で、これが「api / cron / worker のどこからでも安全に import できる」根拠になる。

**ブラウザ / React Native でも動くコードだけを書く。** api-schema が domain の定数を import するため、domain のコードは api-schema 経由でフロントのバンドルにも入る。Node 専用 API を使うとフロントのビルドや実行が壊れる。

## ディレクトリ構成

| 場所 | 置くもの | 例 |
| --- | --- | --- |
| `src/const/` | 値の集合を表す定数。値だけを持ち、型や関数は置かない | `plan.ts`（`PLANS`） |
| `src/types/` | ドメイン型。**型だけ**を置き、実行時のコードを持たない | `plan.ts`（`Plan`） / `attempt.ts` / `user.ts` |
| `src/rules/` | 純粋関数。業務ルールと type guard | `plan.ts`（`isPlan`・`isPlanAtLeast`） |
| `src/index.ts` | バレル。re-export はファイル名順に並べる | |
| `test/` | `rules/` のユニットテスト（Vitest。`pnpm --filter @repo/domain test`）。vitest は devDependencies なので `dependencies` は空のまま | `rules/passage.test.ts` |

```mermaid
graph LR
    rules["rules/"] --> types["types/"]
    rules --> const["const/"]
    types -.typeof.-> const
```

- 依存の向きは `rules/` → `types/` → `const/` の一方向。逆向きの import はしない
- **`const/` から作れる型は `types/` で導出する。** 値を型に書き写さない（`"free" | "pro"` と手書きしない）。値を足せば型も自動で追従する
- `types/` の型がプランなどを持つときは、導出済みの型を参照する（例: `UserSubscription` の `plan: Plan`）
- 利用側は必ず `@repo/domain` から import し、`@repo/domain/dist/...` のようにファイルを直接参照しない

## DB の取得結果が絡むルール

**取得は各 app の service、判定は `rules/`** に分ける。rules は取得済みの値を引数で受け取る純粋関数にし、Repository は受け取らない。

例: 「Free は 1 日に始められる新しい問題の数に上限がある（解き直しは数えない）」

```typescript
/** domain/core/src/rules/plan.ts ── 判定だけ。今日始めた数は引数で受け取る */
export const isDailyNewPassageLimitReached = (usage: DailyNewPassageUsage): usage is DailyNewPassageUsage & { limit: number } =>
  !usage.hasAttemptedPassage && usage.limit !== null && usage.usedCount >= usage.limit

/** apps/api/src/service/attempt-service.ts ── 取得して rules を呼ぶ */
const usage = await findDailyNewPassageUsage({ now: input.now, passageId: input.passageId, user }, repo, { promoProUntil: deps.promoProUntil }, PRIMARY_READ)
if (isDailyNewPassageLimitReached(usage)) {
  return err(forbiddenError("Daily new passage limit reached", [...]))
}
```

| やらないこと | 理由 |
| --- | --- |
| rules に Repository を渡す | domain が I/O を持ち、依存ゼロ・純粋関数の前提が崩れる。テストにモックが必要になる |
| 判定を Repository の中に書く | 業務ルールがクエリに埋もれて見えなくなる |

この分け方にすると、rules はモックなしの単体テストで境界値まで検証でき、service のテストは「取得して rules を呼んでいるか」だけを見ればよくなる。

### 例外

- **条件を DB の WHERE で評価する必要がある場合**（例: 覚えた単語の一覧）: 全件を取得してメモリ上で絞り込むわけにはいかない。条件の値を `const/` に置き（例: `VOCABULARY_MASTERED_STAGE`）、rules の関数（`scheduleVocabularyReview`）と Repository のクエリ（`c.stage = ${VOCABULARY_MASTERED_STAGE}`）の両方がそれを参照する。ルールを 2 か所に書き写さない
- **判定から書き込みまでの間に競合しうる場合**（上限チェックの後、作成前に別のリクエストが作成するなど）: 判定は rules で行うが、正しさはトランザクション / ロック / ユニーク制約で保証する。これは service と Repository の責務

## 使い方

```typescript
import type { Plan, User } from "@repo/domain"
import { isPlan, isPlanAtLeast, PLANS } from "@repo/domain"
```
