# 実装への要求（プラン・出し分け・広告の枠・計測）

エンジニア向け。プラン（Free / Pro）の持ち方、機能の出し分け（entitlement）の置き場所、広告の枠の部品の抽象、計測するイベントについて、**何を満たしてほしいか** をまとめる。実装の手順と step は、ディレクタが仕様に落とし、`design-feature` skill で機能の設計書にしてから書く。ここは設計書の材料。

前提：

- 決済は **いまはつながない**。ローカルで、プランを手で切り替えられればよい。後で Stripe をつなぐ前提で、つなぐときにテーブルや判定を作り直さずに済む形にする
- 線引きの中身（1 日 2 問など）は [pricing-and-plans.md](./pricing-and-plans.md)、広告の位置は [in-app-ads.md](./in-app-ads.md)
- 既存のコードの確かめた点（2026-12-03 の main）：`users` テーブルのカラムは `id` / `avatar_url` / `email` / `name` / `timezone` と日時だけで、プランのカラムは無い。`@repo/domain` の `MEMBERSHIP_TIERS`（bronze / silver / gold）と `canShareMemo` はテンプレートのメモの見本で、本サービスのプランとは関係ない。`@repo/events` の `EVENT_NAMES` はメモの 4 つだけ

## 目次

- [要求の一覧](#要求の一覧)
- [プランの持ち方](#プランの持ち方)
- [機能の出し分けの置き場所](#機能の出し分けの置き場所)
- [上限の数え方](#上限の数え方)
- [web にプランを渡す](#web-にプランを渡す)
- [広告の枠の部品](#広告の枠の部品)
- [計測するイベント](#計測するイベント)
- [Stripe をつなぐときに足すもの](#stripe-をつなぐときに足すもの)
- [決めてほしいこと](#決めてほしいこと)

## 要求の一覧

| # | 要求 | 優先 |
| --- | --- | --- |
| R1 | プランは `free` / `pro` の 2 つ。値の集合は `@repo/domain` を正本にする（`PLANS`）。DB の `CHECK` 制約と api-schema の `z.enum` はそこから作る | いま |
| R2 | プランは `users` テーブルの列ではなく、別のテーブル（`user_subscriptions` テーブル）に持つ。行が無ければ Free | いま |
| R3 | ローカルで、コマンド 1 つでユーザーのプランを切り替えられる（期限つきも可）。開発用のユーザーには Free と Pro の両方を seed で用意する | いま |
| R4 | 「このユーザーは何ができるか」の判定は `@repo/domain` の純粋関数 1 か所に置き、上限の数値も同じ場所の定数にする | いま |
| R5 | 上限の強制は api の service で行う。web の表示（鍵の印・残りの数）は api が返す値で描き、web が独自に判定しない | いま |
| R6 | api はプランと、今日の残りの数を web に返す | いま |
| R7 | 広告の枠は位置の ID だけを受ける部品にし、どの配信元が埋めるかは設定で決める。Pro には枠を描かず、外部のスクリプトも読み込まない | いま |
| R8 | 広告・アップセル・プランの変更・上限への到達をイベントで記録する | いま |
| R9 | プランの変更の履歴を Postgres に残す（イベントは取りこぼしうるため） | いま |
| R10 | 公開の最初の期間に全員を Pro 相当にできる（ユーザーごとの行を作らずに） | 公開前 |
| R11 | Stripe の Checkout・Customer Portal・webhook をつなぐ | 決済を始めるとき |
| R12 | 登録の流入元（UTM）を記録する。最初の訪問の UTM を Cookie に覚え、ユーザーを作るときに一緒に残す（行動イベントはログイン前の人を記録しないため）。Instagram から来た人の登録と Pro を数えるのに使う（[instagram-playbook.md](./instagram-playbook.md#測る指標)） | Instagram を始める前 |

## プランの持ち方

### `users` テーブルのカラムにしない理由

| 観点 | `users` テーブルに `plan` カラム | 別テーブル（`user_subscriptions` テーブル） |
| --- | --- | --- |
| 期限 | 「いつまで Pro か」を持てず、期限切れに Free へ戻す定期処理が要る | `ends_at` カラムを持ち、判定のときに現在時刻と比べるだけで済む |
| Stripe の状態 | 状態（active / trialing / past_due / canceled）、期間の終わり、Stripe の ID のカラムを `users` テーブルに足すことになり、ユーザーの基本情報と課金の情報が混ざる | 課金の情報はこのテーブルだけに閉じる |
| 手で付けた Pro と課金の Pro | 区別できない | `source` カラム（`manual` / `stripe`）で区別できる |
| 読む手間 | 1 回の読み取りで済む | 1 行の結合か、別の読み取りが要る。1 ユーザー 1 行で索引も張るので重くない |

### `user_subscriptions` テーブル（いま作るカラム）

1 ユーザー 1 行（`user_id` カラムに一意の索引）。行が無いユーザーは Free。

| カラム | 型 | 説明 |
| --- | --- | --- |
| `id` | serial | |
| `user_id` | integer | `users` テーブルへの外部キー。ユーザーの削除で cascade |
| `plan` | text | `PLANS` のどれか。いまは `pro` だけが入る（Free は行を作らない） |
| `source` | text | `manual`（手で付けた）/ `stripe`（決済）。`PLAN_SOURCES` を `@repo/domain` に置く |
| `starts_at` | timestamp | この行のプランが始まった時刻 |
| `ends_at` | timestamp（NULL 可） | 終わる時刻。NULL は期限なし（手で付けた Pro）。Stripe では今の請求期間の終わり |
| `note` | text（NULL 可） | 手で付けた理由（「テスター」「オーナー」など） |
| `created_at` / `updated_at` | | 既存の `timestamps` |

### `user_plan_changes` テーブル（履歴。追記だけ）

| カラム | 型 | 説明 |
| --- | --- | --- |
| `id` | serial | |
| `user_id` | integer | ユーザーの削除で cascade（削除したユーザーの記録を残す必要があるかは [legal-checklist.md](./legal-checklist.md#専門家に確かめる点) の #11。決済の記録は Stripe に残る） |
| `from_plan` / `to_plan` | text | |
| `source` | text | `manual` / `stripe` |
| `reason` | text（NULL 可） | 手のときのメモ、Stripe のときはイベントの種類 |
| `changed_at` | timestamp | |

`user_subscriptions` テーブルは上書きするので、いつ Pro になり、いつ外れたかは履歴のテーブルにしか残らない。分析用のイベント（`plan_changed`）も送るが、イベントは取りこぼしを許す作りなので、問い合わせへの対応や返金の確認の拠り所は Postgres に置く。

```mermaid
erDiagram
    users ||--o| user_subscriptions : "今のプラン（行が無ければ Free）"
    users ||--o{ user_plan_changes : "変更の履歴"
```

### ローカルで手で切り替える

- `admin:create` と同じ形のコマンドを `packages/db` に足す。例：`pnpm --filter @repo/db user:set-plan --email alice@dev.local --plan pro [--until 2027-01-31] [--note テスター]`。`--plan free` は行を消す。どちらも履歴の行を書く
- seed で開発用のユーザーに Free と Pro を 1 人ずつ用意する（dev ログインで両方を試せるように）
- admin のユーザーの詳細にプランを表示する（見るだけ）。admin から切り替える画面は、決済をつなぐまで作らない（コマンドで足りるため）

## 機能の出し分けの置き場所

```mermaid
flowchart LR
    domain["@repo/domain<br/>PLANS / PLAN_LIMITS<br/>resolvePlan()<br/>getEntitlements()"]
    api["api の service<br/>上限の強制（403）"]
    schema["api-schema<br/>プランと残りの数のレスポンス"]
    web["web<br/>鍵の印・残りの数・広告の枠"]
    db[("user_subscriptions テーブル<br/>reading_attempts テーブル など")]

    db --> api
    domain --> api
    api --> schema --> web
```

### `@repo/domain` に置くもの（型・定数・純粋関数だけ）

| 名前 | 中身 |
| --- | --- |
| `PLANS` | `["free", "pro"]` |
| `PLAN_SOURCES` | `["manual", "stripe"]` |
| `PLAN_LIMITS` | Free の上限の定数。新しい問題 1 日 2、単語カード 200 枚、復習 1 日 20 枚、文法の問題を解ける章（章の ID か順番で表す。文法の教材の設計が決まってから） |
| `resolvePlan({ subscription, now, promoUntil })` | 行・現在時刻・全員 Pro の期間から、今のプランを返す。`ends_at` カラムを過ぎた行は Free |
| `getEntitlements(plan)` | 機能ごとの可否と上限を返す（`showAds`、`dailyNewPassageLimit`、`canChangePlaybackRate`、`canSeeDetailedAnalytics` など） |

- 上限の数値は公開後に直すので、**この定数の 1 か所だけを変えれば api と web の両方が変わる**ようにする（web の文言の「1 日 2 問」も api が返す値から作る）
- 全員を Pro 相当にする期間（R10）は、api の env（例：`PLAN_PROMO_PRO_UNTIL`）で渡し、`resolvePlan` の引数にする。ユーザーごとに行を作らない（終わったときに行を消して回る処理が要らないように）

### api で強制するもの

| 機能 | 強制する場所 | Free で超えたとき |
| --- | --- | --- |
| 新しい問題への挑戦 | `startAttempt`（`apps/api/src/service/attempt-service.ts`）の、挑戦中が無く新しく作る直前 | 403。`details[0].code` を `daily_new_passage_limit` にする |
| 単語カードの保存 | 単語帳のカードを作る service | 403。`vocabulary_card_limit` |
| 単語の復習 | 復習を記録する service | 403。`vocabulary_daily_review_limit` |
| 文法の問題 | 文法の問題を始める service（文法の教材の設計が決まってから） | 403。`grammar_chapter_locked` |
| 読み上げの速度・段落ごと・ハイライト | 音声は作り置きなので api では止めない。**web の表示で出し分ける** | ― |
| 詳しい進捗分析 | 分析の API を Pro だけに返す | 403。`detailed_analytics` |

- 理由のコードは `@repo/domain` の定数（`PLAN_LIMIT_ERROR_CODES`）にし、web はこのコードで上限の案内を出し分ける。いまの `forbiddenError` は `details` を受けないので、`badRequestError` と同じく `details` を受けられるようにする
- 上限で止めたときは `plan_limit_reached` を送る（[計測するイベント](#計測するイベント)）
- 解いたことのある問題をもう一度解くのは数えない（復習は無制限）。挑戦中の問題の再開も数えない

## 上限の数え方

「今日の新しい挑戦」の数え方を先に決めておく。

- **今日**：`users` テーブルの `timezone` カラムで求めた今日（学習記録と同じ考え方）
- **数える挑戦**：今日に始めた挑戦（`reading_attempts` テーブルの `started_at` カラムが今日の範囲）のうち、**その問題に今日より前の挑戦が無いもの**
- `reading_attempts` テーブルの `study_date` カラムは提出のときにしか入らないので、開始で数える上限には使えない。`started_at` カラムを利用者のタイムゾーンの日の範囲に直して数える（今ある `(user_id, passage_id)` と `(user_id, study_date)` の索引で足りるかは実装のときに実行計画で確かめる）
- 同時に 2 つ開始されると上限を 1 つ超えうる。上限はゆるい約束なので許す（ロックは取らない）。厳しくしたくなったら、そのときに `users` テーブルの行をロックする

```mermaid
sequenceDiagram
    actor User as ユーザー
    participant Web as web
    participant API as api（startAttempt）
    participant DB as Postgres

    User->>Web: 問題を開始する
    Web->>API: POST /api/passage/:id/attempt
    API->>DB: 挑戦中があるか
    alt 挑戦中がある
        API-->>Web: 再開（数えない）
    else 新しく作る
        API->>DB: user_subscriptions を読む
        API->>API: resolvePlan / getEntitlements
        alt Free で、未挑戦の問題で、今日の新しい挑戦が上限に達している
            API-->>Web: 403（daily_new_passage_limit）
            Web-->>User: 上限の案内（復習・単語帳・Pro の順）
        else
            API->>DB: 挑戦を作る
            API-->>Web: 作った挑戦
        end
    end
```

## web にプランを渡す

- `GET /api/user` のレスポンスに `plan`（`free` / `pro`）と、`plan_ends_at` を足す。または `GET /api/user/plan` を新しく作り、プラン・機能の可否・今日の残り（`daily_new_passages: { used, limit }`）を返す。マイページ・問題一覧・結果画面で残りの数を出すので、後者を推す
- **プランを access token（JWT）に入れない**。access token は最長 15 分失効させられないので、Pro になった・外れたことがすぐに反映されない。毎回 DB から読む（1 ユーザー 1 行の索引つきの読み取り）
- web は 1 回のリクエストの中で 1 度だけ読む（React の `cache()` などで Server Component 間で使い回す）
- ログインしていない人（文法の解説書の公開ページ）は Free として扱い、広告を出す

## 広告の枠の部品

### 画面から見た形

画面は位置の ID だけを渡す。どの配信元が埋めるか、Pro かどうかは部品の中で決める。

```tsx
<AdSlot placement="result_footer" />
```

位置の ID（`AdPlacement`）は [in-app-ads.md](./in-app-ads.md) の 4 つ：`result_footer` / `home_aside` / `list_inline` / `grammar_chapter_end`。

### 配信元の抽象

配信元には 2 種類あるので、interface も 2 つに分ける。

| 種類 | 配信元 | 中身を決める場所 | 描き方 |
| --- | --- | --- | --- |
| ネイティブ | 自社の枠（`house`）、アフィリエイト（`affiliate`） | server（データを選ぶ） | 自前のカード（`AdCard`）で描く |
| スクリプト | `adsense`、`ethicalads`、`carbon` | ブラウザ（配信元のスクリプトが決める） | 決まった大きさの箱の中に配信元の要素を置き、埋まったか・売れ残ったかを callback で受ける |

```ts
type AdPlacement = "grammar_chapter_end" | "home_aside" | "list_inline" | "result_footer"

type AdSourceId = "adsense" | "affiliate" | "carbon" | "ethicalads" | "house"

type AdContext = {
  placement: AdPlacement
  /**
   * 問題の技術タグ・文法の章など。アフィリエイトの中身を合わせるのに使う
   */
  topics: string[]
}

type NativeAdCreative = {
  id: string
  body: string
  href: string
  imageUrl: string | null
  label: "ad" | "notice"
  sourceId: AdSourceId
  title: string
}

/**
 * 自社の枠・アフィリエイト。server で中身を選ぶ。出せるものが無ければ null
 */
interface NativeAdSource {
  id: AdSourceId
  pick(context: AdContext): Promise<NativeAdCreative | null>
}

/**
 * 外部の広告ネットワーク。ブラウザで描き、埋まったかを返す
 */
interface ScriptAdSource {
  id: AdSourceId
  requiresConsent: boolean
  render(container: HTMLElement, context: AdContext): Promise<{ filled: boolean }>
}
```

（型の名前・置き場所は実装のときに決めてよい。満たしてほしいのは次の要求。）

### 満たしてほしいこと

| # | 要求 |
| --- | --- |
| A1 | 位置ごとに、試す配信元の順を設定の 1 か所（web の定数）で持つ。例：`result_footer: ["house"]`。後で `["adsense", "house"]` にするだけで差し替わる |
| A2 | どの配信元も埋められなければ、自社の枠で埋める。自社の枠も出すものが無ければ何も描かない |
| A3 | Pro（と全員 Pro の期間）は枠を描かない。外部のスクリプトは **Free の利用者が広告のある画面を開いたときだけ** 読み込む（root layout で全員に読み込まない） |
| A4 | 枠ごとに高さを先に取っておく（読み込みで下の要素がずれないように） |
| A5 | 外部の配信元は env（例：`NEXT_PUBLIC_ADSENSE_CLIENT_ID`）が無ければ順から外す。ローカルは自社の枠だけで動く |
| A6 | `requiresConsent` の配信元は、同意が要る利用者（欧州など）では同意を得るまで読み込まない。同意の仕組みは外部の広告を入れる段階で作る（いまは自社の枠だけなので要らない） |
| A7 | 自社の枠は「×」で閉じられ、閉じたカードはその日は出さない。同じカードは 1 日 3 回まで見せる（見えた回数で数える）。見せた回数と閉じたカードは端末ごと（cookie。カードを server で選ぶため）に覚える。読めない環境でも枠は描ける |
| A8 | 自社の枠の中身は、いまは web のコードの中の一覧（カードの ID・文言・リンク・出す条件）でよい。管理画面から変えたくなったらテーブルにする |
| A9 | 枠が画面に半分以上、1 秒以上入ったら 1 回だけ `ad_impression` を送る（1 回の表示で 1 枠 1 回）。クリックは `ad_click` |
| A10 | 外部の広告は、ページの移り変わり（Next.js の画面遷移）で作り直しが要る。差し替えの段階で、移り変わりのたびに正しく 1 回だけ要求が出るかを確かめる |

## 計測するイベント

既存の行動イベントの仕組み（`@repo/events` の `EventTracker` → Queue → ClickHouse、web は `POST /api/events` の BFF 経由）に載せる。イベントの値は文字列か数値だけ（`properties: Record<string, number | string>`）。

| イベント名 | 送出元 | 送るとき | 値 |
| --- | --- | --- | --- |
| `ad_impression` | web | 枠が見えた（A9） | `placement`、`source_id`、`creative_id`、`page` |
| `ad_click` | web | 枠を押した | 同上 |
| `ad_dismissed` | web | 自社の枠を閉じた | 同上 |
| `ad_unfilled` | web | どの配信元も埋められず枠を描かなかった | `placement`、`tried`（試した配信元をカンマでつないだ文字列） |
| `upsell_impression` | web | Pro の案内が見えた | `surface`（`daily_limit_wall` / `locked_chapter` / `vocabulary_limit` / `analytics_teaser` / `playback_rate` / `ad_slot`）、`feature` |
| `upsell_click` | web | Pro の案内を押した | 同上 + `cta` |
| `plan_page_viewed` | web | Pro の説明・比較のページを開いた | `from`（どこから来たか） |
| `plan_limit_reached` | api | 上限で 403 を返した | `limit`（`PLAN_LIMIT_ERROR_CODES` の値）、`used`、`max` |
| `plan_changed` | api / コマンド | プランが変わった | `from_plan`、`to_plan`、`source`、`reason` |

- 追加は `@repo/events` の `EVENT_NAMES` と、api-schema の `createEventRequestSchema` の `z.enum` の両方（今は別々に書かれている。web から送るものだけを後者に足す）
- **ログインしていない人のイベントは記録されない**（`POST /api/events` は認証が要り、匿名は追跡しない方針）。文法の解説書の公開ページの広告の表示は数えられない。外部の広告を入れたら配信元のレポートで見る。匿名の計測が要るなら、行動イベントの設計書の対象外の項目（匿名ユーザーの追跡）を先に決める
- 広告の表示と押したかの数は分析用で、外部の配信元への請求の根拠にはしない（配信元の数を正にする）
- `plan_changed` をコマンド（`user:set-plan`）から送れないなら、履歴のテーブル（`user_plan_changes` テーブル）だけでよい。ClickHouse には CDC で取り込める

見たい数字（ダッシュボードは admin の分析画面に後で足す）：

```mermaid
flowchart LR
    a["upsell_impression / ad_impression"] --> b["upsell_click / ad_click"]
    b --> c["plan_page_viewed"]
    c --> d["checkout_started（Stripe をつないだ後）"]
    d --> e["plan_changed（free → pro）"]
    l["plan_limit_reached"] --> a
```

## Stripe をつなぐときに足すもの

いまは作らない。つなぐときに作り直しにならないよう、先に方向だけ決めておく。

| 項目 | 方向 |
| --- | --- |
| 申し込み | Stripe Checkout（`mode: subscription`）。月額と年額の 2 つの Price を作る。**Checkout へ移る前に、自前の最終確認の画面を出す**（特定商取引法の最終確認画面の表示。[legal-checklist.md](./legal-checklist.md)） |
| 解約・カードの変更 | Stripe の Customer Portal。設定の「プラン」から開く |
| 状態の反映 | webhook（`checkout.session.completed`、`customer.subscription.created` / `updated` / `deleted`、`invoice.paid`、`invoice.payment_failed`）で `user_subscriptions` テーブルを書き換え、`user_plan_changes` テーブルに追記する |
| 足すカラム | `user_subscriptions` テーブルに `status` カラム（Stripe の状態）、`stripe_subscription_id` カラム、`cancel_at_period_end` カラム。Stripe の顧客 ID は `users` テーブルに置かず、別に持つ（`user_subscriptions` テーブルか、顧客のテーブル） |
| 判定 | `resolvePlan` の引数に `status` カラムの値を足す（`active` / `trialing` は Pro、`past_due` は猶予の日数だけ Pro、それ以外は Free）。猶予の日数は `@repo/domain` の定数 |
| webhook の受け口 | 公開のパス（`PUBLIC_PATHS`）に置き、署名を検証する。署名の検証には生の body が要るので、`express.json()` より前に `express.raw()` で受ける。同じイベントが何度届いても結果が同じになるように書く（処理済みのイベント ID を覚える） |
| テスト | 課金の API はモックしてよい（api の CLAUDE.md のテスト戦略のとおり） |
| mobile | アプリ内課金（App Store / Google Play）は別の経路になる。`source` カラムの値に足して同じテーブルで受ける。価格と手数料は mobile を始めるときに決める |

## 決めてほしいこと

| # | 決めること | 推奨 |
| --- | --- | --- |
| 1 | プランの置き場所 | `user_subscriptions` テーブル（行が無ければ Free）+ `user_plan_changes` テーブル |
| 2 | web にプランと残りの数を返す API | `GET /api/user/plan` を新しく作る |
| 3 | 上限で止めたときのステータス | 403 + `details[0].code`（402 は使わない。対応の少ないステータスのため） |
| 4 | ローカルでの切り替え | `packages/db` のコマンド + seed で Free / Pro のユーザー。admin の画面は作らない |
| 5 | テンプレートの `MEMBERSHIP_TIERS` と `canShareMemo` | メモの見本と一緒に消す（本サービスのプランと名前が紛らわしいため）。消す時期はメモの後片付けに合わせる |
