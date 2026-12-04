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
| `pnpm --filter @repo/db user:set-plan --email <email> --plan <free\|pro> [--until <時差の付いた日時>] [--note <メモ>]` | プランか期限を切り替え、履歴を 1 行足す（どちらも変わらなければ何もしない） |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/plan.ts`（新規） | `PLANS`・`PLAN_SOURCES`・`PLAN_LIMITS` |
| `packages/domain/src/types/plan.ts`（新規） | `Plan`・`PlanSource`・`UserSubscription`・`ResolvedPlan`・`Entitlements` |
| `packages/domain/src/rules/plan.ts`（新規） | `isPlan`・`isPlanAtLeast`・`isSamePlanPeriod`・`resolvePlan`・`getEntitlements` |
| `packages/domain/src/index.ts` | 上の export（ファイル名の順） |
| `packages/db/src/drizzle/schema/user-subscription.ts`（新規） | `user_subscriptions` テーブル |
| `packages/db/src/drizzle/schema/user-plan-change.ts`（新規） | `user_plan_changes` テーブル |
| `packages/db/src/drizzle/schema/index.ts` | 2 つの export（ファイル名の順） |
| `packages/db/drizzle/migrations/<日時>_add_user_plans/` | migration（`db:generate` で作る） |
| `packages/db/drizzle/set-user-plan.ts`（新規）・`set-user-plan-args.ts`（新規）・`set-user-plan-args.test.ts`（新規）・`packages/db/package.json`・`packages/db/README.md` | `user:set-plan`（引数の解釈を純関数に分け、`node:test` でテストする） |
| `packages/db/drizzle/plan-change.ts`（新規）・`plan-change.test.ts`（新規） | `decideUserPlanChange`（コマンドが行を消す・書く・そのままにするか、履歴を足すか。純関数にして `node:test` でテストする） |
| `packages/db/drizzle/command-failure.ts`（新規）・`email-pattern.ts`（新規）・`create-admin.ts` | 失敗の出力（error の message を出さない）とメールアドレスの形を、`admin:create` と共有する |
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
| `apps/api/test/schema/plan.test.ts`（新規） | `user_plan_changes_ends_at_check` |
| `apps/api/test/fixture/passage-repository-mock.ts` | `createMockReadingAttemptRepository` に `countNewPassagesStartedOn` |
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
    "can_follow_highlight": false,
    "can_play_by_paragraph": false,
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
    "can_follow_highlight": true,
    "can_play_by_paragraph": true,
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
        timestamp ends_at "変えた後の期限。NULL は期限なし"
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
| `user_plan_changes` | `user_plan_changes_user_id_fkey`（CASCADE）、`user_plan_changes_user_id_changed_at_idx`、`user_plan_changes_from_plan_check`、`user_plan_changes_to_plan_check`、`user_plan_changes_source_check`、`user_plan_changes_ends_at_check`（`to_plan <> 'free' OR ends_at IS NULL`。Free に期限は無い） |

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
2. `userSubscriptionRepository.findByUserId` と `readingAttemptRepository.countNewPassagesStartedOn(userId, { now: deps.now, timeZone: user.timezone })` を並べて取る（今日の日付と境目は Repository が Postgres で求める）
3. `resolvePlan` で今のプランと期限を決める（全員 Pro の期間 `promoProUntil` を含む）
4. `getEntitlements(plan)` でできることと上限を決め、`usage.daily_new_passages.limit` に `dailyNewPassageLimit` を入れる

## 設計方針

- **プランは `users` テーブルのカラムにせず、`user_subscriptions` テーブルに 1 ユーザー 1 行で持つ。Free は行を作らない**（D3。`User` 型とテストの fixture に波及させない。期限・決済の状態を後で足せる）
- **内部の値は `free` / `pro`**（D3・広告チームの要求）。CHECK と `z.enum` は `PLANS` から作る（F6）。画面に出す名前は M5-5 で決める
- **上限の値は O7（推奨どおり。新しい問題 1 日 2 問・単語カード 200 枚・単語の復習 1 日 20 枚。20 枚も O7 で承認された推奨の表に含まれる。D48 (2)）を `PLAN_LIMITS` に置く**。値を変えるときは `PLAN_LIMITS` の 1 か所だけを変える。api も web もこの定数から返る値で動く（web は数を書かない。R4・R5）
- **読み上げの 3 つ（速度・段落ごとの再生・ハイライトの追従）は、O8（Pro に移す）に 1 つずつ対応させて `can_change_playback_rate`・`can_play_by_paragraph`・`can_follow_highlight` に分け、Free を false にする**（D48。web の 3 つの操作の場所とそれぞれ対応させ、後で分け方を変えても名前を変えずに済む）。M5-4 で使うまで、どの画面もこの値を見ない（今の読み上げは変えない）
- **全員 Pro の期間（Q9）は env の `PLAN_PROMO_PRO_UNTIL` で渡し、`resolvePlan` の引数にする**。ユーザーごとの行を作らない（期間が終わったときに行を消して回らなくて済む。R10）。未設定なら全員 Pro の期間は無い
- **`resolvePlan` は時刻を受ける純関数**。`ends_at` を過ぎた行は Free、`starts_at` より前の行も Free。全員 Pro の期間と手で付けた Pro が重なるときは、期限の遅い方（どちらかが期限なしなら期限なし）を `ends_at` にする
- **プランを access token（JWT）に入れない**。access token は最長 15 分失効させられず、切り替えがすぐに反映されないため。毎回 `user_subscriptions` テーブルを 1 行読む（一意の索引）
- **「今日の新しい問題」は広告チームの要求の [上限の数え方](../../../relaunch/ads/engineering-requirements.md#上限の数え方) のとおり**：`started_at` カラムをユーザーのタイムゾーンの日付にして今日の挑戦のうち、その問題に今日より前の挑戦が無いものを、問題の数（重複なし）で数える。`study_date` カラムは提出のときにしか入らないので使わない。同じ新しい問題を今日 2 回始めても 1 問。M2-3 は数えて返すだけで、止めるのは M5-1（同じメソッドを使う）
- **今日の日付と境目は、Repository が Postgres の `AT TIME ZONE` で求める**。service は今の時刻（`now`）とユーザーのタイムゾーンを渡し、Repository が `now` をその地域の日付にし、その日の 0 時と次の日の 0 時を UTC の時刻（`started_at` カラムと同じタイムゾーン無しの UTC）にして、`started_at >= 始まり AND started_at < 次の始まり` で比べる。夏時間のある地域でも 1 日の長さがずれない（`convertDateToStartInstant` は固定のずれしか扱えない）。Postgres に渡すタイムゾーンは、Intl の正規の名前（`resolvedOptions().timeZone`）にそろえ、`+09:00` のようなオフセット（Node 22 以上の Intl が受け、`timezoneSchema` を通る）は `interval` にする。`timezoneSchema` は Intl が受ける名前を通すが、Postgres は Intl の別名を知らない（`AET`）か別の地域として読み（`IST` はイスラエル）、オフセットの文字列は POSIX の符号（西が正）で読むため
- **履歴は Postgres に必ず残す**（R9。イベントは取りこぼしうる）。コマンドは `user_subscriptions` テーブルの更新と `user_plan_changes` テーブルの追記を 1 つのトランザクションで行う。`from_plan` は変える前の時刻での実際のプラン（期限切れの行なら `free`）、`ends_at` は変えた後の期限（D48。同じプランでも期限が変わったとき（延長・更新）は 1 行足し、プランも期限も変わらないときは足さない。いつからいつまで何だったかを履歴だけで追えるようにする）。判定は `@repo/domain` の `isSamePlanPeriod`（決済をつなぐときの webhook も同じ規則を使う）
- **コマンドは `admin:create` と同じ形**（`packages/db/drizzle/` の tsx、`parseArgs`、`createDrizzleClient`、出力に email を出さない）。`--plan free` は行を消す（今のプランに効いていない期限切れ・まだ始まっていない行も消す）。今のプランと期限が変わらなければ履歴は足さない（もともと行が無ければ何もしない）。`--until` は時差の付いた日時だけを受け（例 `2027-01-31T23:59:59+09:00`。D54。日付だけは UTC の 0 時に終わって日本時間では 9 時に切れ、時差の無い日時は動かしたマシンのタイムゾーンで読まれるため）、今より後でなければ使い方を出して止める。`users` テーブルの `email` カラムは Google・GitHub が返した値のまま（大文字を含みうる）なので、`lower(email)` と小文字にそろえた引数を比べ、2 人当たれば止める
- **seed は bob を Pro（期限なし、`note` は `seed`）にし、`user_plan_changes` テーブルにも free → pro の行を足す**。alice は Free のまま（dev ログインで両方を試せる）。何度流しても行が増えない（`user_subscriptions` テーブルに行があれば何もしない）
- **admin のユーザーの詳細にプランを出すのは M5-5**（ロードマップの M2-3 の範囲に無い）。`getUserStats` には足さない（admin とも共有のスキーマなので、M2-3 で変える理由が無い）
- **`UserSubscriptionRepository` は読むだけ**。書くのはコマンドと seed（`packages/db`）だけで、api に書く API は作らない（決済をつなぐ M5 以降で webhook から書く）

## 対応内容

### `packages/domain/src/const/plan.ts`（新規）

```ts
/**
 * 後ろほど上位のプラン（並びがプランの上下を決める）
 */
