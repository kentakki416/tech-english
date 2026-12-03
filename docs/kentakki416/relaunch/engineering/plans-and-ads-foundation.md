# プランと広告の土台

無料 / 有料の 2 つのプランをユーザーに持たせ、機能の出し分け（entitlement）を api と web のどこに置くか、広告の枠の部品（配信元を差し替えられる形）をどこに置くかを、既存のアーキテクチャ（`@repo/domain` が値の集合の正本、Drizzle の `CHECK` 制約、`@repo/api-schema` の Zod）に沿って決める。決済はつながない。

広告・収益の担当のメモ（[pricing-and-plans.md](../ads/pricing-and-plans.md)、[in-app-ads.md](../ads/in-app-ads.md)、[engineering-requirements.md](../ads/engineering-requirements.md)）を要求として読み、技術の側から判断を足した。調査日は 2026-12-03。

## 目次

- [結論](#結論)
- [前提（確かめたこと）](#前提確かめたこと)
- [プランの持ち方](#プランの持ち方)
  - [最小の方法：`users` テーブルの `plan` カラム](#最小の方法users-テーブルの-plan-カラム)
  - [推奨：`user_subscriptions` テーブル](#推奨user_subscriptions-テーブル)
  - [値の名前](#値の名前)
- [出し分けの置き場所](#出し分けの置き場所)
  - [`@repo/domain`](#repodomain)
  - [api](#api)
  - [`@repo/api-schema`](#repoapi-schema)
  - [web](#web)
- [広告の枠の部品](#広告の枠の部品)
- [ローカルでの切り替え](#ローカルでの切り替え)
- [step の切り方の案](#step-の切り方の案)
- [決めてほしいこと](#決めてほしいこと)

## 結論

| 項目 | 推奨 |
| --- | --- |
| プランの置き場所 | **`user_subscriptions` テーブル（1 ユーザー 1 行。行が無ければ無料）** と、変更の履歴の `user_plan_changes` テーブル。広告・収益の担当の要求（R2・R9）と同じ。`users` テーブルに `plan` カラムを足す案は最小だが、`User` 型を使う箇所とテストの fixture に波及するので採らない |
| 値の集合 | `@repo/domain` の `PLANS = ["free", "pro"]`。DB の `CHECK` 制約と api-schema の `z.enum(PLANS)` はここから作る |
| 判定 | `@repo/domain` の純粋関数 `resolvePlan`（行・現在時刻・全員有料の期間 → プラン）と `getEntitlements`（プラン → できること・上限）。上限の数値も同じ場所の定数 `PLAN_LIMITS` |
| 強制 | api の service（挑戦の開始・単語帳・文法の答え）。超えたら 403 + `details[0].code` |
| web | `GET /api/user/plan` の結果を React の `cache()` で 1 リクエスト 1 回だけ取り、表示（鍵の印・残りの数・広告の有無）に使う。web は判定しない |
| 広告の枠 | web の `components/features/ads/AdSlot.tsx`（Server Component）。画面は位置の ID だけを渡す。配信元は `features/ads/` の設定の 1 か所で差し替える。今は自社の枠（Pro の案内）だけ |

## 前提（確かめたこと）

| 事実 | 設計への影響 |
| --- | --- |
| `users` テーブルのカラムは `id` / `avatar_url` / `email` / `name` / `timezone` / `created_at` / `updated_at` だけ（`packages/db/src/drizzle/schema/user.ts`） | プランのカラムは無い |
| `@repo/domain` の `MEMBERSHIP_TIERS`（bronze / silver / gold）と `canShareMemo` は、テンプレートのメモの見本で、DB にも API にも使われていない（grep で確かめた） | 流用しない。新しく `PLANS` を作る |
| `User` 型（`packages/domain/src/types/user.ts`）を組み立てている api のテストの fixture が少なくとも 8 ファイルある（`test/controller/helper.ts`、`test/service/*/fixtures.ts` など） | `User` 型に必須のフィールドを足すと、これらがすべて型エラーになる |
| `@repo/errors` の `forbiddenError(message)` は `details` を受けない（`badRequestError` は受ける） | 403 に理由のコードを付けるため、`forbiddenError` に `details` を足す（共有 package の小さな変更） |
| web の `getUser` は React の `cache()` で包み、ページとヘッダーで 1 回の取得にしている（`apps/web/src/features/user/get-user.ts`） | プランも同じ形で取る |
| `@repo/events` の `EVENT_NAMES` はメモの 4 つだけ | 広告・上限のイベントを足す |
| web は `@repo/api-schema` 以外の `@repo/*` を import できない | web は `@repo/domain` の `getEntitlements` を呼べない。api が結果を返す（domain の README の「純粋関数の結果は API が計算結果をレスポンスに含める」と同じ） |

## プランの持ち方

### 最小の方法：`users` テーブルの `plan` カラム

依頼にあった「`users` テーブルにプランを持たせる最小の方法」は次のとおり。

```ts
/**
 * packages/db/src/drizzle/schema/user.ts に足す（案）
 */
plan: text("plan", { enum: PLANS }).notNull().default("free"),
planEndsAt: timestamp("plan_ends_at", { mode: "date", precision: 3 }),
```

- `CHECK`（`users_plan_check`）は既存と同じく `joinSqlValues(PLANS)` で作る。既存の行は default で `free` になるので、マイグレーションは `ADD COLUMN ... DEFAULT 'free' NOT NULL` と `ADD CONSTRAINT ... CHECK` の 2 文で済む（`users` テーブルの行は少ないので、`NOT VALID` に分ける必要は無い）
- `plan_ends_at` カラムは期限つきの Pro（テスター・全員 Pro の期間の後始末）に使う。要らなければ `plan` カラムだけ

この案の費用：

| 費用 | 中身 |
| --- | --- |
| `User` 型への波及 | `User` 型に `plan` を足すと、`User` を組み立てている api のテストの fixture（8 ファイル以上）と、`UserRepository` の変換、admin のユーザー一覧の変換が変わる。並行で開発している全員の PR と衝突しやすい |
| 決済をつなぐとき | 状態（`active` / `past_due` など）・Stripe の ID・手で付けたか決済かを `users` テーブルに足すことになり、ユーザーの基本情報と課金の情報が混ざる。結局別のテーブルに移す |
| 履歴 | 上書きなので、いつ Pro になったかが残らない |

### 推奨：`user_subscriptions` テーブル

広告・収益の担当の要求（[engineering-requirements.md](../ads/engineering-requirements.md) の R2・R9）と同じ形にする。マイグレーションの手間は `users` テーブルの列を足すのと変わらず、`User` 型を触らない。

```mermaid
erDiagram
    users ||--o| user_subscriptions : "今のプラン（行が無ければ free）"
    users ||--o{ user_plan_changes : "変更の履歴（追記だけ）"

    user_subscriptions {
        serial id PK
        integer user_id FK "一意。ユーザーの削除で cascade"
        text plan "PLANS"
        text source "PLAN_SOURCES（manual / stripe）"
        timestamp starts_at
        timestamp ends_at "NULL は期限なし"
        text note "NULL 可"
    }
    user_plan_changes {
        serial id PK
        integer user_id FK "ユーザーの削除で cascade"
        text from_plan
        text to_plan
        text source
        text reason "NULL 可"
        timestamp changed_at
    }
```

- 無料のユーザーは行を作らない（全員分の行を作らずに済み、行が無い = 無料、と読める）
- `plan` カラムの `CHECK` は `PLANS` から、`source` カラムの `CHECK` は `PLAN_SOURCES` から作る
- 読み取りは `user_id` の一意の索引で 1 行。`findById` で `users` テーブルを読んでいる service でも、別の読み取りが 1 回増えるだけ
- **プランを access token（JWT）に入れない**（最長 15 分、変更が反映されない）。毎回 DB から読む

### 値の名前

依頼では `free` / `premium`、広告・収益の担当は `free` / `pro`。DB の `CHECK` 制約・API 契約・（後で）mobile に入るので、**マイグレーションの前に決める**（後から変えると `CHECK` の差し替えと API 契約の変更になる）。推奨は `pro`（広告・収益の担当の価格表・画面の文言と同じ。短い）。画面に出す名前（「Pro」「プレミアム」）は内部の値と別に決めてよい。

## 出し分けの置き場所

```mermaid
flowchart LR
    domain["@repo/domain<br/>PLANS / PLAN_LIMITS / PLAN_LIMIT_ERROR_CODES<br/>resolvePlan() / getEntitlements()"]
    repo["api の Repository<br/>user_subscriptions を読む<br/>今日の新しい挑戦を数える"]
    service["api の service<br/>上限の強制（403 + details）"]
    planApi["GET /api/user/plan<br/>プラン・できること・今日の残り"]
    schema["@repo/api-schema<br/>z.enum(PLANS) とレスポンス"]
    web["web<br/>getPlan()（cache）→ 鍵の印・残りの数・AdSlot"]

    repo --> service
    domain --> service
    service --> planApi
    schema --> planApi
    planApi --> web
    schema --> web
```

### `@repo/domain`

| 置き場所 | 名前 | 中身 |
| --- | --- | --- |
| `src/const/plan.ts` | `PLANS` / `PLAN_SOURCES` | `["free", "pro"]` / `["manual", "stripe"]` |
| `src/const/plan.ts` | `PLAN_LIMITS` | 無料の上限（新しい問題 1 日 2、単語カード 200 枚、復習 1 日 20 枚）。数値は仮で、ここだけを変えれば api と web の両方が変わる |
| `src/const/plan.ts` | `PLAN_LIMIT_ERROR_CODES` | `daily_new_passage_limit` / `vocabulary_card_limit` / `vocabulary_daily_review_limit` / `grammar_chapter_locked` / `detailed_analytics` |
| `src/types/plan.ts` | `Plan` / `PlanSource` / `UserSubscription` / `Entitlements` | 型は定数から導出する |
| `src/rules/plan.ts` | `resolvePlan({ subscription, now, promoProUntil })` | 期限を過ぎた行・行が無い → `free`。全員 Pro の期間中 → `pro` |
| `src/rules/plan.ts` | `getEntitlements(plan)` | `showAds`・`dailyNewPassageLimit`（null は無制限）・`canAnswerChapter(requiredPlan)`・`canChangePlaybackRate` など |
| `src/rules/plan.ts` | `canStartNewPassage(entitlements, usedToday)` など | 判定だけ。数は service が数えて渡す（domain の README の「取得は service、判定は rules」） |

### api

| 層 | ファイル（案） | 中身 |
| --- | --- | --- |
| Repository | `src/repository/user-subscription-repository.ts`（interface）・`drizzle/user-subscription-repository.ts` | `findByUserId`、`upsert`（コマンドから）、履歴の追記 |
| Service | `src/service/plan-service.ts` | `getUserPlan(userId, repo, deps: { now, promoProUntil })` → プラン・できること・今日の残り。ほかの service はこれを呼んでから判定する |
| Controller / Router | `src/controller/user/get-plan.ts`、`user-router.ts` に `GET /plan` | |
| env | `PLAN_PROMO_PRO_UNTIL`（任意。ISO の日時） | 全員 Pro の期間。行を作らずに済む（R10） |
| `@repo/errors` | `forbiddenError(message, details?)` | `badRequestError` と同じく `details` を受ける |

強制する場所：

| 機能 | service | 無料で超えたとき |
| --- | --- | --- |
| 新しい問題の挑戦 | `startAttempt`（`attempt-service.ts`）の、挑戦中が無く新しく作る直前 | 403 `daily_new_passage_limit`。解いたことのある問題・挑戦中の再開は数えない |
| 単語カードの保存・復習 | 単語帳の service | 403 `vocabulary_card_limit` / `vocabulary_daily_review_limit` |
| 文法の確認問題・章末テスト | 文法の答えの service（[文法の教材](./grammar-content-design.md)） | 403 `grammar_chapter_locked`。読むのは無料 |
| 学習パスの有料の章のマス | 学習パスの service（[学習パス](./learning-path-design.md)） | 403 にはせず、`is_locked` / `state: "locked"` で返す |
| 読み上げの速度など | 止めない（音声は作り置き。web の表示で出し分ける） | ― |

「今日の新しい挑戦」の数え方は広告・収益の担当のメモ（[上限の数え方](../ads/engineering-requirements.md#上限の数え方)）のとおり（`reading_attempts` テーブルの `started_at` カラムを利用者のタイムゾーンの今日の範囲で数え、その問題に今日より前の挑戦が無いものだけ）。同時に 2 つ始めると 1 つ超えうるが、ゆるい上限として許す。

### `@repo/api-schema`

| ファイル | 中身 |
| --- | --- |
| `src/api-schema/plan.ts`（新） | `planSchema = z.enum(PLANS)`、`getUserPlanResponseSchema`（`plan`・`ends_at`・`entitlements`・`usage: { daily_new_passages: { used, limit } }`） |
| `src/api-schema/event.ts` | `createEventRequestSchema` の `z.enum` に広告・アップセルのイベントを足す（`@repo/events` の `EVENT_NAMES` にも） |
| `src/api-schema/common.ts` | 403 の `details[0].code` に `PLAN_LIMIT_ERROR_CODES` の値が入ることを型にする（web が案内を出し分けるため） |

### web

| 置き場所 | 中身 |
| --- | --- |
| `src/features/plan/plan.api.ts` | `server-only`。`GET /api/user/plan` |
| `src/features/plan/get-plan.ts` | `cache()` で包んだ `getPlan()`。**ログインしていない（cookie が無い）ときは API を呼ばずに無料として返す**（文法の解説書の公開ページで使うため） |
| `src/components/features/plan/` | 鍵の印、上限の案内（復習・単語帳・Pro の順に並べる）、残りの数の表示 |
| `src/app/settings/plan/page.tsx`（後で） | 今のプランと比較表 |

web の部品は `entitlements` と `usage` を props で受けて描くだけにし、「無料なら 2 問まで」のような判定を web に書かない（上限の数値を変えたときに web がずれないように）。

## 広告の枠の部品

広告・収益の担当の要求（A1〜A10）を web の既存の構成に当てはめた置き場所。

```mermaid
flowchart TD
    page["画面（Server）<br/>AdSlot に位置の ID（result_footer など）だけを渡す"]
    slot["components/features/ads/AdSlot.tsx（Server）<br/>getPlan() で showAds を見る<br/>設定の順に配信元を試す"]
    config["features/ads/ad-placements.ts<br/>位置 → 配信元の順・高さ"]
    house["features/ads/sources/house.ts<br/>自社の枠の一覧（Pro の案内）"]
    script["features/ads/sources/adsense.ts（後で）"]
    card["components/features/ads/AdCard.tsx（Server）<br/>ネイティブの枠の見た目"]
    frame["components/features/ads/ScriptAdFrame.tsx（Client・後で）<br/>高さを確保した箱に配信元のスクリプト"]
    track["components/features/ads/AdImpression.tsx（Client）<br/>半分以上・1 秒以上見えたら 1 回 ad_impression<br/>閉じる（その日は出さない）"]

    page --> slot
    slot --> config
    slot --> house
    slot --> script
    slot --> card
    slot --> frame
    card --> track
```

| 決めたこと | 理由 |
| --- | --- |
| `AdSlot` は Server Component | プランの判定（`getPlan()`）を server で済ませ、Pro には HTML も JS も送らない（A3）。自社の枠の中身も server で選ぶ |
| 見えたか・閉じたかだけ Client（`AdImpression`） | IntersectionObserver と localStorage が要る。イベントは既存の `trackEvent`（`src/libs/event-tracker.ts`）で送る |
| 位置の ID・配信元の順は web の定数（`features/ads/ad-placements.ts`） | 位置は web の画面の概念で、api も domain も知らなくてよい。差し替えはこの 1 ファイル（A1） |
| 外部の配信元は env（`NEXT_PUBLIC_ADSENSE_CLIENT_ID` など。web の `src/env.ts`）が無ければ順から外す | ローカルは自社の枠だけで動く（A5） |
| 外部のスクリプトは `ScriptAdFrame` の中で、表示したときにだけ読み込む | root layout で全員に読み込まない（A3）。今は作らない |
| 枠の高さは位置ごとに固定し、`AdSlot` が先に箱を描く | 読み込みでレイアウトがずれないように（A4） |

置く位置は 4 つ（`result_footer` / `home_aside` / `list_inline` / `grammar_chapter_end`。[in-app-ads.md](../ads/in-app-ads.md)）。どれも既存の画面の 1 行の追加で済む（`list_inline` だけは問題一覧の 5 行目の後に差し込むので、`PassageList` の描き方を少し変える）。

## ローカルでの切り替え

| 方法 | 中身 |
| --- | --- |
| コマンド | `packages/db/drizzle/set-user-plan.ts` と `packages/db/package.json` の `user:set-plan`（`admin:create` と同じ形）。例：`pnpm --filter @repo/db user:set-plan --email alice@dev.local --plan pro [--until 2027-01-31] [--note テスター]`（`DATABASE_URL` が無ければ `buildConnectionString` の既定でローカルの dev DB に繋ぐ。`admin:create` と同じ）。`--plan free` は行を消す。どちらも `user_plan_changes` テーブルに追記する。本番で手で付けるときは、`admin:create` と同じく GitHub Actions を用意する |
| seed | dev ユーザーの bob を Pro にする（alice は無料のまま）。web の dev ログイン（`/api/dev/login?as=alice|bob`）で両方を試せる |
| 全員 Pro | api の env `PLAN_PROMO_PRO_UNTIL` |

## step の切り方の案

| step | 中身 | 触る所 | 先に要るもの |
| --- | --- | --- | --- |
| plan-1 | domain の定数と規則・テスト、`user_subscriptions` / `user_plan_changes` テーブル、Repository、`GET /api/user/plan`、コマンドと seed、`forbiddenError` の `details` | `packages/domain` / `packages/db` / `packages/errors` / `packages/schema` / `apps/api` | なし |
| plan-2 | 挑戦の開始の上限の強制と、web の上限の案内・残りの数 | `apps/api`（attempt-service）/ `apps/web`（問題一覧・開始の確認） | plan-1、テーマの置き換え |
| plan-3 | `AdSlot`（自社の枠だけ）と 4 か所への設置、広告・アップセルのイベント | `apps/web` / `packages/events` / `packages/schema` | plan-1 |
| plan-4 | 単語帳の上限、詳しい分析の出し分け | `apps/api` / `apps/web` | plan-1、分析の画面の設計 |

文法の確認問題の上限（`grammar_chapter_locked`）は文法の step（grammar-4）の中で入れる。

## 決めてほしいこと

| # | 決めること | 推奨 | 決める人 |
| --- | --- | --- | --- |
| 1 | プランの置き場所 | `user_subscriptions` テーブル（`users` テーブルの列にしない） | オーナー |
| 2 | 内部の値の名前 | `free` / `pro`（マイグレーションの前に決める） | オーナー |
| 3 | 上限の数値 | 広告・収益の担当の案（1 日 2 問など）。domain の定数 1 か所なので後で変えられる | オーナー |
| 4 | 公開の最初の期間を全員 Pro にするか | する場合は env で期限を渡す | オーナー |
| 5 | テンプレートの `MEMBERSHIP_TIERS` / `canShareMemo` を消すか | メモの見本の片付けと一緒に消す（プランと紛らわしい） | ディレクタ |
