# step3: プランの土台（M2-3）

Free / Pro のプランを `user_subscriptions` テーブル（行が無ければ Free）に持ち、変更を `user_plan_changes` テーブルに残す。「このユーザーは何ができるか」と上限の数を `@repo/domain` の 1 か所（`PLANS`・`PLAN_LIMITS`・`resolvePlan`・`getEntitlements`）で決め、`GET /api/user/plan` でプラン・期限・できること・今日の新しい問題の使った数と上限を返す。開発者はコマンド `user:set-plan` でプランを切り替え、seed で bob を Pro にする。仕様は [README の「プラン」](../README.md#プラン)、設計は [README の「プランの土台」](../README.md#プランの土台)。

上限の強制（403）・`forbiddenError` の `details`・上限の案内は M5-1・M5-2、鍵のマスは M5-4、プランの画面は M5-5 で作る。この step はユーザーに見える変化が無い（api と DB だけ）。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
- [依存](#依存)
- [ER 図](#er-図)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・ファイル

### API

| メソッド / パス | 認証 | 概要 |
| --- | --- | --- |
| `GET /api/user/plan` | 必須 | 今のプラン・期限・できること・今日の新しい問題の使った数と上限 |

### コマンド

| コマンド | 概要 |
| --- | --- |
| `pnpm --filter @repo/db user:set-plan --email <email> --plan <free\|pro> [--until <日時>] [--note <メモ>]` | プランを切り替え、履歴を 1 行足す |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/plan.ts`（新規） | `PLANS`・`PLAN_SOURCES`・`PLAN_LIMITS` |
| `packages/domain/src/types/plan.ts`（新規） | `Plan`・`PlanSource`・`UserSubscription`・`ResolvedPlan`・`Entitlements` |
| `packages/domain/src/rules/plan.ts`（新規） | `isPlan`・`isPlanAtLeast`・`resolvePlan`・`getEntitlements` |
| `packages/domain/src/index.ts` | 上の export（ファイル名の順） |
| `packages/db/src/drizzle/schema/user-subscription.ts`（新規） | `user_subscriptions` テーブル |
| `packages/db/src/drizzle/schema/user-plan-change.ts`（新規） | `user_plan_changes` テーブル |
| `packages/db/src/drizzle/schema/index.ts` | 2 つの export（ファイル名の順） |
| `packages/db/drizzle/migrations/<日時>_add_user_plans/` | migration（`db:generate` で作る） |
| `packages/db/drizzle/set-user-plan.ts`（新規）・`packages/db/package.json` | `user:set-plan` |
| `packages/db/drizzle/seed.ts` | bob を Pro にする |
| `packages/schema/src/api-schema/plan.ts`（新規）・`index.ts` | `planSchema`・`getUserPlanResponseSchema` |
| `apps/api/src/env.ts` | `PLAN_PROMO_PRO_UNTIL`（任意） |
| `apps/api/src/repository/user-subscription-repository.ts`（新規）・`drizzle/user-subscription-repository.ts`（新規）・各 `index.ts` | `UserSubscriptionRepository` |
| `apps/api/src/repository/reading-attempt-repository.ts`・`drizzle/reading-attempt-repository.ts` | `countNewPassagesStartedOn` |
| `apps/api/src/service/plan-service.ts`（新規）・`service/index.ts` | `getUserPlan` |
| `apps/api/src/controller/user/get-plan.ts`（新規） | `UserGetPlanController` |
| `apps/api/src/routes/user-router.ts` | `GET /plan` |
| `apps/api/src/index.ts` | DI |
| `apps/api/test/controller/user-owned-data.ts`・`test/repository/user-delete-cascade.test.ts` | 新しい 2 つのテーブル |
| テスト | 下の [動作確認](#動作確認) |

## リクエスト / レスポンス

### `GET /api/user/plan`

リクエストは無し（`Authorization` だけ）。

レスポンス（200。alice が Free で、今日 1 問だけ新しい問題を始めた）：

```json
{
  "ends_at": null,
  "entitlements": {
    "can_change_playback_rate": false,
    "can_see_detailed_analytics": false,
    "daily_new_passage_limit": 2,
    "should_show_ads": true,
    "vocabulary_card_limit": 200,
    "vocabulary_daily_review_limit": 20
  },
  "plan": "free",
  "usage": {
    "daily_new_passages": { "limit": 2, "used": 1 }
  }
}
```

レスポンス（200。bob が期限なしの Pro）：

```json
{
  "ends_at": null,
  "entitlements": {
    "can_change_playback_rate": true,
    "can_see_detailed_analytics": true,
    "daily_new_passage_limit": null,
    "should_show_ads": false,
    "vocabulary_card_limit": null,
    "vocabulary_daily_review_limit": null
  },
  "plan": "pro",
  "usage": {
    "daily_new_passages": { "limit": null, "used": 3 }
  }
}
```

| 項目 | 意味 |
| --- | --- |
| `plan` | 今のプラン（`PLANS`）。期限を過ぎた行・行が無い → `free` |
| `ends_at` | Pro が終わる時刻（ISO 8601）。期限なし・Free は null |
| `entitlements` | できることと上限。上限の `null` は無制限 |
| `usage.daily_new_passages` | 今日（ユーザーのタイムゾーン）始めた新しい問題の数と上限。Pro も `used` は数える（上限の案内を出さないだけ） |

| ステータス | 条件 |
| --- | --- |
| 200 | 成功 |
| 401 | トークンが無い・ユーザーが無い（削除済み） |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| この設計書（M0-3） | プランの値・テーブル | 前提 |
| step1・step2（M2-1・M2-2） | なし | 依存しない。**migration の順**：step2 の PR のマージの後に、この step の PR を開く（[README の「2 名の分担と migration の順番」](../README.md#2-名の分担と-migration-の順番)） |
| 既存の `reading_attempts` テーブル | `started_at` カラム・`passage_id` カラム | 今日の新しい問題を数える |

## ER 図

```mermaid
erDiagram
    users ||--o| user_subscriptions : "今のプラン。行が無ければ Free"
    users ||--o{ user_plan_changes : "変更の履歴（追記だけ）"
    users ||--o{ reading_attempts : "挑戦（既存）"

    user_subscriptions {
        serial id PK
        timestamp ends_at "NULL は期限なし"
        text note "NULL 可"
        text plan "PLANS"
        text source "PLAN_SOURCES"
        timestamp starts_at
        integer user_id FK "一意。users、CASCADE"
        timestamp created_at
        timestamp updated_at
    }
    user_plan_changes {
        serial id PK
        timestamp changed_at
        text from_plan "PLANS"
        text reason "NULL 可"
        text source "PLAN_SOURCES"
        text to_plan "PLANS"
        integer user_id FK "users、CASCADE"
        timestamp created_at
        timestamp updated_at
    }
    reading_attempts {
        serial id PK
        integer passage_id FK
        timestamp started_at
        integer user_id FK
    }
```

| テーブル | 制約と索引 |
| --- | --- |
| `user_subscriptions` | `user_subscriptions_user_id_fkey`（CASCADE）、`user_subscriptions_user_id_key`（一意）、`user_subscriptions_plan_check`、`user_subscriptions_source_check`、`user_subscriptions_period_check`（`ends_at IS NULL OR ends_at > starts_at`） |
| `user_plan_changes` | `user_plan_changes_user_id_fkey`（CASCADE）、`user_plan_changes_user_id_changed_at_idx`、`user_plan_changes_from_plan_check`、`user_plan_changes_to_plan_check`、`user_plan_changes_source_check` |

## 処理フロー

```mermaid
sequenceDiagram
    actor C as クライアント（web）
    participant Ctl as UserGetPlanController
    participant S as plan-service.getUserPlan
    participant D as @repo/domain
    participant DB as Postgres

    C->>Ctl: GET /api/user/plan
    Ctl->>S: getUserPlan(userId, repo, { now, promoProUntil })
    S->>DB: users を読む（タイムゾーン）
    alt ユーザーが無い
        S-->>Ctl: err(401)
    end
    par
        S->>DB: user_subscriptions を読む（1 行）
    and
        S->>DB: 今日始めた新しい問題を数える（reading_attempts）
    end
    S->>D: resolvePlan({ now, promoProUntil, subscription })
    D-->>S: { endsAt, plan }
    S->>D: getEntitlements(plan)
    D-->>S: できることと上限
    S-->>Ctl: ok(UserPlanView)
    Ctl-->>C: 200
```

### 処理の流れ

1. `userRepository.findById` が null なら 401（「今日」を求めるのにタイムゾーンが要るため。`getUserStats` と同じ）
2. 今日 = `formatDateInTimeZone(deps.now, user.timezone)`
3. `userSubscriptionRepository.findByUserId` と `readingAttemptRepository.countNewPassagesStartedOn(userId, { date: today, timeZone })` を並べて取る
4. `resolvePlan` で今のプランと期限を決める（全員 Pro の期間 `promoProUntil` を含む）
5. `getEntitlements(plan)` でできることと上限を決め、`usage.daily_new_passages.limit` に `dailyNewPassageLimit` を入れる

## 設計方針

- **プランは `users` テーブルのカラムにせず、`user_subscriptions` テーブルに 1 ユーザー 1 行で持つ。Free は行を作らない**（D3。`User` 型とテストの fixture に波及させない。期限・決済の状態を後で足せる）
- **内部の値は `free` / `pro`**（D3・広告チームの要求）。CHECK と `z.enum` は `PLANS` から作る（F6）。画面に出す名前は M5-5 で決める
- **上限の値は Q7 で決まるまで、広告チームの推奨（新しい問題 1 日 2 問・単語カード 200 枚・復習 1 日 20 枚）を `PLAN_LIMITS` に仮に置く**。Q7 で決まったら `PLAN_LIMITS` の 1 か所だけを変える。api も web もこの定数から返る値で動く（web は数を書かない。R4・R5）
- **`can_change_playback_rate`（読み上げの拡張）は Q8 の推奨（Pro に移す）で Free を false にする**。M5-4 で使うまで、どの画面もこの値を見ない（今の読み上げは変えない）
- **全員 Pro の期間（Q9）は env の `PLAN_PROMO_PRO_UNTIL` で渡し、`resolvePlan` の引数にする**。ユーザーごとの行を作らない（期間が終わったときに行を消して回らなくて済む。R10）。未設定なら全員 Pro の期間は無い
- **`resolvePlan` は時刻を受ける純関数**。`ends_at` を過ぎた行は Free、`starts_at` より前の行も Free。全員 Pro の期間と手で付けた Pro が重なるときは、期限の遅い方（どちらかが期限なしなら期限なし）を `ends_at` にする
- **プランを access token（JWT）に入れない**。access token は最長 15 分失効させられず、切り替えがすぐに反映されないため。毎回 `user_subscriptions` テーブルを 1 行読む（一意の索引）
- **「今日の新しい問題」は広告チームの要求の [上限の数え方](../../../relaunch/ads/engineering-requirements.md#上限の数え方) のとおり**：`started_at` カラムをユーザーのタイムゾーンの日付にして今日の挑戦のうち、その問題に今日より前の挑戦が無いものを、問題の数（重複なし）で数える。`study_date` カラムは提出のときにしか入らないので使わない。同じ新しい問題を今日 2 回始めても 1 問。M2-3 は数えて返すだけで、止めるのは M5-1（同じメソッドを使う）
- **日付の変換は SQL の `AT TIME ZONE` でする**。`started_at` カラムはタイムゾーン無しの UTC なので、`(started_at AT TIME ZONE 'UTC') AT TIME ZONE {tz}` でユーザーの地域の時刻にしてから日付にする。夏時間のある地域でも正しい（`convertDateToStartInstant` は固定のずれしか扱えない）
- **履歴は Postgres に必ず残す**（R9。イベントは取りこぼしうる）。コマンドは `user_subscriptions` テーブルの更新と `user_plan_changes` テーブルの追記を 1 つのトランザクションで行う。`from_plan` は変える前の時刻での実際のプラン（期限切れの行なら `free`）
- **コマンドは `admin:create` と同じ形**（`packages/db/drizzle/` の tsx、`parseArgs`、`createDrizzleClient`、出力に email を出さない）。`--plan free` は行を消す。もともと Free なら何もせず、履歴も足さない。`--until` は `new Date()` で読める日時（日付だけなら UTC のその日の 0 時に終わる）で、今より後でなければ使い方を出して止める
- **seed は bob を Pro（期限なし、`note` は `seed`）にし、`user_plan_changes` テーブルにも free → pro の行を足す**。alice は Free のまま（dev ログインで両方を試せる）。何度流しても行が増えない（`user_subscriptions` テーブルに行があれば何もしない）
- **admin のユーザーの詳細にプランを出すのは M5-5**（ロードマップの M2-3 の範囲に無い）。`getUserStats` には足さない（admin とも共有のスキーマなので、M2-3 で変える理由が無い）
- **`UserSubscriptionRepository` は読むだけ**。書くのはコマンドと seed（`packages/db`）だけで、api に書く API は作らない（決済をつなぐ M5 以降で webhook から書く）

## 対応内容

### `packages/domain/src/const/plan.ts`（新規）

```ts
export const PLANS = ["free", "pro"] as const

export const PLAN_SOURCES = ["manual", "stripe"] as const

export const PLAN_LIMITS = {
  dailyNewPassages: 2,
  vocabularyCards: 200,
  vocabularyDailyReviews: 20,
} as const
```

### `packages/domain/src/types/plan.ts`（新規）

```ts
import type { PLAN_SOURCES, PLANS } from "../const/plan"

export type Plan = (typeof PLANS)[number]

export type PlanSource = (typeof PLAN_SOURCES)[number]

export type UserSubscription = {
  id: number
  endsAt: Date | null
  note: string | null
  plan: Plan
  source: PlanSource
  startsAt: Date
  userId: number
  createdAt: Date
  updatedAt: Date
}

export type ResolvedPlan = {
  endsAt: Date | null
  plan: Plan
}

export type Entitlements = {
  canChangePlaybackRate: boolean
  canSeeDetailedAnalytics: boolean
  dailyNewPassageLimit: number | null
  shouldShowAds: boolean
  vocabularyCardLimit: number | null
  vocabularyDailyReviewLimit: number | null
}
```

### `packages/domain/src/rules/plan.ts`（新規）

```ts
import { PLAN_LIMITS, PLANS } from "../const/plan"
import type { Entitlements, Plan, ResolvedPlan, UserSubscription } from "../types/plan"

const FREE_ENTITLEMENTS: Entitlements = {
  canChangePlaybackRate: false,
  canSeeDetailedAnalytics: false,
  dailyNewPassageLimit: PLAN_LIMITS.dailyNewPassages,
  shouldShowAds: true,
  vocabularyCardLimit: PLAN_LIMITS.vocabularyCards,
  vocabularyDailyReviewLimit: PLAN_LIMITS.vocabularyDailyReviews,
}

const PRO_ENTITLEMENTS: Entitlements = {
  canChangePlaybackRate: true,
  canSeeDetailedAnalytics: true,
  dailyNewPassageLimit: null,
  shouldShowAds: false,
  vocabularyCardLimit: null,
  vocabularyDailyReviewLimit: null,
}

export const isPlan = (value: string): value is Plan => (PLANS as readonly string[]).includes(value)

export const isPlanAtLeast = (plan: Plan, required: Plan): boolean => PLANS.indexOf(plan) >= PLANS.indexOf(required)

const isPeriodActive = (period: { endsAt: Date | null, startsAt: Date }, now: Date): boolean =>
  period.startsAt <= now && (period.endsAt === null || now < period.endsAt)

export const resolvePlan = ({
  now,
  promoProUntil,
  subscription,
}: {
  now: Date
  promoProUntil: Date | null
  subscription: UserSubscription | null
}): ResolvedPlan => {
  const proEnds: (Date | null)[] = []
  if (promoProUntil !== null && now < promoProUntil) proEnds.push(promoProUntil)
  if (subscription !== null && isPlanAtLeast(subscription.plan, "pro") && isPeriodActive(subscription, now)) {
    proEnds.push(subscription.endsAt)
  }

  if (proEnds.length === 0) return { endsAt: null, plan: "free" }
  if (proEnds.includes(null)) return { endsAt: null, plan: "pro" }
  const endTimes = proEnds.flatMap((endsAt) => (endsAt === null ? [] : [endsAt.getTime()]))
  return { endsAt: new Date(Math.max(...endTimes)), plan: "pro" }
}

export const getEntitlements = (plan: Plan): Entitlements => (plan === "pro" ? PRO_ENTITLEMENTS : FREE_ENTITLEMENTS)
```

### `packages/domain/src/index.ts`（足す）

ファイル名の順に、`./const/passage-segment` の後へ値、`./rules/passage-text` の後へ関数、`./types/passage-segment` の後へ型を足す。

```ts
export { PLAN_LIMITS, PLAN_SOURCES, PLANS } from "./const/plan"
```

```ts
export { getEntitlements, isPlan, isPlanAtLeast, resolvePlan } from "./rules/plan"
```

```ts
export type { Entitlements, Plan, PlanSource, ResolvedPlan, UserSubscription } from "./types/plan"
```

### `packages/db/src/drizzle/schema/user-subscription.ts`（新規）

```ts
import { sql } from "drizzle-orm"
import { check, foreignKey, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { PLAN_SOURCES, PLANS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

export const userSubscriptions = pgTable(
  "user_subscriptions",
  {
    id: serial("id").primaryKey(),
    endsAt: timestamp("ends_at", { mode: "date", precision: 3 }),
    note: text("note"),
    plan: text("plan", { enum: PLANS }).notNull(),
    source: text("source", { enum: PLAN_SOURCES }).notNull(),
    startsAt: timestamp("starts_at", { mode: "date", precision: 3 }).notNull(),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "user_subscriptions_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("user_subscriptions_user_id_key").on(table.userId),
    check("user_subscriptions_plan_check", sql`${table.plan} IN (${joinSqlValues(PLANS)})`),
    check("user_subscriptions_source_check", sql`${table.source} IN (${joinSqlValues(PLAN_SOURCES)})`),
    check("user_subscriptions_period_check", sql`${table.endsAt} IS NULL OR ${table.endsAt} > ${table.startsAt}`),
  ],
)
```

テーブルの上の説明（JSDoc）には「Free は行を作らない（行が無い = Free）」と「users の削除で cascade」を書く（`user-goal.ts` と同じ）。

### `packages/db/src/drizzle/schema/user-plan-change.ts`（新規）

```ts
import { sql } from "drizzle-orm"
import { check, foreignKey, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core"

import { PLAN_SOURCES, PLANS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

export const userPlanChanges = pgTable(
  "user_plan_changes",
  {
    id: serial("id").primaryKey(),
    changedAt: timestamp("changed_at", { mode: "date", precision: 3 }).notNull(),
    fromPlan: text("from_plan", { enum: PLANS }).notNull(),
    reason: text("reason"),
    source: text("source", { enum: PLAN_SOURCES }).notNull(),
    toPlan: text("to_plan", { enum: PLANS }).notNull(),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "user_plan_changes_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    index("user_plan_changes_user_id_changed_at_idx").on(table.userId, table.changedAt),
    check("user_plan_changes_from_plan_check", sql`${table.fromPlan} IN (${joinSqlValues(PLANS)})`),
    check("user_plan_changes_source_check", sql`${table.source} IN (${joinSqlValues(PLAN_SOURCES)})`),
    check("user_plan_changes_to_plan_check", sql`${table.toPlan} IN (${joinSqlValues(PLANS)})`),
  ],
)
```

テーブルの上の説明には「追記だけ。`user_subscriptions` テーブルは上書きなので、いつ Pro になり外れたかはここにしか残らない」を書く。

### `packages/db/src/drizzle/schema/index.ts`（足す）

```ts
export * from "./user"
export * from "./user-goal"
export * from "./user-plan-change"
export * from "./user-subscription"
export * from "./vocabulary-card"
```

### migration

```bash
pnpm --filter api db:generate --name=add_user_plans
pnpm --filter api db:migrate
```

生成された `migration.sql` に `CREATE TABLE "user_subscriptions"`・`"user_plan_changes"`、外部キー・一意の索引・CHECK が入っていることを確かめる。既存のテーブルは変えない（E5 の NOT NULL の移し替えは無い）。

### `packages/db/drizzle/set-user-plan.ts`（新規）

```ts
import { parseArgs } from "node:util"

import { eq } from "drizzle-orm"

import { isPlan, normalizeEmail, resolvePlan } from "@repo/domain"

import { createDrizzleClient } from "../src/drizzle/client"
import { userPlanChanges, users, userSubscriptions } from "../src/drizzle/schema"

const USAGE = "Usage: user:set-plan --email <email> --plan <free|pro> [--until <datetime>] [--note <text>]"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/

type SetUserPlanOutcome =
  | { fromPlan: string, status: "changed", toPlan: string, userId: number }
  | { status: "unchanged", userId: number }
  | { status: "user_not_found" }

const findErrorCode = (error: unknown): string | undefined => {
  if (!(error instanceof Error)) return undefined
  if ("code" in error && typeof error.code === "string") return error.code
  if ("cause" in error) return findErrorCode(error.cause)
  return undefined
}

const exitWithUsage = (): never => {
  console.error(USAGE)
  process.exit(1)
}

const main = async () => {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      note: { type: "string" },
      plan: { type: "string" },
      until: { type: "string" },
    },
  })
  if (!values.email || !EMAIL_PATTERN.test(values.email) || !values.plan || !isPlan(values.plan)) return exitWithUsage()
  const toPlan = values.plan
  const now = new Date()
  const endsAt = values.until === undefined ? null : new Date(values.until)
  if (endsAt !== null && (Number.isNaN(endsAt.getTime()) || endsAt <= now)) return exitWithUsage()
  if (toPlan === "free" && endsAt !== null) return exitWithUsage()
  const email = normalizeEmail(values.email)
  const note = values.note ?? null

  const db = createDrizzleClient()
  try {
    const outcome = await db.transaction(async (tx): Promise<SetUserPlanOutcome> => {
      const [user] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email))
      if (!user) return { status: "user_not_found" }

      const [current] = await tx.select().from(userSubscriptions).where(eq(userSubscriptions.userId, user.id)).for("update")
      const fromPlan = resolvePlan({ now, promoProUntil: null, subscription: current ?? null }).plan

      if (toPlan === "free") {
        if (!current) return { status: "unchanged", userId: user.id }
        await tx.delete(userSubscriptions).where(eq(userSubscriptions.userId, user.id))
      } else {
        const subscription = { endsAt, note, plan: toPlan, source: "manual" as const, startsAt: now }
        await tx
          .insert(userSubscriptions)
          .values({ ...subscription, userId: user.id })
          .onConflictDoUpdate({ set: { ...subscription, updatedAt: now }, target: userSubscriptions.userId })
      }

      await tx.insert(userPlanChanges).values({
        changedAt: now,
        fromPlan,
        reason: note,
        source: "manual",
        toPlan,
        userId: user.id,
      })
      return { fromPlan, status: "changed", toPlan, userId: user.id }
    })

    if (outcome.status === "user_not_found") {
      console.error("User not found")
      process.exitCode = 1
      return
    }
    console.log(outcome.status === "changed"
      ? `Changed plan (userId=${outcome.userId}, ${outcome.fromPlan} -> ${outcome.toPlan})`
      : `Plan unchanged (userId=${outcome.userId})`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((e: unknown) => {
  const code = findErrorCode(e)
  console.error(code ? `Failed to set plan (code=${code})` : "Failed to set plan")
  process.exit(1)
})
```

- ファイルの先頭の `/* eslint-disable no-console */` と、`main().catch` の中の「`e` の message を出さない理由」の説明は `create-admin.ts` と同じものを置く（出力に email を出さないため）
- `findErrorCode` は `create-admin.ts` と同じ関数。2 か所目になるので `packages/db/drizzle/find-error-code.ts` に移して両方から import する（同じものを 2 か所に書かない）

### `packages/db/package.json`（足す）

`scripts` の `typecheck` の後に足す。

```json
    "user:set-plan": "tsx drizzle/set-user-plan.ts"
```

### `packages/db/drizzle/seed.ts`

開発用のユーザーにプランを持たせ、Pro のユーザーに行を足す。

```ts
import type { Plan } from "@repo/domain"

import { createDrizzleClient } from "../src/drizzle/client"
import { admins, authAccounts, userPlanChanges, users, userSubscriptions } from "../src/drizzle/schema"
```

```ts
type DevUserSeed = {
  email: string
  name: string
  plan: Plan
}

const devUsers: DevUserSeed[] = [
  { email: "alice@dev.local", name: "Alice (dev)", plan: "free" },
  { email: "bob@dev.local", name: "Bob (dev)", plan: "pro" },
]

const SEED_PLAN_NOTE = "seed"

const seedDevPlan = async (userId: number, plan: Plan) => {
  if (plan === "free") return
  const now = new Date()
  const [created] = await db
    .insert(userSubscriptions)
    .values({ note: SEED_PLAN_NOTE, plan, source: "manual", startsAt: now, userId })
    .onConflictDoNothing({ target: userSubscriptions.userId })
    .returning({ id: userSubscriptions.id })
  if (!created) return
  await db.insert(userPlanChanges).values({
    changedAt: now,
    fromPlan: "free",
    reason: SEED_PLAN_NOTE,
    source: "manual",
    toPlan: plan,
    userId,
  })
}
```

`seedDevUsers` の中で、`authAccounts` の insert の後に `await seedDevPlan(user.id, devUser.plan)` を呼び、ログを `Seeded dev user: ${devUser.email} (id=${user.id}, plan=${devUser.plan})` にする。

### `packages/schema/src/api-schema/plan.ts`（新規）

```ts
import { z } from "zod"

import { PLANS } from "@repo/domain"

export const planSchema = z.enum(PLANS)

export type PlanResponse = z.infer<typeof planSchema>

export const getUserPlanResponseSchema = z.object({
  ends_at: z.string().nullable(),
  entitlements: z.object({
    can_change_playback_rate: z.boolean(),
    can_see_detailed_analytics: z.boolean(),
    daily_new_passage_limit: z.number().int().nullable(),
    should_show_ads: z.boolean(),
    vocabulary_card_limit: z.number().int().nullable(),
    vocabulary_daily_review_limit: z.number().int().nullable(),
  }),
  plan: planSchema,
  usage: z.object({
    daily_new_passages: z.object({
      limit: z.number().int().nullable(),
      used: z.number().int(),
    }),
  }),
})

export type GetUserPlanResponse = z.infer<typeof getUserPlanResponseSchema>
```

`packages/schema/src/api-schema/index.ts` の `export * from "./passage"` の後に `export * from "./plan"` を足す。既存の api-schema のファイルと同じく、「共通: プラン」「GET /api/user/plan - 今のプランとできること」のセクションの区切り（`// ===`）を置き、スキーマの上の `/** */` に「上限の null は無制限」と、`used` が Pro でも数えることを書く。

### `apps/api/src/env.ts`（足す）

`NODE_ENV` の後（キーの順）に足す。

```ts
  PLAN_PROMO_PRO_UNTIL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().datetime({ offset: true }).optional(),
  ),
```

説明（JSDoc）には「全員を Pro 相当にする期間の終わり（ISO 8601）。未設定なら全員 Pro の期間は無い。ユーザーごとの行は作らない」を書く。

### `apps/api/src/repository/user-subscription-repository.ts`（新規）

```ts
import type { UserSubscription } from "@repo/domain"

export interface UserSubscriptionRepository {
  findByUserId(userId: number): Promise<UserSubscription | null>
}
```

interface の説明（JSDoc）に「行が無ければ null（= Free）。書き込みは `packages/db` のコマンドと seed だけ」を書く。`src/repository/index.ts` の `./user-repository` の後に `export * from "./user-subscription-repository"` を足す。

### `apps/api/src/repository/drizzle/user-subscription-repository.ts`（新規）

```ts
import { DrizzleClient, eq, userSubscriptions } from "@repo/db"
import type { UserSubscription } from "@repo/domain"

import type { UserSubscriptionRepository } from "../user-subscription-repository"

type UserSubscriptionRow = typeof userSubscriptions.$inferSelect

export class DrizzleUserSubscriptionRepository implements UserSubscriptionRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByUserId(userId: number): Promise<UserSubscription | null> {
    const [row] = await this._db.select().from(userSubscriptions).where(eq(userSubscriptions.userId, userId))
    return row ? this._toDomainUserSubscription(row) : null
  }

  private _toDomainUserSubscription(row: UserSubscriptionRow): UserSubscription {
    return {
      id: row.id,
      endsAt: row.endsAt,
      note: row.note,
      plan: row.plan,
      source: row.source,
      startsAt: row.startsAt,
      userId: row.userId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}
```

`src/repository/drizzle/index.ts` の `./user-repository` の後に `export * from "./user-subscription-repository"` を足す。

### `apps/api/src/repository/reading-attempt-repository.ts`（足す）

`ReadingAttemptRepository` に足す（メソッドは名前の順）。

```ts
  countNewPassagesStartedOn(userId: number, day: { date: string, timeZone: string }, options?: ReadOptions): Promise<number>
```

説明（JSDoc）：「その日（`timeZone` での日付）に始めた挑戦のうち、その問題に前の日までの挑戦が無いものを、問題の数（重複なし）で数える。状態（挑戦中・提出済み・期限切れ）は問わない」。

### `apps/api/src/repository/drizzle/reading-attempt-repository.ts`（足す）

```ts
import { and, countDistinct, eq, notExists, sql } from "@repo/db"
```

```ts
const convertStartedAtToLocalDate = (startedAt: SQL | AnyColumn, timeZone: string): SQL =>
  sql`((${startedAt} AT TIME ZONE 'UTC') AT TIME ZONE ${timeZone})::date`
```

```ts
  public async countNewPassagesStartedOn(
    userId: number,
    day: { date: string, timeZone: string },
    options?: ReadOptions,
  ): Promise<number> {
    const [row] = await this._resolveReader(options)
      .select({ count: countDistinct(readingAttempts.passageId) })
      .from(readingAttempts)
      .where(and(
        eq(readingAttempts.userId, userId),
        sql`${convertStartedAtToLocalDate(readingAttempts.startedAt, day.timeZone)} = ${day.date}`,
        notExists(sql`
          SELECT 1 FROM ${readingAttempts} AS previous_attempts
          WHERE previous_attempts.user_id = ${readingAttempts.userId}
            AND previous_attempts.passage_id = ${readingAttempts.passageId}
            AND ${convertStartedAtToLocalDate(sql.raw("previous_attempts.started_at"), day.timeZone)} < ${day.date}
        `),
      ))
    return row?.count ?? 0
  }
```

- `SQL` 型は `@repo/db` の `export type { SQL }`、`AnyColumn` が `@repo/db` から取れなければ引数を `SQL` だけにし、呼び出し側で `sql\`${readingAttempts.startedAt}\`` を渡す（drizzle-orm を api から直接 import しない）
- 副問い合わせは `reading_attempts_user_id_passage_id_idx` を使う。実行計画（`EXPLAIN`）を PR に載せる

### `apps/api/src/service/plan-service.ts`（新規）

```ts
import { type Entitlements, getEntitlements, type Plan, resolvePlan } from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"

import { formatDateInTimeZone } from "../lib/time-zone"
import type { ReadingAttemptRepository, UserRepository, UserSubscriptionRepository } from "../repository"

export type UserPlanView = {
  endsAt: Date | null
  entitlements: Entitlements
  plan: Plan
  usage: {
    dailyNewPassages: { limit: number | null, used: number }
  }
}

type PlanRepo = {
  readingAttemptRepository: ReadingAttemptRepository
  userRepository: UserRepository
  userSubscriptionRepository: UserSubscriptionRepository
}

export const getUserPlan = async (
  userId: number,
  repo: PlanRepo,
  deps: { now: Date, promoProUntil: Date | null },
): Promise<Result<UserPlanView>> => {
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))

  const today = formatDateInTimeZone(deps.now, user.timezone)
  const [subscription, usedToday] = await Promise.all([
    repo.userSubscriptionRepository.findByUserId(userId),
    repo.readingAttemptRepository.countNewPassagesStartedOn(userId, { date: today, timeZone: user.timezone }),
  ])

  const resolved = resolvePlan({ now: deps.now, promoProUntil: deps.promoProUntil, subscription })
  const entitlements = getEntitlements(resolved.plan)
  return ok({
    endsAt: resolved.endsAt,
    entitlements,
    plan: resolved.plan,
    usage: { dailyNewPassages: { limit: entitlements.dailyNewPassageLimit, used: usedToday } },
  })
}
```

`src/service/index.ts` の `export * as passage from "./passage-service"` の後に `export * as plan from "./plan-service"` を足す。

### `apps/api/src/controller/user/get-plan.ts`（新規）

```ts
import { Response } from "express"

import { getUserPlanResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { ReadingAttemptRepository, UserRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"

export class UserGetPlanController {
  constructor(
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _promoProUntil: Date | null,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const result = await service.plan.getUserPlan(
      req.userId!,
      {
        readingAttemptRepository: this._readingAttemptRepository,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
      },
      { now: new Date(), promoProUntil: this._promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const plan = result.value
    const response = parseResponse(getUserPlanResponseSchema, {
      ends_at: plan.endsAt === null ? null : plan.endsAt.toISOString(),
      entitlements: {
        can_change_playback_rate: plan.entitlements.canChangePlaybackRate,
        can_see_detailed_analytics: plan.entitlements.canSeeDetailedAnalytics,
        daily_new_passage_limit: plan.entitlements.dailyNewPassageLimit,
        should_show_ads: plan.entitlements.shouldShowAds,
        vocabulary_card_limit: plan.entitlements.vocabularyCardLimit,
        vocabulary_daily_review_limit: plan.entitlements.vocabularyDailyReviewLimit,
      },
      plan: plan.plan,
      usage: {
        daily_new_passages: {
          limit: plan.usage.dailyNewPassages.limit,
          used: plan.usage.dailyNewPassages.used,
        },
      },
    })
    return res.status(200).json(response)
  }
}
```

### `apps/api/src/routes/user-router.ts`（足す）

```ts
import { UserGetPlanController } from "../controller/user/get-plan"
```

```ts
type UserRouterControllers = {
  attempts?: UserAttemptsController
  calendar?: UserCalendarController
  delete?: UserDeleteController
  get?: UserGetController
  getGoal?: UserGetGoalController
  getPlan?: UserGetPlanController
  getReminder?: UserGetReminderController
  putGoal?: UserPutGoalController
  putReminder?: UserPutReminderController
  stats?: UserStatsController
  update?: UserUpdateController
}
```

`putGoal` の登録の後に足す。

```ts
  if (controllers.getPlan) {
    const controller = controllers.getPlan
    router.get("/plan", async (req, res) => controller.execute(req, res))
  }
```

### `apps/api/src/index.ts`（DI）

```ts
const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(db)
```

```ts
const planPromoProUntil = env.PLAN_PROMO_PRO_UNTIL === undefined ? null : new Date(env.PLAN_PROMO_PRO_UNTIL)

const userGetPlanController = new UserGetPlanController(
  readingAttemptRepository,
  userRepository,
  userSubscriptionRepository,
  planPromoProUntil,
)
```

`userRouter({ ... })` に `getPlan: userGetPlanController,` を `getGoal` の後に足す。

## 動作確認

### テスト

#### `packages/domain/test/rules/plan.test.ts`（新規）

```ts
import type { UserSubscription } from "../../src/types/plan"
import { getEntitlements, isPlan, isPlanAtLeast, resolvePlan } from "../../src/rules/plan"

const NOW = new Date("2026-12-10T03:00:00.000Z")

const buildSubscription = (overrides: Partial<UserSubscription> = {}): UserSubscription => ({
  id: 1,
  endsAt: null,
  note: null,
  plan: "pro",
  source: "manual",
  startsAt: new Date("2026-12-01T00:00:00.000Z"),
  userId: 7,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  ...overrides,
})

describe("resolvePlan", () => {
  describe("正常系", () => {
    it("行が無く全員 Pro の期間も無ければ Free", () => {
      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription: null })).toEqual({ endsAt: null, plan: "free" })
    })

    it("期限なしの Pro の行があれば、期限なしの Pro", () => {
      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription: buildSubscription() })).toEqual({ endsAt: null, plan: "pro" })
    })

    it("期限の前の Pro の行なら、その期限までの Pro", () => {
      const endsAt = new Date("2026-12-31T00:00:00.000Z")
      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription: buildSubscription({ endsAt }) })).toEqual({ endsAt, plan: "pro" })
    })

    it("全員 Pro の期間の中なら、行が無くても期間の終わりまで Pro", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      expect(resolvePlan({ now: NOW, promoProUntil, subscription: null })).toEqual({ endsAt: promoProUntil, plan: "pro" })
    })

    it("全員 Pro の期間と期限つきの Pro が重なれば、期限の遅い方まで", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      const subscription = buildSubscription({ endsAt: new Date("2027-03-31T00:00:00.000Z") })
      expect(resolvePlan({ now: NOW, promoProUntil, subscription }).endsAt).toEqual(new Date("2027-03-31T00:00:00.000Z"))
    })

    it("全員 Pro の期間と期限なしの Pro が重なれば、期限なし", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      expect(resolvePlan({ now: NOW, promoProUntil, subscription: buildSubscription() })).toEqual({ endsAt: null, plan: "pro" })
    })
  })

  describe("異常系", () => {
    it("期限を過ぎた行は Free", () => {
      const subscription = buildSubscription({ endsAt: new Date("2026-12-10T02:59:59.999Z") })
      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it("期限ちょうどの時刻は Free", () => {
      const subscription = buildSubscription({ endsAt: NOW })
      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it("始まる前の行は Free", () => {
      const subscription = buildSubscription({ startsAt: new Date("2026-12-10T03:00:00.001Z") })
      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it("全員 Pro の期間が終わった後は、行が無ければ Free", () => {
      expect(resolvePlan({ now: NOW, promoProUntil: NOW, subscription: null }).plan).toBe("free")
    })
  })
})

describe("getEntitlements", () => {
  describe("正常系", () => {
    it("Free は上限があり広告を出す", () => {
      expect(getEntitlements("free")).toEqual({
        canChangePlaybackRate: false,
        canSeeDetailedAnalytics: false,
        dailyNewPassageLimit: 2,
        shouldShowAds: true,
        vocabularyCardLimit: 200,
        vocabularyDailyReviewLimit: 20,
      })
    })

    it("Pro は上限が無く広告を出さない", () => {
      expect(getEntitlements("pro")).toEqual({
        canChangePlaybackRate: true,
        canSeeDetailedAnalytics: true,
        dailyNewPassageLimit: null,
        shouldShowAds: false,
        vocabularyCardLimit: null,
        vocabularyDailyReviewLimit: null,
      })
    })
  })
})

describe("isPlanAtLeast", () => {
  describe("正常系", () => {
    it.each([
      ["free", "free", true],
      ["pro", "free", true],
      ["pro", "pro", true],
      ["free", "pro", false],
    ] as const)("%s は %s 以上か: %s", (plan, required, expected) => {
      expect(isPlanAtLeast(plan, required)).toBe(expected)
    })
  })
})

describe("isPlan", () => {
  describe("正常系", () => {
    it("PLANS の値なら true", () => {
      expect(isPlan("free")).toBe(true)
      expect(isPlan("pro")).toBe(true)
    })
  })

  describe("異常系", () => {
    it("ほかの値は false", () => {
      expect(isPlan("premium")).toBe(false)
      expect(isPlan("")).toBe(false)
    })
  })
})
```

期待値の `2`・`200`・`20` は `PLAN_LIMITS` を import して書いてもよい（Q7 で値を変えたときにテストが追従する）。

#### `apps/api/test/repository/user-subscription-repository.test.ts`（新規）

```ts
import { userSubscriptions } from "@repo/db"

import { DrizzleUserSubscriptionRepository } from "../../src/repository/drizzle/user-subscription-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("UserSubscriptionRepository", () => {
  describe("findByUserId", () => {
    describe("正常系", () => {
      it("そのユーザーの行を返す", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        const startsAt = new Date("2026-12-01T00:00:00.000Z")
        await testDb.insert(userSubscriptions).values([
          { endsAt: new Date("2027-01-31T00:00:00.000Z"), note: "テスター", plan: "pro", source: "manual", startsAt, userId: user.id },
          { plan: "pro", source: "manual", startsAt, userId: other.id },
        ])

        const subscription = await userSubscriptionRepository.findByUserId(user.id)

        expect(subscription).toEqual(expect.objectContaining({
          endsAt: new Date("2027-01-31T00:00:00.000Z"),
          note: "テスター",
          plan: "pro",
          source: "manual",
          startsAt,
          userId: user.id,
        }))
      })
    })

    describe("異常系", () => {
      it("行が無ければ null", async () => {
        const user = await insertAttemptUser()

        expect(await userSubscriptionRepository.findByUserId(user.id)).toBeNull()
      })

      it("期限が始まりより前の行は CHECK で入らない", async () => {
        const user = await insertAttemptUser()

        await expect(testDb.insert(userSubscriptions).values({
          endsAt: new Date("2026-11-30T00:00:00.000Z"),
          plan: "pro",
          source: "manual",
          startsAt: new Date("2026-12-01T00:00:00.000Z"),
          userId: user.id,
        })).rejects.toThrow()
      })
    })
  })
})
```

`cleanupTestData`（`test/controller/setup.ts`）は DB のテーブルの一覧を読んで全部を TRUNCATE するので、新しいテーブルを足す必要は無い。

#### `apps/api/test/repository/reading-attempt-repository.test.ts`（足す）

```ts
describe("countNewPassagesStartedOn", () => {
  const TOKYO_DAY = { date: "2026-10-15", timeZone: "Asia/Tokyo" }

  describe("正常系", () => {
    it("その日に始めた、前の日までに挑戦の無い問題を数える", async () => {
      const user = await insertAttemptUser()
      const fresh = await insertGeneratedPassage({ status: "published" })
      const solvedBefore = await insertGeneratedPassage({ status: "published" })
      await insertReadingAttempt(fresh.passage.id, { startedAt: new Date("2026-10-15T01:00:00.000Z"), userId: user.id })
      await insertReadingAttempt(solvedBefore.passage.id, { startedAt: new Date("2026-10-14T01:00:00.000Z"), userId: user.id })
      await insertReadingAttempt(solvedBefore.passage.id, { startedAt: new Date("2026-10-15T02:00:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_DAY)).toBe(1)
    })

    it("同じ新しい問題をその日に 2 回始めても 1 問", async () => {
      const user = await insertAttemptUser()
      const fresh = await insertGeneratedPassage({ status: "published" })
      await insertReadingAttempt(fresh.passage.id, { startedAt: new Date("2026-10-15T01:00:00.000Z"), status: "expired", userId: user.id })
      await insertReadingAttempt(fresh.passage.id, { startedAt: new Date("2026-10-15T05:00:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_DAY)).toBe(1)
    })

    it("日付はユーザーのタイムゾーンで決める（UTC の 10-14 15:30 は東京の 10-15 00:30）", async () => {
      const user = await insertAttemptUser()
      const fresh = await insertGeneratedPassage({ status: "published" })
      await insertReadingAttempt(fresh.passage.id, { startedAt: new Date("2026-10-14T15:30:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_DAY)).toBe(1)
      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { date: "2026-10-14", timeZone: "UTC" })).toBe(1)
      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { date: "2026-10-14", timeZone: "Asia/Tokyo" })).toBe(0)
    })
  })

  describe("異常系", () => {
    it("ほかのユーザーの挑戦は数えない", async () => {
      const user = await insertAttemptUser()
      const other = await insertAttemptUser()
      const fresh = await insertGeneratedPassage({ status: "published" })
      await insertReadingAttempt(fresh.passage.id, { startedAt: new Date("2026-10-15T01:00:00.000Z"), userId: other.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_DAY)).toBe(0)
    })

    it("その日に始めた挑戦が無ければ 0", async () => {
      const user = await insertAttemptUser()

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_DAY)).toBe(0)
    })
  })
})
```

同じ問題に挑戦中の行は 1 つまで（`reading_attempts_user_id_passage_id_in_progress_key`）なので、同じ問題の 2 つ目の挑戦は 1 つ目を `expired` にして入れる。

#### `apps/api/test/service/plan-service/fixtures.ts`・`getUserPlan.test.ts`（新規）

`fixtures.ts` は `learning-record-service/fixtures.ts` と同じ形（`FIXED_NOW`・`USER`・`createMockUserRepository`）に、`createMockUserSubscriptionRepository`（既定は `findByUserId` が null）と `createMockReadingAttemptRepository`（`countNewPassagesStartedOn` だけ既定 0）を足す。

```ts
import { getUserPlan } from "../../../src/service/plan-service"

import {
  buildUserSubscription,
  createMockReadingAttemptRepository,
  createMockUserRepository,
  createMockUserSubscriptionRepository,
  FIXED_NOW,
  USER,
} from "./fixtures"

const setup = () => ({
  readingAttemptRepository: createMockReadingAttemptRepository(),
  userRepository: createMockUserRepository(),
  userSubscriptionRepository: createMockUserSubscriptionRepository(),
})

describe("getUserPlan", () => {
  describe("正常系", () => {
    it("行が無ければ Free で、今日の新しい問題を上限と一緒に返す", async () => {
      const repo = setup()
      repo.readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(1)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value).toEqual(expect.objectContaining({
        endsAt: null,
        plan: "free",
        usage: { dailyNewPassages: { limit: 2, used: 1 } },
      }))
      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(USER.id, {
        date: "2026-10-11",
        timeZone: "Asia/Tokyo",
      })
    })

    it("Pro の行があれば Pro で、上限は null", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription())
      repo.readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(3)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.plan).toBe("pro")
      expect(result.ok && result.value.usage.dailyNewPassages).toEqual({ limit: null, used: 3 })
    })

    it("全員 Pro の期間の中なら、行が無くても Pro で期間の終わりを返す", async () => {
      const repo = setup()
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil })

      expect(result.ok && result.value).toEqual(expect.objectContaining({ endsAt: promoProUntil, plan: "pro" }))
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.statusCode).toBe(401)
      expect(repo.userSubscriptionRepository.findByUserId).not.toHaveBeenCalled()
    })

    it("期限を過ぎた行は Free", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt: new Date("2026-10-01T00:00:00.000Z") }))

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.plan).toBe("free")
    })
  })
})
```

`FIXED_NOW` は `2026-10-10T15:30:00.000Z`（東京の 2026-10-11）。`result.error` の HTTP ステータスの項目名は `@repo/errors` の `ApiError` に合わせる。

#### `apps/api/test/controller/user/get-plan.test.ts`（新規）

`get-goal.test.ts` と同じ形で、`userRouter({ getPlan: new UserGetPlanController(new DrizzleReadingAttemptRepository(testDb), new DrizzleUserRepository(testDb), new DrizzleUserSubscriptionRepository(testDb), null) })` を `/api/user` に付ける。

| describe | ケース |
| --- | --- |
| 正常系 | 行が無いユーザーは `plan: "free"`・上限 2・`ends_at: null` の全項目（`toEqual` で JSON 全体） |
| 正常系 | `user_subscriptions` テーブルに期限つきの Pro の行を入れたユーザーは `plan: "pro"`・`ends_at` が ISO 8601 |
| 正常系 | 今日始めた新しい問題が `usage.daily_new_passages.used` に入る（`started_at` を今の時刻で入れる） |
| 異常系 | トークンが無ければ 401 |

#### `apps/api/test/controller/user-owned-data.ts`・`test/repository/user-delete-cascade.test.ts`

`USER_OWNED_TABLES` の末尾に 2 つ足す（`userPlanChanges`・`userSubscriptions` を `@repo/db` から import に足す）。

```ts
  {
    countRows: async (userId) => testDb.$count(userSubscriptions, eq(userSubscriptions.userId, userId)),
    seed: async (userId) => {
      await testDb.insert(userSubscriptions).values({
        note: "テスター",
        plan: "pro",
        source: "manual",
        startsAt: new Date("2026-12-01T00:00:00.000Z"),
        userId,
      })
    },
    tableName: "user_subscriptions",
  },
  {
    countRows: async (userId) => testDb.$count(userPlanChanges, eq(userPlanChanges.userId, userId)),
    seed: async (userId) => {
      await testDb.insert(userPlanChanges).values({
        changedAt: new Date("2026-12-01T00:00:00.000Z"),
        fromPlan: "free",
        reason: "テスター",
        source: "manual",
        toPlan: "pro",
        userId,
      })
    },
    tableName: "user_plan_changes",
  },
```

cascade のテストの期待の一覧に `"user_plan_changes"`・`"user_subscriptions"` を名前の順（`"user_goals"` の後）に足す。step2 の `learning_path_completions` が先にマージされていれば、それも入った一覧に足す。

### コマンド

```bash
pnpm lint:fix
pnpm --filter @repo/domain test
pnpm --filter api db:generate --name=add_user_plans
pnpm --filter api db:migrate
pnpm --filter api test
pnpm typecheck
```

migration は空の DB（`pnpm --filter api db:migrate` を新しい DB に）と、seed 済みの dev DB の両方で流し、結果を PR に載せる（E5）。

### D3 のシナリオ

`GET /api/user/plan` は web からまだ呼ばないので、dev ログインのトークンを取って curl で確かめる（`/api/dev/login?as=alice` の後、ブラウザの cookie の access token か、api の dev ログインの JSON の `access_token`）。

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（Free） | alice（seed のまま） | `curl -H "Authorization: Bearer $TOKEN" localhost:8080/api/user/plan` | `plan: "free"`、`daily_new_passage_limit: 2`、`should_show_ads: true` |
| 正常（Pro の seed） | bob（seed のまま） | 同上 | `plan: "pro"`、上限がすべて null、`ends_at: null` |
| 正常（コマンドで Pro） | alice | `pnpm --filter @repo/db user:set-plan --email alice@dev.local --plan pro --note テスター` → GET | `plan: "pro"`。`user_plan_changes` テーブルに free → pro の 1 行 |
| 正常（Free に戻す） | alice（上の続き） | `user:set-plan --email alice@dev.local --plan free` → GET | `plan: "free"`。`SELECT count(*) FROM user_plan_changes WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')` が 2 |
| 境界（期限つき） | alice | `user:set-plan --email alice@dev.local --plan pro --until 2027-01-31` → GET | `plan: "pro"`、`ends_at: "2027-01-31T00:00:00.000Z"` |
| 境界（期限切れ） | alice（上の続き） | `UPDATE user_subscriptions SET starts_at = now() - interval '2 day', ends_at = now() - interval '1 day' WHERE user_id = ...` → GET | `plan: "free"`（行は残っている） |
| 境界（全員 Pro の期間） | alice（行を消した後） | api を `PLAN_PROMO_PRO_UNTIL=2027-01-31T00:00:00+09:00 pnpm --filter api dev` で起動 → GET | `plan: "pro"`、`ends_at` が期間の終わり |
| 境界（今日の新しい問題） | alice | 新しい問題を 1 問開始 → GET。同じ問題をもう一度開いて再開 → GET | どちらも `used: 1` |
| 境界（日付の境目） | alice（`timezone` を `Asia/Tokyo`） | 東京の 0 時をまたぐ前後で新しい問題を開始（または `started_at` を UPDATE で前日の 23:59 にする）→ GET | 前日の挑戦は今日の `used` に入らない |
| エラー | トークン無し | `curl localhost:8080/api/user/plan` | 401 |
| エラー（コマンド） | ― | `user:set-plan --email nobody@dev.local --plan pro`・`--plan premium`・`--until 2020-01-01` | 「User not found」で終了コード 1、使い方を出して終了コード 1 |

データの戻し方：`pnpm --filter @repo/db user:set-plan --email alice@dev.local --plan free` でプランを戻す。履歴の行は残してよい（追記だけのテーブル）。消すなら `DELETE FROM user_plan_changes WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')`。`started_at` を動かした挑戦は、動かす前に `id` と値を控えて戻す。bob の Pro は `pnpm --filter @repo/db db:seed` で何度流しても 1 行のまま。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| `resolvePlan` の期限切れ・期限なし・全員 Pro の期間のテスト（ロードマップ） | `packages/domain/test/rules/plan.test.ts` |
| コマンドで alice を Pro にし、`GET /api/user/plan` が `pro` を返す。Free に戻すと履歴の行が 2 行になる（ロードマップ） | D3 の「コマンドで Pro」「Free に戻す」の結果を PR に載せる |
| ★ `@repo/domain` に足した純関数の全部の分岐にテストがある（E3） | `plan.test.ts`（`resolvePlan` の期限ちょうど・始まる前を含む） |
| ★ 今日の新しい問題の数え方のテスト（タイムゾーンの日付の境目・解いたことのある問題・同じ問題の再開）（E3） | `reading-attempt-repository.test.ts` |
| ★ migration が空の DB と seed 済みの DB の両方で流れる（E5） | 流した結果を PR に載せる |
| ★ 既存の API のレスポンスを変えていない。mobile の型チェックが通る（B7） | `pnpm typecheck` |
| ★ アカウントの削除で 2 つのテーブルの行も消える | `user-delete-cascade.test.ts`・`test/controller/user/delete.test.ts` |
| ★ seed を 2 回流しても bob の行が増えない | `pnpm --filter @repo/db db:seed` を 2 回流し、`user_subscriptions`・`user_plan_changes` の行数を PR に載せる |

## 次の step での利用

- **M5-1（Free の 1 日の上限）**: `startAttempt` で `getUserPlan`（または `resolvePlan` と `countNewPassagesStartedOn`）を使い、`dailyNewPassageLimit` に達していたら 403。`forbiddenError` の `details`・`PLAN_LIMIT_ERROR_CODES`・`plan_limit_reached` はそこで足す
- **M5-2（上限の案内）**: web の `features/plan/get-plan.ts`（`cache()`）で `GET /api/user/plan` を取り、`usage.daily_new_passages` で残りの数を出す
- **M5-3（単語帳の上限）**: `vocabularyCardLimit`・`vocabularyDailyReviewLimit` を使う
- **M5-4（Pro の範囲の鍵）**: `isPlanAtLeast(plan, unit.requiredPlan)` で鍵のユニットのキーの集合を作り、step2 の `resolvePathProgress` の `lockedUnitKeys` に渡す。`canChangePlaybackRate` を Q8 の決定で使う
- **M5-5（プランの画面）**: `plan`・`ends_at`・`entitlements` で比較表と今のプランを出す。admin のユーザーの詳細にプランを足す
- **M5-6（広告枠）**: `shouldShowAds` で枠を描くか決める
- **決済をつなぐとき**: `user_subscriptions` テーブルに `status`・`stripe_subscription_id`・`cancel_at_period_end` を足し、`resolvePlan` に状態を渡す（[広告チームの要求の「Stripe をつなぐときに足すもの」](../../../relaunch/ads/engineering-requirements.md#stripe-をつなぐときに足すもの)）