export const PLANS = ["free", "pro"] as const

/**
 * - manual: 開発者がコマンドで付けた
 * - stripe: 決済（まだつないでいない）
 */
export const PLAN_SOURCES = ["manual", "stripe"] as const

/**
 * Free の上限（Pro は無制限）
 */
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
  /**
   * null は期限なし。この時刻ちょうどから Free
   */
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
  canFollowHighlight: boolean
  canPlayByParagraph: boolean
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
  canFollowHighlight: false,
  canPlayByParagraph: false,
  canSeeDetailedAnalytics: false,
  dailyNewPassageLimit: PLAN_LIMITS.dailyNewPassages,
  shouldShowAds: true,
  vocabularyCardLimit: PLAN_LIMITS.vocabularyCards,
  vocabularyDailyReviewLimit: PLAN_LIMITS.vocabularyDailyReviews,
}

const PRO_ENTITLEMENTS: Entitlements = {
  canChangePlaybackRate: true,
  canFollowHighlight: true,
  canPlayByParagraph: true,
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

/**
 * 行と全員 Pro の期間（promoProUntil の直前まで）のどちらかで Pro なら Pro。
 * 両方で Pro なら、期限の遅い方（どちらかが期限なしなら期限なし）を endsAt にする
 */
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

/**
 * 期限は時刻で比べる（別の Date でも同じ時刻なら同じ）
 */
export const isSamePlanPeriod = (a: ResolvedPlan, b: ResolvedPlan): boolean =>
  a.plan === b.plan && (a.endsAt === null || b.endsAt === null ? a.endsAt === b.endsAt : a.endsAt.getTime() === b.endsAt.getTime())

/**
 * 呼び出し側が書き換えても定数に響かないよう、毎回写しを返す
 */
export const getEntitlements = (plan: Plan): Entitlements => ({ ...(plan === "pro" ? PRO_ENTITLEMENTS : FREE_ENTITLEMENTS) })
```

### `packages/domain/src/index.ts`（足す）

ファイル名の順に、`./const/passage-segment` の後へ値、`./rules/passage-text` の後へ関数、`./types/passage-segment` の後へ型を足す。

```ts
export { PLAN_LIMITS, PLAN_SOURCES, PLANS } from "./const/plan"
```

```ts
export { getEntitlements, isPlan, isPlanAtLeast, isSamePlanPeriod, resolvePlan } from "./rules/plan"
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

/**
 * ユーザーの今のプラン（1 ユーザー 1 行）。Free は行を作らない（行が無い = Free）
 *
 * users の削除で cascade する（アカウント削除でプランも消すため）。
 */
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

import { type Plan, PLAN_SOURCES, PLANS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * プランの変更の履歴（追記だけ）。user_subscriptions は上書きするので、いつ Pro になり外れたかはここにしか残らない
 *
 * users の削除で cascade する（アカウント削除で履歴も消すため）。
 */
export const userPlanChanges = pgTable(
  "user_plan_changes",
  {
    id: serial("id").primaryKey(),
    changedAt: timestamp("changed_at", { mode: "date", precision: 3 }).notNull(),
    /**
     * 変えた後の期限。NULL は期限なし。同じプランで期限だけ変えたときも 1 行足すので、いつからいつまで何だったかを追える
     */
    endsAt: timestamp("ends_at", { mode: "date", precision: 3 }),
    /**
     * 変える前の時刻での実際のプラン（期限切れの行なら free）
     */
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
    /**
     * Free に期限は無い
     */
    check("user_plan_changes_ends_at_check", sql`${table.toPlan} <> ${"free" satisfies Plan} OR ${table.endsAt} IS NULL`),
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

### `packages/db/drizzle/set-user-plan-args.ts`（新規）

引数の解釈は DB を使わない純関数に分け、`drizzle/set-user-plan-args.test.ts`（`node:test`。`ejdict.test.ts` と同じく `drizzle/` は vitest の対象外）でテストする。

```ts
import { parseArgs } from "node:util"

import { isPlan, normalizeEmail, type Plan } from "@repo/domain"

import { EMAIL_PATTERN } from "./email-pattern"

export type SetUserPlanArgs = {
  email: string
  endsAt: Date | null
  note: string | null
  plan: Plan
}

/**
 * 時差の付いた日時だけを受ける。日付だけは new Date() が UTC の 0 時と読み（日本時間では 9 時に切れる）、
 * 時差の無い日時は動かしたマシンのタイムゾーンで読むので、どちらも期限を取り違えやすい
 */
const UNTIL_PATTERN = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/

/**
 * new Date() は 2027-02-30 を 03-02 に繰り上げて読むので、書いた日付のまま読めるかを確かめる
 */
const isExistingDate = (date: string): boolean => {
  const parsed = new Date(`${date}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

const parseUntil = (value: string): Date | null => {
  const match = UNTIL_PATTERN.exec(value)
  if (!match || !isExistingDate(match[1])) return null
  const until = new Date(value)
  return Number.isNaN(until.getTime()) ? null : until
}

const readOptions = (args: string[]) => {
  try {
    return parseArgs({
      args,
      options: {
        email: { type: "string" },
        note: { type: "string" },
        plan: { type: "string" },
        until: { type: "string" },
      },
    }).values
  } catch {
    /**
     * 知らないオプション・値の無いオプションは parseArgs が throw するので、ほかの不正な引数と同じく null にする
     */
    return null
  }
}

/**
 * 不正なら null。--until は now より後でなければならず、--plan free には付けられない
 */
export const parseSetUserPlanArgs = (args: string[], now: Date): SetUserPlanArgs | null => {
  const values = readOptions(args)
  if (!values?.email || !EMAIL_PATTERN.test(values.email) || !values.plan || !isPlan(values.plan)) return null
  const endsAt = values.until === undefined ? null : parseUntil(values.until)
  if (values.until !== undefined && (endsAt === null || endsAt <= now)) return null
  if (values.plan === "free" && endsAt !== null) return null
  return { email: normalizeEmail(values.email), endsAt, note: values.note ?? null, plan: values.plan }
}
```

### `packages/db/drizzle/command-failure.ts`（新規）・`email-pattern.ts`（新規）

`create-admin.ts` の `findErrorCode` と `EMAIL_PATTERN` は 2 か所目になるので移す。失敗の出力で error の message を出さない理由も、`formatCommandFailure` の 1 か所に書く（`create-admin.ts` の `main().catch` の説明は消す）。

```ts
/**
 * エラーの code（Postgres の SQLSTATE や ECONNREFUSED など）を、cause をたどって最初に見つかったものを返す。
 * Drizzle のクエリのエラー（DrizzleQueryError）は code を持たず、cause に pg のエラーを持つ
 */
const findErrorCode = (error: unknown): string | undefined => {
  if (!(error instanceof Error)) return undefined
  if ("code" in error && typeof error.code === "string") return error.code
  if ("cause" in error) return findErrorCode(error.cause)
  return undefined
}

/**
 * コマンドが失敗したときの出力。error の message は出さず、code だけを付ける。
 * DrizzleQueryError は message に params（email などの入力）を含み、pg のエラーの message も入力の値を含むことがある
 */
export const formatCommandFailure = (summary: string, error: unknown): string => {
  const code = findErrorCode(error)
  return code ? `${summary} (code=${code})` : summary
}
```

```ts
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/
```

### `packages/db/drizzle/plan-change.ts`（新規）

コマンドが何をするかは DB を使わない純関数で決め、`drizzle/plan-change.test.ts`（`node:test`）でテストする（Free から Pro・期限の延長・Pro から Free・期限切れの行に Pro・同じプランと期限・行の無い Free・期限切れの行を Free・まだ始まっていない行を Free）。まだ始まっていない Pro の行は今のプランでは Free だが、残すと始まる時刻に Pro になるので、`--plan free` では消す（履歴は足さない）。

```ts
import { isSamePlanPeriod, type Plan, resolvePlan, type ResolvedPlan, type UserSubscription } from "@repo/domain"

export type UserPlanChangeDecision = {
  /**
   * user_plan_changes に足す行。null なら足さない
   */
  history: { endsAt: Date | null, fromPlan: Plan, toPlan: Plan } | null
  subscription: "delete" | "keep" | "upsert"
}

/**
 * user:set-plan で、今の行（current）を to にするために何をするか。
 * 変える前のプランは行で決まるもの（全員 Pro の期間は api の env にしかないので含めない）で、プランも期限も変わらなければ履歴を足さない。
 * Free にするときは、今のプランに効いていない行（期限切れ・まだ始まっていない）も消す。始まっていない行を残すと、始まる時刻に Pro になるため
 */
export const decideUserPlanChange = ({
  current,
  now,
  to,
}: {
  current: UserSubscription | null
  now: Date
  to: ResolvedPlan
}): UserPlanChangeDecision => {
  const from = resolvePlan({ now, promoProUntil: null, subscription: current })
  const history = isSamePlanPeriod(from, to) ? null : { endsAt: to.endsAt, fromPlan: from.plan, toPlan: to.plan }
  if (to.plan === "free") return { history, subscription: current === null ? "keep" : "delete" }
  return { history, subscription: history === null ? "keep" : "upsert" }
}
```

### `packages/db/drizzle/set-user-plan.ts`（新規）

```ts
/* eslint-disable no-console */
/**
 * ユーザーのプランか期限を切り替え、user_plan_changes に履歴を 1 行足す（1 つのトランザクション）。何をするかは decideUserPlanChange が決める
 *
 * 成功しても失敗しても、出力に email を出さない
 */
import { eq, sql } from "drizzle-orm"

import type { Plan, ResolvedPlan } from "@repo/domain"

import { createDrizzleClient } from "../src/drizzle/client"
import { userPlanChanges, users, userSubscriptions } from "../src/drizzle/schema"

import { formatCommandFailure } from "./command-failure"
import { decideUserPlanChange } from "./plan-change"
import { parseSetUserPlanArgs } from "./set-user-plan-args"

const USAGE = "Usage: user:set-plan --email <email> --plan <free|pro> [--until <datetime with offset, e.g. 2027-01-31T23:59:59+09:00>] [--note <text>]"

type SetUserPlanOutcome =
  | { fromPlan: Plan, status: "changed", to: ResolvedPlan, userId: number }
  | { hasRemovedInactiveRow: boolean, status: "unchanged", userId: number }
  | { status: "user_not_found" }
  | { status: "users_ambiguous" }

const formatPlanPeriod = (plan: ResolvedPlan): string =>
  plan.endsAt === null ? plan.plan : `${plan.plan} until ${plan.endsAt.toISOString()}`

const main = async () => {
  const now = new Date()
  const args = parseSetUserPlanArgs(process.argv.slice(2), now)
  if (!args) {
    console.error(USAGE)
    process.exit(1)
  }

  const db = createDrizzleClient()
  try {
    const outcome = await db.transaction(async (tx): Promise<SetUserPlanOutcome> => {
      /**
       * users.email は Google・GitHub が返した値のまま（大文字を含みうる）なので、小文字にそろえて比べる。
       * 大文字小文字だけが違うユーザーが 2 人いれば、どちらか決められないので止める。
       * users の行をロックするのは、行の無いユーザーに同時に流したとき、後の方が前の方の書いた行を読んでから from_plan を決めるため
       * （user_subscriptions の FOR UPDATE は、まだ無い行をロックできない）
       */
      const matchedUsers = await tx
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${args.email}`)
        .for("update")
      if (matchedUsers.length > 1) return { status: "users_ambiguous" }
      const [user] = matchedUsers
      if (!user) return { status: "user_not_found" }

      const [current] = await tx.select().from(userSubscriptions).where(eq(userSubscriptions.userId, user.id)).for("update")
      const to: ResolvedPlan = { endsAt: args.endsAt, plan: args.plan }
      const decision = decideUserPlanChange({ current: current ?? null, now, to })

      if (decision.subscription === "delete") {
        await tx.delete(userSubscriptions).where(eq(userSubscriptions.userId, user.id))
      } else if (decision.subscription === "upsert") {
        const subscription = { endsAt: to.endsAt, note: args.note, plan: to.plan, source: "manual" as const, startsAt: now }
        await tx
          .insert(userSubscriptions)
          .values({ ...subscription, userId: user.id })
          .onConflictDoUpdate({ set: { ...subscription, updatedAt: now }, target: userSubscriptions.userId })
      }

      if (decision.history === null) {
        return { hasRemovedInactiveRow: decision.subscription === "delete", status: "unchanged", userId: user.id }
      }
      await tx.insert(userPlanChanges).values({
        changedAt: now,
        ...decision.history,
        reason: args.note,
        source: "manual",
        userId: user.id,
      })
      return { fromPlan: decision.history.fromPlan, status: "changed", to, userId: user.id }
    })

    if (outcome.status === "user_not_found" || outcome.status === "users_ambiguous") {
      console.error(outcome.status === "user_not_found" ? "User not found" : "Multiple users match the email")
      process.exitCode = 1
      return
    }
    if (outcome.status === "changed") {
      console.log(`Changed plan (userId=${outcome.userId}, ${outcome.fromPlan} -> ${formatPlanPeriod(outcome.to)})`)
      return
    }
    console.log(outcome.hasRemovedInactiveRow
      ? `Plan unchanged; removed an inactive subscription row (userId=${outcome.userId})`
      : `Plan unchanged (userId=${outcome.userId})`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((e: unknown) => {
  console.error(formatCommandFailure("Failed to set plan", e))
  process.exit(1)
})
```

### `packages/db/package.json`（足す）

`scripts` の `typecheck` の後に足し、`test`・`test:ci` に `drizzle/set-user-plan-args.test.ts` を足す。`packages/db/README.md` のコマンドの表にも `user:set-plan` を足す。

```json
    "test": "tsx --test drizzle/ejdict.test.ts drizzle/set-user-plan-args.test.ts && vitest run",
    "test:ci": "tsx --test drizzle/ejdict.test.ts drizzle/set-user-plan-args.test.ts && vitest run",
    "typecheck": "tsc --noEmit && tsc --noEmit -p migrate/tsconfig.json",
    "user:set-plan": "tsx drizzle/set-user-plan.ts"
```

`drizzle/` は `tsc --noEmit`（`src`・`test` だけ）と lint（`drizzle/**` を除外）の対象外なので、型は `drizzle/*.ts` を含む一時的な tsconfig で確かめる。

### `packages/db/drizzle/seed.ts`

開発用のユーザーにプランを持たせ、Pro のユーザーに行を足す。行の追加と履歴の追加は 1 つのトランザクションにする（履歴だけが落ちたときに、行があるので次の seed で履歴が足されないままになるのを防ぐ）。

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

/**
 * dev-login（`/api/auth/dev-login`）でログインできる開発用ユーザー。Free と Pro の両方を dev-login で試せるよう、プランを分ける
 */
const devUsers: DevUserSeed[] = [
  { email: "alice@dev.local", name: "Alice (dev)", plan: "free" },
  { email: "bob@dev.local", name: "Bob (dev)", plan: "pro" },
]

const SEED_PLAN_NOTE = "seed"

/**
 * 行があれば何もしない（何度流しても行が増えない）。コマンドで Free に戻した（行を消した）後に流すと Pro に戻る
 */
const seedDevPlan = async (userId: number, plan: Plan) => {
  if (plan === "free") return
  await db.transaction(async (tx) => {
    const now = new Date()
    const [created] = await tx
      .insert(userSubscriptions)
      .values({ note: SEED_PLAN_NOTE, plan, source: "manual", startsAt: now, userId })
      .onConflictDoNothing({ target: userSubscriptions.userId })
      .returning({ id: userSubscriptions.id })
    if (!created) return
    await tx.insert(userPlanChanges).values({
      changedAt: now,
      fromPlan: "free",
      reason: SEED_PLAN_NOTE,
      source: "manual",
      toPlan: plan,
      userId,
    })
  })
}
```

`seedDevUsers` の中で、`authAccounts` の insert の後に `await seedDevPlan(user.id, devUser.plan)` を呼び、ログを `Seeded dev user: ${devUser.email} (id=${user.id}, plan=${devUser.plan})` にする。

### `packages/schema/src/api-schema/plan.ts`（新規）

```ts
import { z } from "zod"

import { PLANS } from "@repo/domain"

// ========================================================
// 共通: プラン
// ========================================================

/**
 * プランのスキーマ
 */
export const planSchema = z.enum(PLANS)

export type PlanResponse = z.infer<typeof planSchema>

// ========================================================
// GET /api/user/plan - 今のプランとできること
// ========================================================

/**
 * 今のプランとできることのレスポンススキーマ。上限の null は無制限。
 * ends_at は Pro が終わる時刻（ISO 8601）で、Free と期限なしの Pro は null。
 * usage.daily_new_passages.used は今日（ユーザーのタイムゾーン）始めた新しい問題の数で、Pro でも数える
 */
export const getUserPlanResponseSchema = z.object({
  ends_at: z.string().nullable(),
  entitlements: z.object({
    can_change_playback_rate: z.boolean(),
    can_follow_highlight: z.boolean(),
    can_play_by_paragraph: z.boolean(),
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
  /**
   * 全員を Pro 相当にする期間の終わり（時差の付いた ISO 8601。例 2027-01-31T00:00:00+09:00）。未設定なら全員 Pro の期間は無い。
   * ユーザーごとの行は作らない（期間が終わったときに行を消して回らずに済むため）。空文字は未設定と同じ
   */
  PLAN_PROMO_PRO_UNTIL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .string()
      .datetime({ offset: true })
      /**
       * datetime() は時差の範囲を見ないので、+24:00 のような new Date() で読めない値を通してしまい、全員 Pro の期間が黙って無くなる
       */
      .refine((value) => !Number.isNaN(Date.parse(value)), { message: "Invalid date" })
      .optional(),
  ),
```

`datetime({ offset: true })` は時差の範囲（`+24:00` など）を見ないので、`Date.parse` で読めるかも確かめる（読めない値だと全員 Pro の期間が黙って無くなる）。

### `apps/api/src/repository/user-subscription-repository.ts`（新規）

```ts
import type { UserSubscription } from "@repo/domain"

/**
 * ユーザーの今のプラン（user_subscriptions。1 ユーザー 1 行）のリポジトリ。
 * 書き込みのメソッドを持たない（決済をつなぐまで、プランを変えるのは packages/db のコマンドと seed だけ）
 */
export interface UserSubscriptionRepository {
  /**
   * 行が無ければ null。期限切れの行もそのまま返す（今のプランは、全員 Pro の期間も含めて resolvePlan が決める）
   */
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
  countNewPassagesStartedOn(userId: number, today: { now: Date, timeZone: string }, options?: ReadOptions): Promise<number>
```

説明（JSDoc）：「その日（`timeZone` での日付）に始めた挑戦のうち、その問題に前の日までの挑戦が無いものを、問題の数（重複なし）で数える。状態（挑戦中・提出済み・期限切れ）は問わない」。

### `apps/api/src/repository/drizzle/reading-attempt-repository.ts`（足す）

```ts
import { and, countDistinct, eq, gte, lt, notExists, type SQL, sql } from "@repo/db"

import { convertInstantToUtcTimestamp } from "./utc-timestamp"
```

```ts
const UTC_OFFSET_PATTERN = /^[+-]\d{2}:\d{2}$/

/**
 * AT TIME ZONE に渡すタイムゾーン。ユーザーのタイムゾーンは Intl が受ける名前で保存していて、ほかの機能は今日を Intl で求める。
 * Postgres は Intl の別名を知らない（AET）か別の地域として読み（IST はイスラエル）、`+09:00` の文字列は POSIX の符号（西が正）で読むので、
 * 名前は Intl の正規の名前に、オフセットは interval（東が正）にして、Intl と同じ地域・向きにそろえる
 */
const toPostgresTimeZone = (timeZone: string): SQL => {
  /**
   * Intl は +0900・+09 も受けて +09:00 にするので、正規の名前にしてからオフセットかを見る。Node 20 の Intl はオフセットを受けないので、オフセットの形はそのまま使う
   */
  const resolved = UTC_OFFSET_PATTERN.test(timeZone) ? timeZone : new Intl.DateTimeFormat("en-US", { timeZone }).resolvedOptions().timeZone
  return UTC_OFFSET_PATTERN.test(resolved) ? sql`${resolved}::interval` : sql`${resolved}`
}

/**
 * その地域の date の始まり（最初の 0 時）を UTC の timestamp without time zone にする。
 * 0 時が 2 回ある日（America/Havana の 2025-11-02）は Postgres が 0 時を後の方で読むので、前の日の 23 時の 1 時間後にする
 */
const convertLocalStartOfDayToUtc = (date: SQL, zone: SQL): SQL =>
  sql`((((${date})::timestamp - interval '1 hour') AT TIME ZONE ${zone}) + interval '1 hour') AT TIME ZONE 'UTC'`

/**
 * now を timeZone の地域で見た日の始まりと次の日の始まりを、started_at と同じ UTC の timestamp without time zone で返す。
 * 境目は Postgres の AT TIME ZONE で求める（夏時間の日も 1 日の長さがずれない）
 */
const buildLocalDayRange = (now: Date, timeZone: string): { end: SQL, start: SQL } => {
  const zone = toPostgresTimeZone(timeZone)
  const localDate = sql`((${convertInstantToUtcTimestamp(now)} AT TIME ZONE 'UTC') AT TIME ZONE ${zone})::date`
  return {
    end: convertLocalStartOfDayToUtc(sql`${localDate} + 1`, zone),
    start: convertLocalStartOfDayToUtc(localDate, zone),
  }
}
```

```ts
  public async countNewPassagesStartedOn(
    userId: number,
    today: { now: Date, timeZone: string },
    options?: ReadOptions,
  ): Promise<number> {
    const day = buildLocalDayRange(today.now, today.timeZone)
    /**
     * notExists は渡した SQL を括弧で包まないので、括弧を付ける
     */
    const previousAttemptQuery = sql`(
      SELECT 1 FROM ${readingAttempts} AS previous_attempts
      WHERE previous_attempts.user_id = ${readingAttempts.userId}
        AND previous_attempts.passage_id = ${readingAttempts.passageId}
        AND previous_attempts.started_at < ${day.start}
    )`
    const [row] = await this._resolveReader(options)
      .select({ count: countDistinct(readingAttempts.passageId) })
      .from(readingAttempts)
      .where(
        and(
          eq(readingAttempts.userId, userId),
          gte(readingAttempts.startedAt, day.start),
          lt(readingAttempts.startedAt, day.end),
          notExists(previousAttemptQuery),
        ),
      )
    return row?.count ?? 0
  }
```

- 時刻は `convertInstantToUtcTimestamp`（`admin-stats-repository.ts` と同じ）で ISO 8601 の文字列にして渡す（Date をそのまま渡すと pg が Node のタイムゾーンのオフセットを付けて送り、timestamp without time zone で無視されてずれる）
- drizzle の `notExists` は `` sql`not exists ${subquery}` `` で、query builder でない `sql` を渡すと括弧が付かず `not exists SELECT ...` の構文エラーになる（`node_modules/drizzle-orm/sql/expressions/conditions.js`）。副問い合わせの `sql` に括弧を付ける
- 外側はそのユーザーの挑戦を `reading_attempts_user_id_passage_id_idx` で引いてから `started_at` カラムの範囲で絞り、副問い合わせは `(user_id, passage_id)` で引く。`(user_id, started_at)` の索引は足さない（1 ユーザーの挑戦の数は多くない。M5-1 で実際のデータの実行計画を見て要れば足す）。実行計画（`EXPLAIN`）を PR に載せる

### `apps/api/src/service/plan-service.ts`（新規）

```ts
import { type Entitlements, getEntitlements, type Plan, resolvePlan } from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"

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

/**
 * 今のプラン・できること・今日（ユーザーのタイムゾーン）始めた新しい問題の数。
 * promoProUntil は全員 Pro の期間の終わり（無ければ null）
 */
export const getUserPlan = async (
  userId: number,
  repo: PlanRepo,
  deps: { now: Date, promoProUntil: Date | null },
): Promise<Result<UserPlanView>> => {
  /**
   * 「今日」を決めるのにタイムゾーンが要るので、先にユーザーを読む
   */
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))

  const [subscription, usedToday] = await Promise.all([
    repo.userSubscriptionRepository.findByUserId(userId),
    repo.readingAttemptRepository.countNewPassagesStartedOn(userId, { now: deps.now, timeZone: user.timezone }),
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
        can_follow_highlight: plan.entitlements.canFollowHighlight,
        can_play_by_paragraph: plan.entitlements.canPlayByParagraph,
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
import { PLAN_LIMITS, PLANS } from "../../src/const/plan"
import { getEntitlements, isPlan, isPlanAtLeast, isSamePlanPeriod, resolvePlan } from "../../src/rules/plan"
import type { UserSubscription } from "../../src/types/plan"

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

    it("期限の 1 ミリ秒前は Pro", () => {
      const endsAt = new Date("2026-12-10T03:00:00.001Z")

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription: buildSubscription({ endsAt }) })).toEqual({ endsAt, plan: "pro" })
    })

    it("始まる時刻ちょうどの行は Pro", () => {
      const subscription = buildSubscription({ startsAt: NOW })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("pro")
    })

    it("全員 Pro の期間の中なら、行が無くても期間の終わりまで Pro", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")

      expect(resolvePlan({ now: NOW, promoProUntil, subscription: null })).toEqual({ endsAt: promoProUntil, plan: "pro" })
    })

    it("全員 Pro の期間と期限つきの Pro が重なれば、行の期限の方が遅いときは行の期限まで", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      const endsAt = new Date("2027-03-31T00:00:00.000Z")

      expect(resolvePlan({ now: NOW, promoProUntil, subscription: buildSubscription({ endsAt }) })).toEqual({ endsAt, plan: "pro" })
    })

    it("全員 Pro の期間と期限つきの Pro が重なれば、期間の終わりの方が遅いときは期間の終わりまで", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      const subscription = buildSubscription({ endsAt: new Date("2026-12-31T00:00:00.000Z") })

      expect(resolvePlan({ now: NOW, promoProUntil, subscription })).toEqual({ endsAt: promoProUntil, plan: "pro" })
    })

    it("全員 Pro の期間と期限なしの Pro が重なれば、期限なし", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")

      expect(resolvePlan({ now: NOW, promoProUntil, subscription: buildSubscription() })).toEqual({ endsAt: null, plan: "pro" })
    })

    it("全員 Pro の期間の中で行の期限が切れていれば、期間の終わりまで Pro", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      const subscription = buildSubscription({ endsAt: new Date("2026-12-05T00:00:00.000Z") })

      expect(resolvePlan({ now: NOW, promoProUntil, subscription })).toEqual({ endsAt: promoProUntil, plan: "pro" })
    })
  })

  describe("異常系", () => {
    it("期限を過ぎた行は Free", () => {
      const subscription = buildSubscription({ endsAt: new Date("2026-12-10T02:59:59.999Z") })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt: null, plan: "free" })
    })

    it("期限ちょうどの時刻は Free", () => {
      const subscription = buildSubscription({ endsAt: NOW })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it("始まる前の行は Free", () => {
      const subscription = buildSubscription({ startsAt: new Date("2026-12-10T03:00:00.001Z") })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it("plan が free の行は Free", () => {
      const subscription = buildSubscription({ plan: "free" })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt: null, plan: "free" })
    })

    it("全員 Pro の期間の終わりちょうどの時刻は、行が無ければ Free", () => {
      expect(resolvePlan({ now: NOW, promoProUntil: NOW, subscription: null })).toEqual({ endsAt: null, plan: "free" })
    })
  })
})

describe("getEntitlements", () => {
  describe("正常系", () => {
    it("Free は上限があり広告を出す", () => {
      expect(getEntitlements("free")).toEqual({
        canChangePlaybackRate: false,
        canFollowHighlight: false,
        canPlayByParagraph: false,
        canSeeDetailedAnalytics: false,
        dailyNewPassageLimit: PLAN_LIMITS.dailyNewPassages,
        shouldShowAds: true,
        vocabularyCardLimit: PLAN_LIMITS.vocabularyCards,
        vocabularyDailyReviewLimit: PLAN_LIMITS.vocabularyDailyReviews,
      })
    })

    it("Pro は上限が無く広告を出さない", () => {
      expect(getEntitlements("pro")).toEqual({
        canChangePlaybackRate: true,
        canFollowHighlight: true,
        canPlayByParagraph: true,
        canSeeDetailedAnalytics: true,
        dailyNewPassageLimit: null,
        shouldShowAds: false,
        vocabularyCardLimit: null,
        vocabularyDailyReviewLimit: null,
      })
    })

    it("返した値を書き換えても、次に返す値は変わらない", () => {
      const entitlements = getEntitlements("free")
      entitlements.dailyNewPassageLimit = 999

      expect(getEntitlements("free").dailyNewPassageLimit).toBe(PLAN_LIMITS.dailyNewPassages)
    })
  })
})

describe("isSamePlanPeriod", () => {
  const ENDS_AT = new Date("2027-01-31T00:00:00.000Z")

  describe("正常系", () => {
    it("プランが同じで、どちらも期限なしなら同じ", () => {
      expect(isSamePlanPeriod({ endsAt: null, plan: "free" }, { endsAt: null, plan: "free" })).toBe(true)
      expect(isSamePlanPeriod({ endsAt: null, plan: "pro" }, { endsAt: null, plan: "pro" })).toBe(true)
    })

    it("プランが同じで、期限が同じ時刻なら同じ（別の Date でも）", () => {
      expect(isSamePlanPeriod({ endsAt: ENDS_AT, plan: "pro" }, { endsAt: new Date(ENDS_AT.getTime()), plan: "pro" })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("プランが違えば違う", () => {
      expect(isSamePlanPeriod({ endsAt: null, plan: "free" }, { endsAt: null, plan: "pro" })).toBe(false)
    })

    it("同じプランでも期限が 1 ミリ秒でも違えば違う（延長）", () => {
      expect(isSamePlanPeriod({ endsAt: ENDS_AT, plan: "pro" }, { endsAt: new Date(ENDS_AT.getTime() + 1), plan: "pro" })).toBe(false)
    })

    it("同じプランでも、期限なしと期限つきは違う", () => {
      expect(isSamePlanPeriod({ endsAt: null, plan: "pro" }, { endsAt: ENDS_AT, plan: "pro" })).toBe(false)
      expect(isSamePlanPeriod({ endsAt: ENDS_AT, plan: "pro" }, { endsAt: null, plan: "pro" })).toBe(false)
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
    it.each(PLANS)("%s はプランの値である", (value) => {
      expect(isPlan(value)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["", "premium", "Pro", "FREE"])("%j はプランの値ではない", (value) => {
      expect(isPlan(value)).toBe(false)
    })
  })
})
```

期待値の `2`・`200`・`20` は `PLAN_LIMITS` を import して書いてもよい（Q7 で値を変えたときにテストが追従する）。

#### `apps/api/test/repository/user-subscription-repository.test.ts`（新規）

```ts
import { eq, userSubscriptions } from "@repo/db"

import { DrizzleUserSubscriptionRepository } from "../../src/repository/drizzle/user-subscription-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)

const STARTS_AT = new Date("2026-12-01T00:00:00.000Z")

/**
 * Postgres のエラーコード（SQLSTATE）
 */
const CHECK_VIOLATION = "23514"
const UNIQUE_VIOLATION = "23505"

/**
 * 指定した制約で失敗したことを表す matcher。Drizzle は pg のエラーを DrizzleQueryError の cause に入れる。
 * 文言ではなく SQLSTATE と制約名で判定する（別の理由で失敗したのを見逃さないため）
 */
const buildViolationMatcher = (code: string, constraint: string) => ({
  cause: expect.objectContaining({ code, constraint }),
})

const countSubscriptions = async (userId: number) => testDb.$count(userSubscriptions, eq(userSubscriptions.userId, userId))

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
      it("そのユーザーの行を返す（ほかのユーザーの行は返さない）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values([
          { endsAt: new Date("2027-01-31T00:00:00.000Z"), note: "テスター", plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id },
          { plan: "pro", source: "manual", startsAt: STARTS_AT, userId: other.id },
        ])

        const subscription = await userSubscriptionRepository.findByUserId(user.id)

        expect(subscription).toEqual({
          id: expect.any(Number),
          endsAt: new Date("2027-01-31T00:00:00.000Z"),
          note: "テスター",
          plan: "pro",
          source: "manual",
          startsAt: STARTS_AT,
          userId: user.id,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
      })

      it("期限なしの行は endsAt が null", async () => {
        const user = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id })

        expect(await userSubscriptionRepository.findByUserId(user.id)).toMatchObject({ endsAt: null, note: null })
      })
    })

    describe("異常系", () => {
      it("そのユーザーの行が無ければ、ほかのユーザーの行があっても null", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: other.id })

        expect(await userSubscriptionRepository.findByUserId(user.id)).toBeNull()
      })
    })
  })

  describe("制約", () => {
    describe("異常系", () => {
      it("期限が始まりと同じ時刻の行は CHECK で入らない", async () => {
        const user = await insertAttemptUser()

        await expect(
          testDb.insert(userSubscriptions).values({ endsAt: STARTS_AT, plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id }),
        ).rejects.toMatchObject(buildViolationMatcher(CHECK_VIOLATION, "user_subscriptions_period_check"))
        expect(await countSubscriptions(user.id)).toBe(0)
      })

      it("同じユーザーの 2 行目は一意の索引で入らない", async () => {
        const user = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id })

        await expect(
          testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id }),
        ).rejects.toMatchObject(buildViolationMatcher(UNIQUE_VIOLATION, "user_subscriptions_user_id_key"))
        expect(await countSubscriptions(user.id)).toBe(1)
      })
    })
  })
})
```

`cleanupTestData`（`test/controller/setup.ts`）は DB のテーブルの一覧を読んで全部を TRUNCATE するので、新しいテーブルを足す必要は無い。

#### `apps/api/test/repository/reading-attempt-repository.test.ts`（足す）

`describe("ReadingAttemptRepository")` の最初（メソッドの名前の順）に足す。問題はこのファイルの `insertPublishedPassages`（同じソースに公開中の問題を n 個）で作る。ファイルの上に `isOffsetTimeZoneSupported`（Intl が `+0900` を受けるか。Node 20 は受けない）を置き、`+0900` のテストは `it.runIf` で受けるときだけ流す。

```ts
/**
 * 同じ問題の挑戦中は 1 つまで（reading_attempts_user_id_passage_id_in_progress_key）なので、同じ問題の前の挑戦は expired で入れる
 */
