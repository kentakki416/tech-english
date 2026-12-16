# step2: 申し込みと解約の画面（M8-2・web）

step1（M8-1・#319）で、api に申し込み（`POST /api/billing/checkout-session`）・完了した申し込みの読み出し（`GET /api/billing/checkout-session/:id`）・支払いの管理（`POST /api/billing/portal-session`）と、プランの API（`GET /api/user/plan`）の `subscription`・`checkout` ができた。この step では web に、最終確認画面（`/settings/plan/checkout`）・完了画面（`/settings/plan/checkout/complete`）を作り、プランの画面（M5-5）から申し込みと支払いの管理（Customer Portal）へ 1 回の操作で行けるようにする。

文面は `checkout-confirmation.md` を正とし、C1〜C8 を画面で満たす。C9（退会での解約）は step1 で済み、C10（テスト環境での通しの録画）は Stripe の鍵が入ってから撮る。

次の step（M8-3）は体験の終わりの知らせと領収書。この step はプランの画面の購読の状態の文までで、知らせは出さない。

## 目次

- [対象画面・呼び出し API](#対象画面呼び出し-api)
  - [画面（Next.js Route）](#画面nextjs-route)
  - [呼び出す API](#呼び出す-api)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [画面の状態](#画面の状態)
  - [プランの画面](#プランの画面)
  - [最終確認画面](#最終確認画面)
  - [完了画面](#完了画面)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [次の step での利用](#次の-step-での利用)

## 対象画面・呼び出し API

### 画面（Next.js Route）

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/settings/plan` | Server + Client（申し込みの選択・支払いの管理のフォーム） | 今のプランの文を購読の状態（体験中・解約の予約中・支払いの失敗）で出し分ける。申し込みの区画を `checkout.block_reason` で出し分け、始められるなら月額・年額の 2 つのリンク。購読があれば「支払いの管理を開く」 |
| `/settings/plan/checkout?interval=month\|year` | Server + Client（同意とボタン） | 最終確認画面。6 つの事項の表 → 同意 → 「Stripe の支払い画面へ進む」「戻る」 |
| `/settings/plan/checkout/complete?interval=…&session_id=cs_…` | Server | 完了画面。次の請求の日時と金額・解約の方法 |

Checkout で「戻る」を押したとき（`cancel_url`）と Customer Portal から戻ったとき（`return_url`）は、step1 の api がプランの画面（`/settings/plan`）に戻す。戻った画面は今のプランを読み直して出すので、専用の画面は作らない。

### 呼び出す API

| メソッド / パス | 呼び出すタイミング | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/user/plan` | プランの画面・最終確認画面を開いたとき | Server Component（`planApi.get`） | 必須 |
| `GET /api/user` | 同上（タイムゾーン） | Server Component（`getUser`） | 必須 |
| `POST /api/billing/checkout-session` | 最終確認画面で「Stripe の支払い画面へ進む」を押したとき | Server Action | 必須 |
| `GET /api/billing/checkout-session/:id` | 完了画面を開いたとき | Server Component | 必須 |
| `POST /api/billing/portal-session` | プランの画面で「支払いの管理を開く」を押したとき | Server Action | 必須 |

## 参考モック

モックなし（理由：既存の部品〈`Panel`・`Button`・`ButtonLink`・`SubmitButton`〉とトークンだけで組む。文面は `checkout-confirmation.md` が正で、画面の決まり 1〜9 に従う）。

- レイアウト：プランの画面と同じ `max-w-2xl` の 1 列。表は `Panel` の中の `dl`（項目名と内容の 2 列。375px では縦に積む）
- ボタン：主要ボタンは「Stripe の支払い画面へ進む」（primary）。「戻る」は secondary。プランの画面の月額・年額は同じ重さ（どちらも secondary）にし、どちらも選んだ状態にしない（画面の決まり 5）
- キャラクターと広告は出さない（画面の決まり 9）

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step1（M8-1、#319） | 上の 4 つの API と `subscription`・`checkout` | マージ済み |
| M5-5（#285） | プランの画面 | マージ済み。今のプランの文と申し込みの区画を作り替える |
| M7-4（#288） | `/legal/terms`・`/legal/privacy`・`/legal/commerce-disclosure` | マージ済み |
| Stripe のテスト環境の鍵（D175 (5)） | Checkout と Portal の実物 | **未設定**。鍵が無いと 3 つの決済の API は 503。画面は 503 の表示まで作り、Stripe の通しは鍵の後に撮る |

## 処理フロー

```mermaid
sequenceDiagram
    actor User as 利用者
    participant Plan as プランの画面
    participant Confirm as 最終確認画面
    participant Action as Server Action
    participant API as api
    participant Stripe as Stripe

    User->>Plan: 開く
    Plan->>API: GET /api/user/plan
    API-->>Plan: plan・subscription・checkout
    User->>Plan: 「年額で申し込む」
    Plan->>Confirm: /settings/plan/checkout?interval=year
    Confirm->>API: GET /api/user/plan（block_reason・体験を使えるか）
    Note over Confirm: 開いた時刻から体験の終わりを決めて 6 つの事項を出す
    User->>Confirm: 同意を入れて「Stripe の支払い画面へ進む」
    Confirm->>Action: interval・画面に出した体験の終わり
    Action->>API: POST /api/billing/checkout-session
    API-->>Action: url・has_trial・trial_ends_at
    alt 画面に出した内容（体験の有無と終わりの分）と同じ
        Action-->>User: Stripe Checkout へ移る
    else 違う
        Action-->>Confirm: Session の内容と url
        Note over Confirm: 表を Session の内容に直して知らせ、もう一度押すと同じ url へ移る
    end
    User->>Stripe: カードを入れて申し込む
    Stripe-->>User: /settings/plan/checkout/complete?session_id=…
    User->>API: GET /api/billing/checkout-session/:id（完了画面）
```

### 処理の流れ

1. プランの画面で `GET /api/user/plan` を読み、今のプランの文を `describeCurrentPlan` で作る（購読があれば状態で出し分ける）
2. 申し込みの区画を `checkout.block_reason` で出し分ける（`promo_period` は期間の終わりの日、`billing_unavailable` は「受付はまだ」、`subscription_ongoing` は出さない、`null` は月額・年額のリンク）
3. 最終確認画面で `interval` を検証し（無効ならプランの画面へ）、`block_reason` が `promo_period`・`subscription_ongoing` ならプランの画面へ redirect する（C5）
4. 開いた時刻と `checkout.is_yearly_trial_available` から、画面に出す申し込みの内容（`CheckoutQuote`：体験の有無・体験の終わり）を `buildCheckoutQuote` で決め、`buildCheckoutTermsRows` で 6 つの事項の行を作る
5. 同意を入れるまでボタンを押せなくする（C3）。押したら Server Action が同意と `interval` を検証し、`POST /api/billing/checkout-session` を呼ぶ（503・409 は理由ごとの文を返す）
6. 返った `has_trial`・`trial_ends_at` が画面に出した内容と同じ（`isSameCheckoutQuote`。体験の終わりは分まで）なら、返った `url` へ redirect する（C2・C4）
7. 違えば redirect せずに Session の内容と `url` を返し、画面は表を Session の内容で作り直して知らせる。もう一度押すと、新しい Session を作らずにその `url` へ移る
8. Stripe から完了画面に戻ったら、`session_id` を検証して `GET /api/billing/checkout-session/:id` を読み、次の請求の日時と金額・解約の方法を出す（C7。404・503 は理由の文とプランの画面へのリンク）
9. プランの画面の「支払いの管理を開く」は Server Action で `POST /api/billing/portal-session` を呼び、返った `url` へ redirect する（C8。404・503 は理由の文）

## 画面の状態

### プランの画面

| 状態（作り方） | 今のプランの文 | 申し込みの区画 | 支払いの管理 |
| --- | --- | --- | --- |
| Free（行なし） | 無料で使えます | 月額・年額のリンク（年額は体験を使えるなら「7 日間の無料体験つき」） | なし |
| 公開記念の期間（`PLAN_PROMO_PRO_UNTIL` が未来） | {終わり} まで。過ぎると Free に戻ります | 「公開記念の期間中は全員が Pro を使えます（{終わり} まで）」（C5） | 購読があれば出す |
| 鍵なし（`billing_unavailable`） | 行のとおり | 「お支払いの受付は、まだ始めていません…」 | 購読があれば出す（押すと 503 の文） |
| Pro 月額・年額（`active`） | 月額（年額）。次の請求は {期間の終わり} | 出さない（`subscription_ongoing`） | 出す |
| 体験中（`trialing`） | 年額・無料体験中。{体験の終わり} に 7,800 円（税込）を請求します | 出さない | 出す |
| 解約の予約中（`active` + `cancel_at_period_end`） | 月額（年額）。解約を予約しています。{期間の終わり} に Free に戻ります | 出さない | 出す |
| 体験中に解約（`trialing` + `cancel_at_period_end`。Q23 で Free） | 無料体験を解約しました。料金はかかりません | 出さない（体験の終わりまで `subscription_ongoing`） | 出す |
| 支払いの失敗（`past_due`） | お支払いに失敗しました。「支払いの管理」でカードを確かめてください | 出さない | 出す |

### 最終確認画面

| 状態 | 表示 |
| --- | --- |
| 開いた直後 | 題・リード・6 つの事項の表・同意（外れている）・特商法の表記・ボタン（押せない）・戻る・確定の場所の文 |
| 同意を入れた | ボタンを押せる |
| 送信中 | ボタンを「移動しています…」にして押せなくする。移るまで押せないまま |
| 内容が変わった | 表を Session の内容に直し、表の上に知らせ（`role="alert"`）。ボタンは同じ url へ移る |
| 503 | お支払いの受付は、まだ始めていません。料金はかかっていません |
| 409 `promo_period` / `subscription_ongoing` / その他の失敗 | 理由の文とプランの画面へのリンク |

### 完了画面

| 状態 | 表示 |
| --- | --- |
| 読めた | 題「お申し込みが完了しました」・プラン・次の請求（{日時} に {金額} 円〈税込〉）・解約・領収書の文・ホームへ |
| `session_id` が無い・形が違う・404 | 申し込みを確かめられませんでした。プランの画面で今のプランを確かめてください |
| 503 | いまは申し込みの内容を読めません。プランの画面で今のプランを確かめてください |

## 設計方針

- **最終確認画面は `GET /api/user/plan` だけで描き、Checkout Session は「進む」で作る**。開いただけで Stripe の顧客と Session を作らない（GET に副作用を持たせない）。鍵の無い環境でも 3 つの文面を開いて確かめられる
- **体験の終わりは、画面に出した時刻と Session の時刻を比べて合わせる（C2）**。api は Session を作った時刻の 7 日後を `trial_end` にするので、画面を開いた時刻から出した時刻と分が違うことがある。違えば Stripe へ移さずに表を Session の時刻で出し直し、もう一度押すとその Session の url へ移る（新しい Session を作るとまた時刻がずれるため）。体験の有無が違うとき（DB にまだ体験の記録が無いが Stripe にはある）も同じ。比べるのは分まで（画面は分まで出す）
  - 採らない案：api が画面の時刻を受け取って `trial_end` にする。step1 の契約を変え、利用者が体験の長さを決められる入口になるので、範囲を web に留める
- **連打で Session を 2 つ作らない**。送信中と、redirect で移るまでの間はボタンを押せなくする（form の `onSubmit` で 2 回目を止める）。api も作るたびに前の Session を閉じる
- **Stripe.js を読み込まない（C4）**。web は api が返した url へ移るだけ
- **月額・年額は前の画面で選ばせ、最終確認画面では選んだ 1 つだけを出す（画面の決まり 5）**。プランの画面の 2 つのリンクは同じ重さにする
- **金額と体験の日数は `@repo/domain` の定数を正にする**。`BILLING_PRICES_YEN`（月額 980・年額 7,800）を足し、`YEARLY_TRIAL_DAYS` と一緒に `@repo/api-schema` から再 export する。api の Checkout の文（`checkout-text.ts`）も同じ定数から作る（Stripe の Price の金額と合わせる所を 1 か所にする）
- **日時は利用者のタイムゾーン（`users` テーブルの `timezone` カラム）で、分まで出す**（`formatDateTimeInTimeZone`）
- **毎月の更新日が 29〜31 日なら「その日が無い月は月末」を足す**（Stripe は短い月の末日に請求する）
- **完了画面は webhook を待たずに Stripe から読む**（step1 の `GET /api/billing/checkout-session/:id`）。プランの画面は webhook の後に Pro になる
- **Stripe の env を production で必須にするのは、オーナーが鍵を入れた後**（入れる前に必須にすると本番の api が起動しない）。この step では変えない

## 対応内容

### `domain/core/src/const/plan.ts`

```typescript
export const BILLING_PRICES_YEN = {
  month: 980,
  year: 7800,
} as const satisfies Record<(typeof BILLING_INTERVALS)[number], number>
```

### `domain/api-schema/src/api-schema/billing.ts`

```typescript
export { BILLING_PRICES_YEN, CHECKOUT_BLOCK_ERROR_CODES, YEARLY_TRIAL_DAYS } from "@repo/domain"
```

### `apps/api/src/lib/checkout-text.ts`

```typescript
const PRICE_LABELS: Record<BillingInterval, string> = {
  month: `月額 ${BILLING_PRICES_YEN.month.toLocaleString("ja-JP")} 円`,
  year: `年額 ${BILLING_PRICES_YEN.year.toLocaleString("ja-JP")} 円`,
}
```

### `apps/web/src/libs/format.ts`

```typescript
export const formatDateInTimeZone = (dateTime: string, timeZone: string): string => {
  const [datePart] = formatDateTimeInTimeZone(dateTime, timeZone).split(" ")
  return datePart
}
```

### `apps/web/src/features/billing/billing.api.ts`（新規）

```typescript
import "server-only"

import {
  type CreateCheckoutSessionRequest,
  type CreateCheckoutSessionResponse,
  createCheckoutSessionResponseSchema,
  type CreatePortalSessionResponse,
  createPortalSessionResponseSchema,
  type GetCheckoutSessionResponse,
  getCheckoutSessionResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const billingApi = {
  createCheckoutSession: async (body: CreateCheckoutSessionRequest): Promise<CreateCheckoutSessionResponse> =>
    createCheckoutSessionResponseSchema.parse(await apiClient.post<unknown>("/api/billing/checkout-session", body)),
  createPortalSession: async (): Promise<CreatePortalSessionResponse> =>
    createPortalSessionResponseSchema.parse(await apiClient.post<unknown>("/api/billing/portal-session", {})),
  getCheckoutSession: async (sessionId: string): Promise<GetCheckoutSessionResponse> =>
    getCheckoutSessionResponseSchema.parse(await apiClient.get<unknown>(`/api/billing/checkout-session/${encodeURIComponent(sessionId)}`)),
}
```

### `apps/web/src/features/billing/checkout.ts`（新規・純関数）

```typescript
import { BILLING_PRICES_YEN, type CreateCheckoutSessionRequest, type CreateCheckoutSessionResponse, createCheckoutSessionRequestSchema, errorResponseSchema, type GetCheckoutSessionResponse, YEARLY_TRIAL_DAYS } from "@repo/api-schema"

import { ApiClientError } from "@/libs/api-client"
import { formatDateInTimeZone, formatDateTimeInTimeZone, formatMonthDayInTimeZone } from "@/libs/format"

export type CheckoutInterval = CreateCheckoutSessionRequest["interval"]

export type CheckoutQuote = { hasTrial: boolean, quotedAt: string, trialEndsAt: string | null }

export type CheckoutTermsRow = { label: string, strongText: string | null, text: string | null }

export type CheckoutFailure = "billing_unavailable" | "error" | "promo_period" | "subscription_ongoing"

const MILLISECONDS_PER_MINUTE = 60_000
const MILLISECONDS_PER_DAY = 86_400_000

export const parseCheckoutInterval = (value: string | string[] | undefined): CheckoutInterval | null => {
  const parsed = createCheckoutSessionRequestSchema.shape.interval.safeParse(value)
  return parsed.success ? parsed.data : null
}

export const buildCheckoutQuote = ({ interval, isYearlyTrialAvailable, now }: { interval: CheckoutInterval, isYearlyTrialAvailable: boolean, now: Date }): CheckoutQuote => {
  const hasTrial = interval === "year" && isYearlyTrialAvailable
  return {
    hasTrial,
    quotedAt: now.toISOString(),
    trialEndsAt: hasTrial ? new Date(now.getTime() + YEARLY_TRIAL_DAYS * MILLISECONDS_PER_DAY).toISOString() : null,
  }
}

export const isSameCheckoutQuote = (quote: Pick<CheckoutQuote, "hasTrial" | "trialEndsAt">, created: Pick<CreateCheckoutSessionResponse, "has_trial" | "trial_ends_at">): boolean => {
  if (quote.hasTrial !== created.has_trial) return false
  if (quote.trialEndsAt === null || created.trial_ends_at === null) return quote.trialEndsAt === created.trial_ends_at
  return Math.floor(Date.parse(quote.trialEndsAt) / MILLISECONDS_PER_MINUTE) === Math.floor(Date.parse(created.trial_ends_at) / MILLISECONDS_PER_MINUTE)
}

export const buildCheckoutTermsRows = (interval: CheckoutInterval, quote: CheckoutQuote, timeZone: string): CheckoutTermsRow[] => { /* 下の文面の表のとおり */ }

export const classifyCheckoutFailure = (error: unknown): CheckoutFailure => {
  if (!(error instanceof ApiClientError)) return "error"
  if (error.status === 503) return "billing_unavailable"
  if (error.status !== 409) return "error"
  const code = errorResponseSchema.safeParse(error.body).data?.details?.[0]?.code
  return code === "promo_period" || code === "subscription_ongoing" ? code : "error"
}

export const buildCheckoutCompleteRows = (session: GetCheckoutSessionResponse, timeZone: string): CheckoutTermsRow[] => { /* プラン・次の請求・解約 */ }
```

`buildCheckoutTermsRows` の文は `checkout-confirmation.md` の「文面：月額」「文面：年額（無料体験あり）」「文面：年額（無料体験なし）」の表をそのまま写す。値は次のとおり埋める。

| 値 | 埋め方 |
| --- | --- |
| {更新の日} | `quotedAt` の日（利用者のタイムゾーン）。29〜31 日なら「（{日}日が無い月は月末）」を足す |
| {更新の月日} | 体験ありは `trialEndsAt`、ほかは `quotedAt` の月日（`formatMonthDayInTimeZone`） |
| {今日} | `quotedAt` の日付（`formatDateInTimeZone`） |
| {体験の終わる日時} | `trialEndsAt`（`formatDateTimeInTimeZone`） |
| 金額 | `BILLING_PRICES_YEN`。月額の 1 年の目安は ×12 |

### `apps/web/src/features/plan/plan-page.ts`

`describeCurrentPlan(userPlan, timeZone)` を足し、プランの画面は `describePlanPeriod` の代わりにこれを使う。購読（`subscription`）が `trialing`・`active`・`past_due` のときは「プランの画面」の表の文、ほかは `describePlanPeriod` の文を返す。

### `apps/web/src/app/(with-nav)/settings/plan/checkout/actions.ts`（新規）

```typescript
"use server"

import { redirect } from "next/navigation"
import { z } from "zod"

import { billingApi } from "@/features/billing/billing.api"
import { type CheckoutFailure, classifyCheckoutFailure, isSameCheckoutQuote, parseCheckoutInterval } from "@/features/billing/checkout"

export type StartCheckoutState =
  | { status: "idle" }
  | { failure: CheckoutFailure, status: "failed" }
  | { hasTrial: boolean, status: "quote_changed", trialEndsAt: string | null, url: string }

const quotedTrialEndsAtSchema = z.string().datetime().nullable()

export const startCheckoutAction = async (_prevState: StartCheckoutState, formData: FormData): Promise<StartCheckoutState> => {
  const interval = parseCheckoutInterval(formData.get("interval")?.toString())
  const quotedTrialEndsAt = quotedTrialEndsAtSchema.safeParse(formData.get("quoted_trial_ends_at") || null)
  if (formData.get("agreement") !== "on" || interval === null || !quotedTrialEndsAt.success) return { failure: "error", status: "failed" }

  let created
  try {
    created = await billingApi.createCheckoutSession({ interval })
  } catch (error) {
    return { failure: classifyCheckoutFailure(error), status: "failed" }
  }
  const quote = { hasTrial: quotedTrialEndsAt.data !== null, trialEndsAt: quotedTrialEndsAt.data }
  if (!isSameCheckoutQuote(quote, created)) return { hasTrial: created.has_trial, status: "quote_changed", trialEndsAt: created.trial_ends_at, url: created.url }
  redirect(created.url)
}
```

### `apps/web/src/app/(with-nav)/settings/plan/checkout/page.tsx`（新規）

```tsx
export default async function CheckoutPage({ searchParams }: Props) {
  const [[user, userPlan], { interval: intervalParam }] = await Promise.all([
    Promise.all([getUser(), planApi.get()]).catch(redirectIfSessionRejected),
    searchParams,
  ])
  const interval = parseCheckoutInterval(intervalParam)
  const blockReason = userPlan.checkout.block_reason
  if (interval === null || blockReason === "promo_period" || blockReason === "subscription_ongoing") redirect("/settings/plan")

  const quote = buildCheckoutQuote({ interval, isYearlyTrialAvailable: userPlan.checkout.is_yearly_trial_available, now: new Date() })
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">お申し込み内容の最終確認</h1>
      <p className="mt-2 text-sm text-fg-muted">以下の内容で tech-english Pro を申し込みます。内容を確かめてから進んでください。</p>
      <CheckoutConfirmationForm interval={interval} quote={quote} timeZone={user.timezone} />
    </main>
  )
}
```

### `apps/web/src/components/features/billing/CheckoutConfirmationForm.tsx`（新規・Client）

- `useActionState(startCheckoutAction, { status: "idle" })`。`quote_changed` のときは表を Session の内容（`hasTrial`・`trialEndsAt`）で作り直し、表の上に知らせを出す
- 表は `CheckoutTermsList`（`dl`）。同意の `input type="checkbox" name="agreement"`（最初は外す）。`label` に利用規約とプライバシーポリシーのリンク（`target="_blank"`）。特商法の表記のリンクも別のタブ
- ボタン：`quote_changed` 以外は `SubmitButton`（`disabled={!isAgreed}`、`pendingLabel="移動しています…"`）。`quote_changed` は `Button`（`onClick` で `window.location.assign(state.url)`）。どちらも 1 回押したら移るまで押せない
- 「戻る」は `ButtonLink`（`/settings/plan`、secondary）。失敗は `role="alert"` で理由の文

### `apps/web/src/components/features/billing/CheckoutTermsList.tsx`（新規）

`CheckoutTermsRow[]` を `dl` で並べる（`sm:grid-cols-[9rem_1fr]`）。`strongText` は `font-bold text-fg`（本文と同じ大きさ。画面の決まり 3）。完了画面でも使う。

### `apps/web/src/app/(with-nav)/settings/plan/checkout/complete/page.tsx`（新規）

`session_id` を `getCheckoutSessionPathParamSchema` で検証し、`billingApi.getCheckoutSession` を読む。401 は `redirectIfSessionRejected`、404・503 は理由の文、読めたら `buildCheckoutCompleteRows` を `CheckoutTermsList` で出す。

### `apps/web/src/app/(with-nav)/settings/plan/actions.ts`（新規）と `BillingPortalForm.tsx`（新規・Client）

```typescript
export type OpenBillingPortalState = { failure: "billing_unavailable" | "error" | "not_found" | null }

export const openBillingPortalAction = async (): Promise<OpenBillingPortalState> => {
  let url
  try {
    ({ url } = await billingApi.createPortalSession())
  } catch (error) {
    return { failure: classifyPortalFailure(error) }
  }
  redirect(url)
}
```

### `apps/web/src/app/(with-nav)/settings/plan/page.tsx`

今のプランの文を `describeCurrentPlan` にし、申し込みの区画を `PlanCheckoutSection`（`block_reason` で出し分け、始められるなら月額・年額のカード）、購読があれば「支払いの管理」の区画（`BillingPortalForm`）を出す。

### `apps/web/src/app/(with-nav)/settings/plan/checkout/loading.tsx`（新規）

題・リード・表・ボタンの形の骨組み（プランの画面の `loading.tsx` と同じ部品）。

## 動作確認

### テスト

| 区分 | 置き場所 | ケース |
| --- | --- | --- |
| 純関数 | `apps/web/test/features/billing/checkout.test.ts` | 正常系：月額・年額（体験あり・なし）の 6 つの事項の文（タイムゾーンで日付が変わる境目を含む）、31 日の更新日の注、体験の終わりが同じ分なら同じ・違う分なら違う・体験の有無が違えば違う、`interval` の検証、完了画面の行（体験中・解約の予約） 異常系：503・409 の理由・ほかの失敗の分類 |
| 純関数 | `apps/web/test/features/plan/plan-page.test.ts` | `describeCurrentPlan` の体験中・体験中の解約・月額・年額・解約の予約・支払いの失敗・購読なし |
| コンポーネント | `apps/web/test/components/features/billing/CheckoutConfirmationForm.test.tsx` | 同意が外れている間はボタンを押せない、入れると押せる（C3）、6 つの事項がボタンより前に並ぶ（C1） |

```typescript
it("年額で体験ありなら、体験の終わる日時に請求することを料金の行の初めに出す", () => {
  const quote = buildCheckoutQuote({ interval: "year", isYearlyTrialAvailable: true, now: new Date("2027-01-01T05:32:10Z") })
  const rows = buildCheckoutTermsRows("year", quote, "Asia/Tokyo")
  expect(rows.find(row => row.label === "料金")).toEqual({
    label: "料金",
    strongText: "2027年1月8日 14:32 に 7,800 円（税込）を請求します",
    text: "無料体験の間（2027年1月1日〜2027年1月8日 14:32）は 0 円です。以後は 1 年ごとに 7,800 円（税込）",
  })
})

it("409 の details[0].code が promo_period なら promo_period", () => {
  const error = new ApiClientError(409, { details: [{ code: "promo_period", message: "", path: [] }], message: "Checkout is not available", type: "CONFLICT" })
  expect(classifyCheckoutFailure(error)).toBe("promo_period")
})
```

### D3 のシナリオ

自分の DB（`tech-english_dev_e1`）の `user_subscriptions` テーブル・`stripe_customers` テーブルの行と、api の `PLAN_PROMO_PRO_UNTIL` で状態を作る。鍵は入れない。

| シナリオ | データ | 確かめること |
| --- | --- | --- |
| Free・申し込める | alice の行なし、`PLAN_PROMO_PRO_UNTIL` 過去 | 鍵が無いので `billing_unavailable`。申し込みの区画は「受付はまだ」 |
| 最終確認画面の 3 つの文面 | URL を直に開く（`?interval=month`・`year`。体験なしは `stripe_customers` の `trial_used_at` を入れる） | 6 つの事項がボタンより上。同意が外れている間は押せない。Tab と Space と Enter だけで押せる |
| 503 | 同意を入れて押す | 「お支払いの受付は、まだ始めていません」 |
| 公開記念の期間 | `PLAN_PROMO_PRO_UNTIL` を未来 | プランの画面に期間の終わり、最終確認画面はプランの画面へ戻る（C5） |
| Pro の各状態 | `user_subscriptions` に `source='stripe'` の行（`active` 月額・年額、`trialing`、`cancel_at_period_end`、`past_due`） | 今のプランの文、申し込みの区画が出ない、支払いの管理（押すと 503 の文） |
| 完了画面 | `session_id` なし・形の違うもの・形の合うもの | 確かめられない文・503 の文 |
| Stripe.js | どの画面もネットワークに `js.stripe.com` が無い | C4 |

Stripe のテスト環境での通しの録画（C10）と、連打で Session が 1 つになること（Stripe のダッシュボードで確かめる）は、鍵が入ってから撮る。

## 次の step での利用

- **M8-3（体験の終わりの知らせと領収書）**：プランの画面の体験中の文の近くに、体験の終わる 3 日前からの知らせを足す
- **鍵の後**：C10 の録画、連打で Session が 1 つになることの確かめ、Stripe の Checkout のボタンの実際の文言に合わせて最終確認画面の「確定の場所」の文を直す、Stripe の env を production で必須にする
- 意図的に省いたもの：Checkout から戻ったことの知らせ（`cancel_url` に印が無く、プランの画面は今のプランを出し直すだけで足りる）、行動イベント（`checkout_started` など。step1 のとおり `user_plan_changes` テーブルが正）