describe("countNewPassagesStartedOn", () => {
  /**
   * 東京の 2026-10-15 12:00
   */
  const TOKYO_NOON = { now: at("2026-10-15T03:00:00.000Z"), timeZone: "Asia/Tokyo" }

  describe("正常系", () => {
    it("その日に始めた、前の日までに挑戦の無い問題を数える", async () => {
      const user = await insertAttemptUser()
      const [fresh, solvedBefore] = await insertPublishedPassages(2)
      await insertReadingAttempt(fresh.id, { startedAt: at("2026-10-15T01:00:00.000Z"), userId: user.id })
      await insertReadingAttempt(solvedBefore.id, { startedAt: at("2026-10-14T01:00:00.000Z"), status: "expired", userId: user.id })
      await insertReadingAttempt(solvedBefore.id, { startedAt: at("2026-10-15T02:00:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
    })

    it("同じ新しい問題をその日に 2 回始めても 1 問", async () => {
      const user = await insertAttemptUser()
      const [fresh] = await insertPublishedPassages(1)
      await insertReadingAttempt(fresh.id, { startedAt: at("2026-10-15T01:00:00.000Z"), status: "expired", userId: user.id })
      await insertReadingAttempt(fresh.id, { startedAt: at("2026-10-15T02:30:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
    })

    it("状態（挑戦中・提出済み・期限切れ）を問わず数える", async () => {
      const user = await insertAttemptUser()
      const [inProgress, submitted, expired] = await insertPublishedPassages(3)
      await insertReadingAttempt(inProgress.id, { startedAt: at("2026-10-15T01:00:00.000Z"), userId: user.id })
      await insertSubmittedAttempt(submitted.id, user.id, 2, {
        startedAt: at("2026-10-15T02:00:00.000Z"),
        studyDate: "2026-10-15",
        submittedAt: at("2026-10-15T02:03:00.000Z"),
      })
      await insertReadingAttempt(expired.id, { startedAt: at("2026-10-15T02:30:00.000Z"), status: "expired", userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(3)
    })

    it("日はユーザーのタイムゾーンで決める（UTC の 10-14 15:30 は東京の 10-15 00:30）", async () => {
      const user = await insertAttemptUser()
      const [fresh] = await insertPublishedPassages(1)
      await insertReadingAttempt(fresh.id, { startedAt: at("2026-10-14T15:30:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-10-14T20:00:00.000Z"), timeZone: "UTC" })).toBe(1)
      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-10-14T03:00:00.000Z"), timeZone: "Asia/Tokyo" })).toBe(0)
    })

    it("東京の 0 時ちょうどに始めた挑戦はその日に入り、1 ミリ秒前は前の日に入る", async () => {
      const user = await insertAttemptUser()
      const [startOfDay, endOfPreviousDay] = await insertPublishedPassages(2)
      await insertReadingAttempt(startOfDay.id, { startedAt: at("2026-10-14T15:00:00.000Z"), userId: user.id })
      await insertReadingAttempt(endOfPreviousDay.id, { startedAt: at("2026-10-14T14:59:59.999Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-10-14T03:00:00.000Z"), timeZone: "Asia/Tokyo" })).toBe(1)
    })

    it("今が東京の 0 時ちょうどならその日を、1 ミリ秒前なら前の日を数える", async () => {
      const user = await insertAttemptUser()
      const [atMidnight, afterMidnight, beforeMidnight] = await insertPublishedPassages(3)
      await insertReadingAttempt(atMidnight.id, { startedAt: at("2026-10-14T15:00:00.000Z"), userId: user.id })
      await insertReadingAttempt(afterMidnight.id, { startedAt: at("2026-10-14T15:30:00.000Z"), userId: user.id })
      await insertReadingAttempt(beforeMidnight.id, { startedAt: at("2026-10-14T14:00:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-10-14T15:00:00.000Z"), timeZone: "Asia/Tokyo" })).toBe(2)
      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-10-14T14:59:59.999Z"), timeZone: "Asia/Tokyo" })).toBe(1)
    })

    it("夏時間の終わる日も、その地域の 1 日として数える（ロサンゼルスの 2026-11-01 は UTC の 07:00 から翌日の 08:00 まで）", async () => {
      const user = await insertAttemptUser()
      const [beforeShift, afterShift, nextDay] = await insertPublishedPassages(3)
      await insertReadingAttempt(beforeShift.id, { startedAt: at("2026-11-01T07:30:00.000Z"), userId: user.id })
      await insertReadingAttempt(afterShift.id, { startedAt: at("2026-11-02T07:30:00.000Z"), userId: user.id })
      await insertReadingAttempt(nextDay.id, { startedAt: at("2026-11-02T08:30:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-11-01T20:00:00.000Z"), timeZone: "America/Los_Angeles" })).toBe(2)
    })

    it("0 時が 2 回ある日は最初の 0 時から数える（America/Havana の 2025-11-02 は UTC の 04:00 から）", async () => {
      const user = await insertAttemptUser()
      const [fresh] = await insertPublishedPassages(1)
      await insertReadingAttempt(fresh.id, { startedAt: at("2025-11-02T04:30:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2025-11-02T06:30:00.000Z"), timeZone: "America/Havana" })).toBe(1)
    })

    it("オフセットの名前（+09:00）は東が正として読む（UTC の 12-04 15:30 は 12-05 00:30、10:00 は 12-04 19:00）", async () => {
      const user = await insertAttemptUser()
      const [today, yesterday] = await insertPublishedPassages(2)
      await insertReadingAttempt(today.id, { startedAt: at("2026-12-04T15:30:00.000Z"), userId: user.id })
      await insertReadingAttempt(yesterday.id, { startedAt: at("2026-12-04T10:00:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-12-04T16:00:00.000Z"), timeZone: "+09:00" })).toBe(1)
    })

    /**
     * Node 20 の Intl は +0900 を受けない（timezoneSchema も通さないので保存されない）
     */
    it.runIf(isOffsetTimeZoneSupported)("Intl が +09:00 に直す形（+0900）も東が正として読む", async () => {
      const user = await insertAttemptUser()
      const [today, yesterday] = await insertPublishedPassages(2)
      await insertReadingAttempt(today.id, { startedAt: at("2026-12-04T15:30:00.000Z"), userId: user.id })
      await insertReadingAttempt(yesterday.id, { startedAt: at("2026-12-04T10:00:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-12-04T16:00:00.000Z"), timeZone: "+0900" })).toBe(1)
    })

    it("Intl が受ける別名は Intl の正規の名前として読む（AET は Australia/Sydney。Postgres は AET を知らない）", async () => {
      const user = await insertAttemptUser()
      const [fresh] = await insertPublishedPassages(1)
      await insertReadingAttempt(fresh.id, { startedAt: at("2026-12-04T13:30:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-12-04T14:00:00.000Z"), timeZone: "AET" })).toBe(1)
    })

    it("Intl と Postgres で別の地域になる別名も Intl のとおりに読む（IST は Intl では Asia/Calcutta、Postgres ではイスラエル）", async () => {
      const user = await insertAttemptUser()
      const [fresh] = await insertPublishedPassages(1)
      await insertReadingAttempt(fresh.id, { startedAt: at("2026-12-04T19:00:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: at("2026-12-04T22:30:00.000Z"), timeZone: "IST" })).toBe(1)
    })
  })

  describe("異常系", () => {
    it("ほかのユーザーの挑戦は数えない（ほかのユーザーの前の日の挑戦があっても新しい問題として数える）", async () => {
      const user = await insertAttemptUser()
      const other = await insertAttemptUser()
      const [fresh, othersOnly] = await insertPublishedPassages(2)
      await insertReadingAttempt(fresh.id, { startedAt: at("2026-10-14T01:00:00.000Z"), userId: other.id })
      await insertReadingAttempt(fresh.id, { startedAt: at("2026-10-15T01:00:00.000Z"), userId: user.id })
      await insertReadingAttempt(othersOnly.id, { startedAt: at("2026-10-15T01:00:00.000Z"), userId: other.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
    })

    it("その日に始めた挑戦が無ければ 0", async () => {
      const user = await insertAttemptUser()
      const [passage] = await insertPublishedPassages(1)
      await insertReadingAttempt(passage.id, { startedAt: at("2026-10-14T01:00:00.000Z"), userId: user.id })

      expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(0)
    })
  })
})
```

「read replica と primary の振り分け」の正常系に `countNewPassagesStartedOn(user.id, { now, timeZone }, { fromPrimary: true })` が replica に届かない接続先でも読めること、異常系に `fromPrimary` なしでは失敗することを 1 行ずつ足す。

#### `apps/api/test/service/plan-service/fixtures.ts`・`getUserPlan.test.ts`（新規）

`fixtures.ts` は `learning-record-service/fixtures.ts` と同じ形（`FIXED_NOW`・`USER`・`createMockUserRepository`。`findById` の既定は `USER`）に、`buildUserSubscription`（既定は期限なしの Pro）と `createMockUserSubscriptionRepository`（既定は `findByUserId` が null）を足す。`createMockReadingAttemptRepository` は `test/fixture/passage-repository-mock.ts` のもの（`countNewPassagesStartedOn` を足す）を使い、`countNewPassagesStartedOn` の既定を 0 にして返す（同じモックを 2 か所に書かない）。

```ts
import { getEntitlements, PLAN_LIMITS } from "@repo/domain"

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
    it("行が無ければ Free で、今日の新しい問題の数を上限と一緒に返す", async () => {
      const repo = setup()
      repo.readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(1)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result).toEqual({
        ok: true,
        value: {
          endsAt: null,
          entitlements: getEntitlements("free"),
          plan: "free",
          usage: { dailyNewPassages: { limit: PLAN_LIMITS.dailyNewPassages, used: 1 } },
        },
      })
      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id)
    })

    it("今の時刻とユーザーのタイムゾーンを渡して、その日の新しい問題を数える", async () => {
      const repo = setup()

      await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(USER.id, {
        now: FIXED_NOW,
        timeZone: "Asia/Tokyo",
      })
    })

    it("ほかのタイムゾーンのユーザーは、そのタイムゾーンを渡す", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone: "America/Los_Angeles" })

      await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(USER.id, {
        now: FIXED_NOW,
        timeZone: "America/Los_Angeles",
      })
    })

    it("Pro の行があれば Pro で、上限は null。今日の新しい問題も数える", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription())
      repo.readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(3)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result).toEqual({
        ok: true,
        value: {
          endsAt: null,
          entitlements: getEntitlements("pro"),
          plan: "pro",
          usage: { dailyNewPassages: { limit: null, used: 3 } },
        },
      })
    })

    it("期限つきの Pro なら、その期限を返す", async () => {
      const repo = setup()
      const endsAt = new Date("2027-01-31T00:00:00.000Z")
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt }))

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value).toMatchObject({ endsAt, plan: "pro" })
    })

    it("全員 Pro の期間の中なら、行が無くても Pro で期間の終わりを返す", async () => {
      const repo = setup()
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil })

      expect(result.ok && result.value).toMatchObject({
        endsAt: promoProUntil,
        plan: "pro",
        usage: { dailyNewPassages: { limit: null, used: 0 } },
      })
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、プランも数も読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.statusCode).toBe(401)
      expect(repo.userSubscriptionRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).not.toHaveBeenCalled()
    })

    it("期限を過ぎた行は Free", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt: new Date("2026-10-10T15:30:00.000Z") }))

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value).toMatchObject({
        endsAt: null,
        plan: "free",
        usage: { dailyNewPassages: { limit: PLAN_LIMITS.dailyNewPassages, used: 0 } },
      })
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockRejectedValue(new Error("Database connection failed"))

      await expect(getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })).rejects.toThrow()
    })
  })
})
```

`FIXED_NOW` は `2026-10-10T15:30:00.000Z`（東京の 2026-10-11、ロサンゼルスの 2026-10-10）。HTTP ステータスは `@repo/errors` の `ApiError` の `statusCode`。

#### `apps/api/test/controller/user/get-plan.test.ts`（新規）

`get-goal.test.ts` と同じ形で、`userRouter({ getPlan: new UserGetPlanController(new DrizzleReadingAttemptRepository(testDb), new DrizzleUserRepository(testDb), new DrizzleUserSubscriptionRepository(testDb), promoProUntil) })` を `/api/user` に付ける。`promoProUntil` が null の app と、`2099-01-31T00:00:00.000Z` の app（全員 Pro の期間の中）の 2 つを作る。期待値の上限は `PLAN_LIMITS` から作る。

| describe | ケース |
| --- | --- |
| 正常系 | 行が無いユーザーは `plan: "free"`・上限 2・`ends_at: null`・`used: 0` の全項目（`toEqual` で JSON 全体） |
| 正常系 | `user_subscriptions` テーブルに期限つきの Pro の行を入れたユーザーは `plan: "pro"`・`ends_at` が ISO 8601（ほかのユーザーの行は見ない） |
| 正常系 | 今日始めた新しい問題が `usage.daily_new_passages.used` に入る（`vi.useFakeTimers({ now, toFake: ["Date"] })` で今を東京の 2026-12-04 12:00 に止め、その日の挑戦は入り、前の日の 23:59:59.999 に始めた別の問題は入らない。レスポンス全体を `toEqual`） |
| 正常系 | 期限を過ぎた行は Free（レスポンス全体を `toEqual`） |
| 正常系 | 全員 Pro の期間の app では、行が無くても `plan: "pro"`・`ends_at` が期間の終わり |
| 異常系 | トークンが無ければ 401 |
| 異常系 | ユーザーが無ければ（削除済みのユーザーの access token）401 |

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

#### `apps/api/test/env.test.ts`（足す）

`PLAN_PROMO_PRO_UNTIL` は時差の付いた日時（`+09:00`・`Z`）を受け、空文字は未設定と同じ。日付だけ・時差の無い日時・日時でない値は失敗する。

#### `packages/db/drizzle/set-user-plan-args.test.ts`（新規）

`parseSetUserPlanArgs` の正常系（email を小文字にそろえる・`--until` の時差の付いた日時（`+09:00`・`Z`）はその時刻・今より 1 ミリ秒後は受ける・`--plan free`）と異常系（`--email` が無い・形が不正、`--plan` が無い・`premium`、`--until` が過去・今ちょうど・読めない・日付だけ・時差の無い日時・存在しない日付・時差が範囲の外（`+24:00`）、`--plan free` に `--until`、知らないオプション、値の無いオプション → null）。DB を使う部分（行の上書き・削除と履歴）は D3 のシナリオで確かめる。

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
| 境界（期限つき） | alice | `user:set-plan --email alice@dev.local --plan pro --until 2027-01-31T23:59:59+09:00` → GET | `plan: "pro"`、`ends_at: "2027-01-31T14:59:59.000Z"` |
| 境界（期限の延長） | alice（期限つきの Pro） | `user:set-plan --email alice@dev.local --plan pro --until 2027-03-31T23:59:59+09:00` → GET | `plan: "pro"`、`ends_at` が延びる。`user_plan_changes` テーブルに pro → pro・`ends_at` カラムが新しい期限の 1 行 |
| 境界（同じ期限の流し直し） | alice（上の続き） | 同じ `--until 2027-03-31T23:59:59+09:00` でもう一度 | `Plan unchanged`。履歴の行は増えない |
| 境界（期限切れ） | alice（上の続き） | `UPDATE user_subscriptions SET starts_at = now() - interval '2 day', ends_at = now() - interval '1 day' WHERE user_id = ...` → GET | `plan: "free"`（行は残っている） |
| 境界（まだ始まっていない行を Free に） | alice（`UPDATE user_subscriptions SET starts_at = now() + interval '1 day'` で始まる前にする） | `user:set-plan --email alice@dev.local --plan free` | `Plan unchanged; removed an inactive subscription row`。`user_subscriptions` テーブルの行は消え、履歴は増えない |
| 境界（全員 Pro の期間） | alice（行を消した後） | api を `PLAN_PROMO_PRO_UNTIL=2027-01-31T00:00:00+09:00 pnpm --filter api dev` で起動 → GET | `plan: "pro"`、`ends_at` が期間の終わり |
| 境界（今日の新しい問題） | alice | 新しい問題を 1 問開始 → GET。同じ問題をもう一度開いて再開 → GET | どちらも `used: 1` |
| 境界（日付の境目） | alice（`timezone` を `Asia/Tokyo`） | 東京の 0 時をまたぐ前後で新しい問題を開始（または `started_at` を UPDATE で前日の 23:59 にする）→ GET | 前日の挑戦は今日の `used` に入らない |
| エラー | トークン無し | `curl localhost:8080/api/user/plan` | 401 |
| エラー（コマンド） | ― | `user:set-plan --email nobody@dev.local --plan pro`・`--plan premium`・`--until 2020-01-01T00:00:00+09:00`・`--until 2027-01-31`（日付だけ） | 「User not found」で終了コード 1、使い方を出して終了コード 1 |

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
- **M5-4（Pro の範囲の鍵）**: `isPlanAtLeast(plan, unit.requiredPlan)` で鍵のユニットのキーの集合を作り、step2 の `resolvePathProgress` の `lockedUnitKeys` に渡す。`canChangePlaybackRate`・`canPlayByParagraph`・`canFollowHighlight` を O8 の読み上げの 3 つにそれぞれ使う
- **M5-5（プランの画面）**: `plan`・`ends_at`・`entitlements` で比較表と今のプランを出す。admin のユーザーの詳細にプランを足す
- **M5-6（広告枠）**: `shouldShowAds` で枠を描くか決める
- **決済をつなぐとき**: `user_subscriptions` テーブルに `status`・`stripe_subscription_id`・`cancel_at_period_end` を足し、`resolvePlan` に状態を渡す（[広告チームの要求の「Stripe をつなぐときに足すもの」](../../../relaunch/ads/engineering-requirements.md#stripe-をつなぐときに足すもの)）
