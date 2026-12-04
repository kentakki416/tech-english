# step5: グローバルナビを置き換える（M1-5）

上の横並びのヘッダー（`AppHeader`）を、1024px 以上は左のサイドバー、640〜1023px はアイコンだけのサイドバー、640px 未満は上の細いバーと下のタブに置き換える。項目はホーム・読解・単語・進捗の 4 つ。設定とログアウトはアバターのメニューに移し、連続学習日数をナビにいつも出す。仕様は [README の「グローバルナビ」](../README.md#グローバルナビ)。

ナビはルートグループ `app/(with-nav)/` のレイアウトに置き、ナビのあるページをこのグループに移す（URL は変わらない）。step3（M1-3）の部品と step6（M1-6）の `/progress` が入った main を前提にする。この step の PR を出す日は、ほかにページのファイル（`app/**/page.tsx`）を触る PR を開かない（[README の約束](../README.md#2-名の分担と触るファイル)）。

実装は #171。この設計書は #171 の実装と、その判断を決めた `decisions.md` の D33 に合わせてある。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [ナビの状態](#ナビの状態)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
  - [ルートグループとページの移動](#ルートグループとページの移動)
  - [ナビの部品](#ナビの部品)
  - [そのほかの変更](#そのほかの変更)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | ナビ | 置き場所（この step の後） |
| --- | --- | --- |
| `/` | あり | `app/(with-nav)/page.tsx` |
| `/passages`・`/passages/[id]`・`/passages/random` | あり | `app/(with-nav)/passages/**` |
| `/vocabulary` | あり | `app/(with-nav)/vocabulary/page.tsx` |
| `/progress`・`/progress/history` | あり | `app/(with-nav)/progress/**` |
| `/settings`・`/settings/delete-account` | あり | `app/(with-nav)/settings/**` |
| `/attempts/[id]`・`/attempts/[id]/result` | なし（期限切れの表示だけナビあり） | `app/attempts/**`（今のまま） |
| `/vocabulary/session` | なし | `app/vocabulary/session/`（今のまま） |
| `/sign-in`・`/settings/delete-account/done`・`/mock/**` | なし | 今のまま |
| グループの中で `notFound()` になったページ（例 `/passages/999999`） | あり（root の `not-found.tsx` をナビの内側に出す。D33 (2)） | ― |

### 呼び出す API

| メソッド / パス | 呼び出すタイミング | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/user` | ナビのアバター（グループのレイアウトを描くとき） | Server Component（`getUser`、`cache`） | 必須 |
| `GET /api/user/stats` | ナビの連続学習日数 | Server Component（`getUserStats`、`cache`） | 必須 |
| `POST /api/auth/logout` | アバターのメニューの「ログアウト」 | Server Action（`logoutAction`） | 必須 |

- `cache` で、1 回のリクエストの中ではナビとページで 1 回ずつの取得になる。グループの中の移動ではレイアウトを描き直さないので呼ばない。リンクの先読みでも呼ばない（#171 で api のログで確かめた）
- これまで stats を呼ばなかった読解の一覧・開始確認・単語帳・設定・アカウント削除・学習履歴でも、グループに入って最初に描くときに `GET /api/user/stats` を 1 回呼ぶ。M7-0 で stats の速さを測るときの前提に入れる（D33 (4)。stats のクエリの数は D30 (2)）

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/app/(with-nav)/layout.tsx`（新規） | `AppShell` で包む |
| `apps/web/src/components/features/navigation/nav-items.ts`（新規） | `NAV_ITEMS`・`isNavItemActive` |
| `apps/web/src/components/features/navigation/menu-focus.ts`（新規） | `moveMenuFocusIndex` |
| `apps/web/src/components/features/navigation/streak-status.ts`（新規） | `hasStudiedToday`（今日学習したか） |
| `apps/web/src/components/features/navigation/NavIcon.tsx`（新規） | 項目のアイコン（#171 は仮の線画。M1-11〈#176〉でデザインの線画に差し替えた） |
| `apps/web/src/components/features/navigation/NavLinks.tsx`（新規・Client） | 項目のリンクと今いる印 |
| `apps/web/src/components/features/navigation/StreakIndicator.tsx`（新規） | 連続学習日数 |
| `apps/web/src/components/features/navigation/AvatarMenu.tsx`（新規・Client） | アバターのメニュー（名前・設定・ログアウト） |
| `apps/web/src/components/features/navigation/NavStatus.tsx`（新規・async） | 連続学習日数とアバターの取得、取得中の空の場所（`NavStatusPlaceholder`）とその寸法 |
| `apps/web/src/components/features/navigation/AppShell.tsx`（新規） | サイドバー・上のバー・下のタブの枠、バーの高さ `--nav-bar-h`、本文の `scroll-margin`（張り付いた区画の高さ `--bottom-action-bar-h` も足す。M1-12） |
| `apps/web/src/components/features/navigation/BottomActionBar.tsx`（M1-12〈#178〉で新規・Client） | 640px 未満で主要ボタンの区画を下のタブの上に張り付かせ、区画の高さを `--bottom-action-bar-h` で親の要素に渡す |
| `apps/web/src/features/auth/auth.actions.ts`（新規） | `logoutAction`（`app/settings/actions.ts` から移す） |
| `apps/web/src/features/learning-record/get-user-stats.ts`（新規） | `getUserStats`（`cache`） |
| `apps/web/src/features/user/get-user.ts` | JSDoc の「共通ヘッダー（AppHeader）」を外す |
| `apps/web/src/components/ui/Wordmark.tsx` | 1024px 未満で文字を隠す props、押せる範囲の透明な広がり、フォーカスの輪を `outline` に |
| `apps/web/src/components/ui/AppHeader.tsx` | 消す |
| [ルートグループとページの移動](#ルートグループとページの移動) の各ページ | `git mv`、`<AppHeader>` を消す |
| `(with-nav)/settings/delete-account/actions.ts`・`app/settings/delete-account/done/page.tsx`・`(with-nav)/progress/history/page.tsx`・`docs/auth.md` | 消した `AppHeader` を指す「共通ヘッダー」を「ナビ」に直す |
| `GoalForm.tsx`・`TimezoneSelect.tsx`・`DeleteAccountForm.tsx`・`StartAttemptForm.tsx` | `@/app/...` の型の import のパス |
| `apps/web/src/app/attempts/[id]/page.tsx` | 期限切れの表示を `AppShell` で包む |
| `apps/web/test/components/features/navigation/nav-items.test.ts`・`menu-focus.test.ts`・`streak-status.test.ts`・`NavLinks.test.tsx`・`AvatarMenu.test.tsx`・`StreakIndicator.test.tsx`（新規） | テスト |
| `docs/screenshots/web-global-nav/` | before / after |

`app/globals.css`・`app/layout.tsx` は触らない（バーの高さとフォーカスの手当ては `AppShell` の中で完結させる）。

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ナビ | `docs/kentakki416/relaunch/design/prototypes/index.html` の `.app-header`・`.nav`・`.header-stats` | 選んだ項目の黄緑の線（3px・角丸）、面の色。数字は試作の Rubik 800 ではなく UI の書体（Plex Sans JP 700）にする（D33 (1)） |
| 置き方 | product-requirements.md の「グローバルナビ」 | 1024px 以上のサイドバー・640〜1023px のアイコンだけ・640px 未満の下のタブ |

試作は PC も上のヘッダーで、サイドバーのデザインは無い（[未決 6](../README.md#未決事項)）。要件の置き方を、デザインシステムの面・線・選んだ印（一覧の行のホバーと同じ「左 3px の黄緑の線」）で作り、デザイナが PR のスクリーンショットで確かめる。アイコンは仮の線画（下の `NavIcon`）で、デザイナが描いたら差し替える。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M1-2） | `shadow-glow-primary-sm`・`overlay`・`shadow-float`（`font-display` の Rubik は使わない。D33 (1)） | 前提 |
| step3（M1-3） | `IconButton`（アバターのボタン）・`defineClassNames`。ナビの項目は部品を使わないが、押せる範囲とフォーカスの作りをそろえる | 前提 |
| step6（M1-6） | `/progress`・`/progress/history` | 前提（ナビの「進捗」の行き先） |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant L as (with-nav)/layout<br/>AppShell
    participant S as NavStatus（Suspense）
    participant N as NavLinks（Client）
    participant P as ページ
    participant API as Express API

    U->>L: /passages を開く
    L-->>U: サイドバー / 上のバー・下のタブの枠（待たずに描く）
    N-->>U: usePathname で「読解」に今いる印
    L->>S: 連続学習日数とアバター
    S->>API: GET /api/user・GET /api/user/stats（cache で 1 回ずつ）
    API-->>S: user・stats
    S-->>U: 明かりの点と日数・アバター
    L->>P: 本文
    P-->>U: 一覧
    U->>N: 「単語」を押す
    N->>P: /vocabulary（レイアウトはそのまま、本文だけ取り直す）
    U->>S: アバターを押す
    S-->>U: メニュー（名前・設定・ログアウト）。最初の項目にフォーカス
    U->>S: Esc
    S-->>U: メニューを閉じ、アバターにフォーカスを戻す
```

### 処理の流れ

1. ナビのあるページを `app/(with-nav)/` に `git mv` し、各ページの `<AppHeader>` と外側の `<>` を消す
2. `(with-nav)/layout.tsx` で `AppShell` を描く。`AppShell` は待たずに枠を描き、連続学習日数とアバター（`NavStatus`）だけを `Suspense` の中で取得する
3. `NavStatus` は `getUser` と `getUserStats`（どちらも `cache`）を並べて取得し、失敗したら連続学習日数を出さずアバターを名前なしで出す（セッション切れのリダイレクトは投げ直す）
4. `NavLinks` が `usePathname()` と `isNavItemActive` で今いる項目を決め、`aria-current="page"` と印を付ける
5. `AvatarMenu` は、押すとメニューを開いて最初の項目にフォーカスし、`↑` `↓` `Tab` `Home` `End` で中を移り、`Esc` か外を押すと閉じる（`Esc` はアバターにフォーカスを戻す）。ポップオーバーの中の押せない所（名前・余白）を押しても、フォーカスはポップオーバーに残る。開いたままページが移ったとき（ブラウザの戻る・進むなど）も閉じる
6. 640px 未満では、本文の要素に上下のバーの高さの `scroll-margin` を付け、Tab で移った要素がバーの裏に隠れないようにする
7. ログアウトは `features/auth/auth.actions.ts` の `logoutAction`（設定の画面とメニューで共有）
8. `AppHeader.tsx` を消し、`@/app/...` の型の import のパスと、「共通ヘッダー」を指すコメント・文書を直す

## ナビの状態

| 幅 | サイドバー | 上のバー | 下のタブ | 本文の余白 |
| --- | --- | --- | --- | --- |
| 1024px 以上 | 幅 240px（ロゴ・アイコンとラベル・下に連続学習日数とアバター） | なし | なし | 左 240px |
| 640〜1023px | 幅 72px（ロゴの印・アイコンだけ・下に連続学習日数とアバター） | なし | なし | 左 72px |
| 640px 未満 | なし | 高さ `--nav-bar-h`（56px。ロゴ・連続学習日数・アバター） | 高さ `--nav-bar-h` + 端末の下の余白（アイコンとラベル） | 下 `--nav-bar-h` + 端末の下の余白 |

| 部品の状態 | 見た目 |
| --- | --- |
| 今いる項目（サイドバー） | `raised` の地、文字 `fg` 太字、左に 3px の黄緑の線 |
| 今いる項目（下のタブ） | アイコンとラベルを `fg` 太字、上に 3px の黄緑の線 |
| ほかの項目 | `fg-muted`。ホバーで `fg`（サイドバーは薄い `raised` の地も） |
| どの項目にも当たらない URL | 設定・アカウント削除・期限切れの挑戦（`/attempts/[id]`）は、どの項目にも印を付けない（D33 (3)） |
| 連続学習日数 | 今日学習済み：黄緑の点に光（`shadow-glow-primary-sm`）。まだ：`line-strong` の点。数字は Plex Sans JP 700・`tabular-nums`（D33 (1)） |
| アバターのメニュー | 上にユーザー名（`fg-muted` の小さな文字。取れないときは出さない）、その下に「設定」「ログアウト」（D33 (3)） |
| 取得中 | 連続学習日数とアバターの場所に、取得後と同じ高さの空の場所（`NavStatus.tsx` の `NavStatusPlaceholder`） |
| 取得に失敗 | 連続学習日数を出さず、アバターは名前なし |
| 高さの低い画面（スマホの横向き） | サイドバーの項目の場所だけがスクロールし、連続学習日数とアバターは下に残る |

## 設計方針

- **ナビはルートグループのレイアウトに置く**。レイアウトはページを移っても描き直されないので、ナビが消えたりずれたりしない。step9 の骨組み（`loading.tsx`）もナビの内側（本文の場所）だけに出せる。今のように各ページが `<AppHeader>` を描く形は、ページを足すたびに入れ忘れが起き、`loading.tsx` の間はナビが消えるので採らない
- **ナビの無いページは今の場所に残す**（`/attempts/**`・`/vocabulary/session`・`/sign-in`・`/settings/delete-account/done`）。`/vocabulary` と `/vocabulary/session` のように同じ区切りの下でナビの有無が分かれる所は、グループの中と外の 2 つの木に置く。結果の画面は今の専用の上部バーのまま（product-requirements の「解答・結果は専用の上部バー」）
- **`AppShell` は待たずに描く**。連続学習日数とアバターだけを `Suspense` で取得する。レイアウトが API を待つと、グループの外（結果の画面など）から入ったときに画面全体が待たされ、骨組みも出ない。待つ間は取得後と同じ高さの空の場所を出し、取得後にずれない（サイドバーは 1024px 未満で 80px＝連続学習日数 24px・間 12px・アバター 44px を縦に、1024px 以上で 44px）。空の場所（`NavStatusPlaceholder`）とその寸法は、中身と同じ `NavStatus.tsx` に置く。中身を変える step（M2-4 の XP など）が、同じファイルで空の場所の寸法も直せるようにするため（#171 の相互レビューの指摘）
- **連続学習日数のために新しい API を作らない**。`GET /api/user/stats` の `streak` を使う。進捗のページも同じ API を呼ぶので、`getUserStats` を React の `cache` で包み、1 回のリクエストで 1 回にする。グループの外から入ったときにレイアウトが取り直されるので、提出・単語帳の後に戻ると新しい日数になる
- **今いる項目はクライアントで決める**（`usePathname`）。レイアウトはページを移っても描き直されないので、サーバーで決めると印が古いまま残る。判定は純関数 `isNavItemActive` にしてテストする。`/passages-foo` のような区切りでない前方一致は印を付けない。期限切れの挑戦（`/attempts/[id]`）は読解の下の URL ではないので印を付けない（D33 (3)）
- **アイコンだけの幅（640〜1023px）でも項目の名前を読み上げる**。ラベルを `display: none` にせず `sr-only` にし、`title` でツールチップを出す
- **アバターのメニューは、開いている間 `Tab` でメニューの外に出ない**（C7）。`Tab` / `Shift+Tab` を `↓` / `↑` と同じく中で回す。`Esc` で閉じてアバターにフォーカスを戻し、外を押したら閉じる（フォーカスは動かさない）。移る先の計算は純関数 `moveMenuFocusIndex` にしてテストする。WAI-ARIA の menu の型（Tab で閉じて外へ出る）より C7 を優先する（#171 の CodeRabbit の指摘は直さなかった）
- **メニューを開いたままページが移ったら閉じる**。`AvatarMenu` はグループのレイアウトの中にあり、ページを移っても state が残る。閉じるのが項目・`Esc`・外を押したときだけだと、ブラウザの戻る・進む（スマホのスワイプを含む）やページのコードの `router.push` で移ったときにメニューが開いたまま残り、移った先でも Tab がメニューの中を回り続ける（#171 の相互レビューの指摘）。`usePathname()` を読み、描画中に前の値と比べて閉じる（`useEffect` の中で `setState` すると lint の `react-hooks/set-state-in-effect` に当たる。`use-reading-auto-scroll.ts` と同じ形）。閉じるとフォーカスは `body` に出て、次の Tab はアバターの次（本文）に進む
- **メニューのポップオーバーに `tabIndex={-1}` を付ける**。名前の行や余白を押すとフォーカスが `body` に移り、Esc で閉じず Tab でメニューの外に出られてしまうため。ポップオーバー自身にフォーカスが残れば、`moveMenuFocusIndex` の「メニューの外（-1）」の分岐で Tab が最初の項目に戻る
- **メニューの上にユーザー名を出す**（D33 (3)）。どのアカウントで入っているかを、アイコンの頭文字だけでなく文字でも示す。`role="menu"` の外に置く（menu の子は項目だけにする）
- **ログアウトの送信中は文言（「ログアウトしています…」）と `aria-busy` で示し、`disabled` にしない**。`disabled` にするとフォーカスが `body` に飛ぶ（D29 (2) と同じ理由）ので、送信中に押したときはクリックを止めて二重に送らない
- **連続学習日数は明かりの点と日数**（炎を使わない。D7）。ルミの顔は使わない（[未決 7](../README.md#未決事項)）。読み上げは「連続学習 12 日。今日は学習済み」を `sr-only` の文で伝え、点と数字は `aria-hidden` にする（`aria-label` を `span` に付けない）
- **ナビの数字は Rubik にしない**（D33 (1)）。ナビは全ページに出るので、Rubik を使わない画面（今のホームなど）でも Rubik の字形（35KB）を読み込むことになり、`/` の Lighthouse の Performance が main の 79 から 76 に下がった（Rubik の URL を止めると 80 に戻った）。UI の書体（Plex Sans JP 700）と `tabular-nums` で出す
- **サイドバーは項目の場所だけをスクロールさせる**。スマホの横向き（800×360 など）では 640〜1023px の形のサイドバーが縦に 368px 要り、画面に入らない。アバターは設定とログアウトの唯一の入口なので隠せない。`<nav>` を `min-h-0 flex-1 overflow-y-auto` にし、フォーカスの輪がスクロールの枠で切れないよう内側に 4px の余白（`-mx-1 p-1`）を取る。aside 全体をスクロールにすると、横にはみ出すメニューが切れるので採らない
- **640px 未満のバーの高さは `AppShell` の CSS 変数 `--nav-bar-h`（3.5rem）の 1 か所で決める**。上のバー・下のタブ（`NavLinks`）・本文の下の余白・`scroll-margin`・張り付く主要ボタンの区画（`BottomActionBar`。M1-12）がこれを読む。M1-3 のボタンの `--lip` と同じく部品の中の変数にし、`@theme` には足さない
- **640px 未満では、本文の要素にだけバーの高さの `scroll-margin` を付ける**。上のバー（`sticky`）と下のタブ（`fixed`）は、ブラウザが Tab で移った要素を画面に入れるときの計算に入らず、移った先がバーの裏に隠れることがある（C7 のフォーカスが見える）。輪の外側の 4px と、下のタブの上の線の 1px も足す。`html` の `scroll-padding` は採らない（上のバーの中のアバターやロゴにも効き、メニューを Esc で閉じてアバターにフォーカスを戻すたびにページが上に飛ぶ）。`textarea` に Shift+Tab で戻ったときは、Chrome がキャレットの位置へスクロールして `scroll-margin` を見ないので、上の部分が上のバーに隠れる（375×667 の `/settings` の目標の欄。キャレットの行と輪の下端は見える）。直しにくいので直さない（#171 の相互レビューの指摘）
- **主要ボタンを下のタブの上に出すときは `BottomActionBar` で包む**（M1-12〈#178〉で足した。D41・D45 (4)）。375×667 で、開始確認（`/passages/[id]`）の「開始する」と設定の「目標を保存」が、下のタブの裏や画面の外に出たため。640px 未満だけ `position: sticky` で下のタブ（上の線の 1px と端末の下の余白を含む）の上に止め、640px 以上は何もしない。sticky の区画は親の要素の外に出ないので、主要ボタンを含むカードやフォームの直下に置く（開始確認は、題名が長いと説明の `div` が画面の下の方から始まるので、カードの直下に置く）。張り付いた区画も、上下のバーと同じく Tab で移った要素を画面に入れるときの計算に入らない。そこで `BottomActionBar` が自分の高さを `ResizeObserver` で測って `--bottom-action-bar-h` で親の要素に渡し、`AppShell` が本文の要素の下の `scroll-margin` に足す（既定 0。足さないと、設定の週の目標の選択が 14px、目標値の欄が 40px 区画の裏に隠れた）。エラーの文が折り返すと区画が 73px から 105〜125px に伸びるので、固定の値にしない（最初の 73px の固定は #178 の CodeRabbit とセルフレビューの指摘で直した）。区画の中では 0 に戻し、中のボタンに Tab で移ったときに余計にスクロールさせない。ファーストビューで区画が隠す部分（開始確認の説明の 2 行目以降、設定の週の目標の選択）はスクロールすれば読めるので仮に認め、元の位置に戻ったときの上の線はそのままにする（D45 (2)・(3)）
- **ロゴは透明な広がり（`before`）で押せる範囲を 44px 以上にする**（C5）。文字を隠すと 12px 四方、文字があっても高さ 23px しかない。`min-h-11` で箱を大きくすると `/sign-in` のヘッダーの高さも変わるので採らない
- **端末の下の余白は `env(safe-area-inset-bottom)` で書いておく**が、root の `layout.tsx` に `viewport-fit=cover` が無いので、iOS Safari では今は 0 になる見込み。`viewport-fit=cover` と safe area の扱いは全画面にかかるので別の PR にする（D33 (5)。M7-3 より前）
- **XP の場所**：`NavStatus` の中、連続学習日数の右に M2-4 が `XpIndicator` を足す。この step では何も出さない（値が無い表示を出さない）。1024px 以上の連続学習日数はこの step ではサイドバーの左下に置き、M2-4 で XP とまとめてサイドバーの上（ロゴの下）に上げる（D37 (1)）
- **ログアウトの Server Action は `features/auth/auth.actions.ts` に移す**。設定の画面とアバターのメニューの 2 か所で同じ action を使うため（`apps/web/CLAUDE.md` の「複数ページで完全に同一の action」）。中身は変えない
- **グループの中の 404 はナビ付きになる**（D33 (2)）。Next.js は、ページに近い not-found の境界で root の `not-found.tsx` を描くので、グループのレイアウトの内側に出る。ナビが残る方がほかの画面へ移りやすいので、このままにする。404 の白い地は既定のパレットで、D18 (3) で直す。グループの外（`/attempts/999999`）と、ルートに無い URL の 404 はナビなし
- グループに `error.tsx` は置かない（エラーの画面は今のまま root のもので、ナビなしになる）。ナビを残すエラー表示は B4 のエラーの状態を作る step で検討する
- ナビのラベルとずれる文言（結果の上部バーの「マイページへ」、設定の目標の説明「マイページに表示します」、問題一覧の見出し「問題」）は、この step では直さない。M1-7・M4-2 で直す（D33 (6)）

## 対応内容

### ルートグループとページの移動

```bash
cd apps/web/src/app
mkdir -p "(with-nav)/settings/delete-account" "(with-nav)/vocabulary"
git mv page.tsx "(with-nav)/page.tsx"
git mv progress "(with-nav)/progress"
git mv passages "(with-nav)/passages"
git mv vocabulary/page.tsx "(with-nav)/vocabulary/page.tsx"
git mv settings/page.tsx settings/actions.ts "(with-nav)/settings/"
git mv settings/delete-account/page.tsx settings/delete-account/actions.ts "(with-nav)/settings/delete-account/"
```

移した各ページ（`(with-nav)/progress/page.tsx`・`(with-nav)/progress/history/page.tsx`・`(with-nav)/passages/page.tsx`・`(with-nav)/passages/[id]/page.tsx`・`(with-nav)/vocabulary/page.tsx`・`(with-nav)/settings/page.tsx`・`(with-nav)/settings/delete-account/page.tsx`）から、`import { AppHeader } ...` と `<AppHeader current="..." />`、それを包む `<>` `</>` を消し、`<main>` を返す（字下げが 1 段減るので、差分は `git diff -w -M` で見ると小さい）。`(with-nav)/page.tsx`（`export { default } from "./progress/page"`）は中身を変えない。

`(with-nav)/progress/page.tsx` は統計の取得を `getUserStats` にする（ナビと 1 回の取得にするため）。

```tsx
  const [user, stats, calendar] = await Promise.all([getUser(), getUserStats(), learningRecordApi.getCalendar()])
    .catch(redirectIfSessionRejected)
```

`(with-nav)/progress/history/page.tsx` のコメントは「共通ヘッダー」を指さない形にする。

```tsx
  /**
   * 削除済みユーザーの access token では 401 になる。ナビの取得より先に返っても、ログイン画面へ移す
   */
  const page = await learningRecordApi.getAttempts().catch(redirectIfSessionRejected)
```

`(with-nav)/settings/actions.ts` から `logoutAction` と、それだけが使う import（`authApi`・`clearAuthCookies`・`getRefreshToken`・`redirect`）を消す。`(with-nav)/settings/page.tsx` は `logoutAction` を `@/features/auth/auth.actions` から import する。

#### `apps/web/src/app/(with-nav)/layout.tsx`（新規）

```tsx
import { AppShell } from "@/components/features/navigation/AppShell"

/**
 * ナビはページごとに描かず、ここで描く。レイアウトはページを移っても描き直されないので、移る間にナビが消えたりずれたりしない
 */
export default function WithNavLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AppShell>{children}</AppShell>
}
```

### ナビの部品

#### `components/features/navigation/nav-items.ts`（新規）

```ts
export type NavItemKey = "home" | "passages" | "progress" | "vocabulary"

export type NavItem = {
  href: string
  key: NavItemKey
  label: string
  /**
   * exact は href と同じ URL だけ、prefix は href の下の URL（`/passages/42` など）でも今いる項目にする
   */
  match: "exact" | "prefix"
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", key: "home", label: "ホーム", match: "exact" },
  { href: "/passages", key: "passages", label: "読解", match: "prefix" },
  { href: "/vocabulary", key: "vocabulary", label: "単語", match: "prefix" },
  { href: "/progress", key: "progress", label: "進捗", match: "prefix" },
]

/**
 * 前方一致は `/` の区切りで見る（`/passages-archive` は読解にしない）
 */
export const isNavItemActive = (pathname: string, item: NavItem): boolean =>
  item.match === "exact" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
```

#### `components/features/navigation/menu-focus.ts`（新規）

```ts
/**
 * 移さないキーは null。端では反対の端へ回り、Tab / Shift+Tab も上下と同じに扱う（開いている間はメニューの外へ出さないため）。
 * current が -1（メニューの外にフォーカスがある）なら、下へは最初・上へは最後に移る
 */
export const moveMenuFocusIndex = (current: number, length: number, key: string, isShiftKey: boolean): number | null => {
  if (length === 0) return null
  if (key === "Home") return 0
  if (key === "End") return length - 1
  const isForward = key === "ArrowDown" || (key === "Tab" && !isShiftKey)
  const isBackward = key === "ArrowUp" || (key === "Tab" && isShiftKey)
  if (isForward) return current < 0 ? 0 : (current + 1) % length
  if (isBackward) return current < 0 ? length - 1 : (current - 1 + length) % length
  return null
}
```

#### `components/features/navigation/streak-status.ts`（新規）

`NavStatus` は async の Server Component で Vitest で描けないので、今日学習したかの判定を純関数に分けてテストする（`apps/web/CLAUDE.md`。#171 の CodeRabbit の指摘）。`recent_days` の末尾が今日であることは `@repo/api-schema` の定義に書いてある。

```ts
import type { GetUserStatsResponse } from "@repo/api-schema"

export const hasStudiedToday = (streak: GetUserStatsResponse["streak"]): boolean =>
  streak.recent_days.at(-1)?.has_studied ?? false
```

#### `components/features/navigation/NavIcon.tsx`（新規）

```tsx
import type { NavItemKey } from "./nav-items"

/**
 * 仮の線画。デザイナが描いたものに差し替える
 */
const ICON_PATHS: Record<NavItemKey, string> = {
  home: "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z",
  passages: "M5 5.5A1.5 1.5 0 0 1 6.5 4H18v14H6.5A1.5 1.5 0 0 0 5 19.5zm0 14A1.5 1.5 0 0 0 6.5 21H18M9 8h5M9 11h5",
  progress: "M5 20v-6M10 20V9M15 20v-9M20 20V5",
  vocabulary: "M7 4h10a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm2 5h6m-6 4h4",
}

export function NavIcon({ name }: { name: NavItemKey }) {
  return (
    <svg aria-hidden className="size-6 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
```

#### `components/features/navigation/NavLinks.tsx`（新規）

下のタブの高さは `AppShell` が決める `--nav-bar-h` を読む。

```tsx
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { defineClassNames } from "@/libs/class-names"

import { isNavItemActive, NAV_ITEMS } from "./nav-items"
import { NavIcon } from "./NavIcon"

type NavLinksLayout = "bottom" | "side"

const LIST_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "grid grid-cols-4",
  side: "flex flex-col gap-1",
})

/**
 * transition は色と地だけにする。`transition-colors` は outline-color も含み、フォーカスの輪が文字の色から遅れて変わるため
 */
const LINK_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "relative flex h-(--nav-bar-h) flex-col items-center justify-center gap-0.5 text-[11px] transition-[color] duration-[160ms] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
  side: "relative flex h-11 items-center justify-center gap-3 rounded-control px-3 text-[15px] transition-[color,background-color] duration-[160ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus lg:justify-start",
})

/**
 * 色だけで示さないよう、太字と線も付ける
 */
const ACTIVE_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "font-bold text-fg before:absolute before:inset-x-5 before:top-0 before:h-[3px] before:rounded-b-full before:bg-primary",
  side: "bg-raised font-bold text-fg before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary",
})

const IDLE_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "text-fg-muted hover:text-fg",
  side: "text-fg-muted hover:bg-raised/60 hover:text-fg",
})

/**
 * アイコンだけの幅（640〜1023px）でも、項目の名前は読み上げに残す
 */
const LABEL_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "",
  side: "sr-only lg:not-sr-only",
})

/**
 * 今いる項目はクライアントで決める。レイアウトはページを移っても描き直されないので、サーバーで決めると古い印が残る
 */
export function NavLinks({ layout }: { layout: NavLinksLayout }) {
  const pathname = usePathname()
  return (
    <ul className={LIST_CLASS[layout]}>
      {NAV_ITEMS.map(item => {
        const isActive = isNavItemActive(pathname, item)
        return (
          <li key={item.key}>
            <Link
              aria-current={isActive ? "page" : undefined}
              className={`${LINK_CLASS[layout]} ${isActive ? ACTIVE_CLASS[layout] : IDLE_CLASS[layout]}`}
              href={item.href}
              title={item.label}
            >
              <NavIcon name={item.key} />
              <span className={LABEL_CLASS[layout]}>{item.label}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
```

#### `components/features/navigation/StreakIndicator.tsx`（新規）

```tsx
/**
 * 炎は Duolingo の印として知られているので使わず、明かりの点で示す。
 * 点と数字は読み上げず、同じ意味を 1 つの文で読み上げる（role の無い span の aria-label は ARIA 1.2 で禁止されていて、読まれないことがあるため）
 */
export function StreakIndicator({ current, hasStudiedToday }: { current: number, hasStudiedToday: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${hasStudiedToday ? "bg-primary shadow-glow-primary-sm" : "bg-line-strong"}`} />
      {/**
        * 数字は Rubik（font-display）にしない。ナビは全ページに出るので、Rubik を使わないページでも字形（35KB）を読み込み、
        * 最初の表示が遅れる（Lighthouse のモバイルで Performance が 3 点ほど下がる）
        */}
      <span aria-hidden className="text-base font-bold text-fg tabular-nums">{current}</span>
      <span aria-hidden className="text-xs text-fg-muted">日</span>
      <span className="sr-only">連続学習 {current} 日。{hasStudiedToday ? "今日は学習済み" : "今日はまだ学習していません"}</span>
    </span>
  )
}
```

#### `components/features/navigation/AvatarMenu.tsx`（新規）

```tsx
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { type KeyboardEvent, type MouseEvent, useEffect, useId, useRef, useState } from "react"
import { useFormStatus } from "react-dom"

import { IconButton } from "@/components/ui/IconButton"
import { UserAvatar } from "@/components/ui/UserAvatar"
import { logoutAction } from "@/features/auth/auth.actions"
import { defineClassNames } from "@/libs/class-names"

import { moveMenuFocusIndex } from "./menu-focus"

const MENU_ITEM_CLASS = defineClassNames("flex h-11 w-full items-center rounded-lg px-3 text-left text-sm text-fg hover:bg-raised focus-visible:bg-raised focus-visible:outline-2 focus-visible:outline-focus")

type PopoverPlacement = "bottom" | "top"

/**
 * 上に開くときは、1024px 以上ではアバターの右端にそろえる。左端にそろえると、幅 240px のサイドバーからはみ出して本文に重なる
 */
const POPOVER_PLACEMENT_CLASS: Record<PopoverPlacement, string> = defineClassNames({
  bottom: "top-full right-0 mt-2",
  top: "bottom-full left-0 mb-2 lg:right-0 lg:left-auto",
})

const listMenuItems = (popover: HTMLElement | null): HTMLElement[] =>
  Array.from(popover?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])

/**
 * 送信中は文言で知らせ、押しても送らない。disabled にするとフォーカスが body に飛ぶので、押したときに止める
 */
function LogoutMenuItem() {
  const { pending } = useFormStatus()
  const preventResubmit = (event: MouseEvent<HTMLButtonElement>) => {
    if (pending) event.preventDefault()
  }
  return (
    <button
      aria-busy={pending}
      className={`${MENU_ITEM_CLASS} ${pending ? "cursor-wait" : "cursor-pointer"}`}
      role="menuitem"
      type="submit"
      onClick={preventResubmit}
    >
      {pending ? "ログアウトしています…" : "ログアウト"}
    </button>
  )
}

/**
 * 開くと最初の項目にフォーカスする。Esc で閉じたときはアバターにフォーカスを戻し、外を押して閉じたときはフォーカスを動かさない
 */
export function AvatarMenu({ avatarUrl, name, placement }: { avatarUrl: string | null, name: string | null, placement: PopoverPlacement }) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [previousPathname, setPreviousPathname] = useState(pathname)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  /**
   * ブラウザの戻る・進むのようにメニューの外の操作でページが移ったときも閉じる。開いたままだと、移った先でも Tab がメニューの中を回り続ける
   */
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname)
    setIsOpen(false)
  }

  useEffect(() => {
    if (!isOpen) return
    listMenuItems(popoverRef.current)[0]?.focus()
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (popoverRef.current?.contains(target) || buttonRef.current?.contains(target)) return
      setIsOpen(false)
    }
    document.addEventListener("pointerdown", closeOnOutsidePointer)
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer)
  }, [isOpen])

  const moveFocusOrCloseMenu = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      setIsOpen(false)
      buttonRef.current?.focus()
      return
    }
    const items = listMenuItems(popoverRef.current)
    const next = moveMenuFocusIndex(items.indexOf(document.activeElement as HTMLElement), items.length, event.key, event.shiftKey)
    if (next === null) return
    event.preventDefault()
    items[next]?.focus()
  }

  return (
    <div className="relative">
      <IconButton
        ref={buttonRef}
        aria-controls={isOpen ? menuId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        label="アカウントのメニュー"
        onClick={() => setIsOpen(current => !current)}
      >
        <UserAvatar avatarUrl={avatarUrl} className="size-8 text-sm" name={name} size={32} />
      </IconButton>
      {isOpen && (
        /**
         * tabIndex は、中の押せない所（名前・余白）を押したときにフォーカスを body に逃がさず、ここで Esc と Tab を受け続けるため
         */
        <div
          ref={popoverRef}
          className={`absolute z-40 w-52 rounded-control border border-line-strong bg-overlay p-1 shadow-float outline-none ${POPOVER_PLACEMENT_CLASS[placement]}`}
          tabIndex={-1}
          onKeyDown={moveFocusOrCloseMenu}
        >
          {name && <p className="truncate px-3 pt-2 pb-1.5 text-xs text-fg-muted">{name}</p>}
          <div aria-label="アカウント" id={menuId} role="menu">
            <Link className={MENU_ITEM_CLASS} href="/settings" role="menuitem" onClick={() => setIsOpen(false)}>設定</Link>
            <form action={logoutAction} role="none">
              <LogoutMenuItem />
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
```

#### `components/features/navigation/NavStatus.tsx`（新規）

```tsx
import { unstable_rethrow } from "next/navigation"

import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"
import { defineClassNames } from "@/libs/class-names"

import { AvatarMenu } from "./AvatarMenu"
import { hasStudiedToday } from "./streak-status"
import { StreakIndicator } from "./StreakIndicator"

type NavStatusLayout = "side" | "top"

/**
 * 取得の間の空の場所を、取得後の NavStatus と同じ大きさにしてナビの中の物を動かさない。NavStatus の中身を変えたら合わせて直す。
 * サイドバーは、1024px 未満は連続学習日数（24px）・間（12px）・アバター（44px）を縦に、1024px 以上は横に並べた高さ
 */
const PLACEHOLDER_SIZE_CLASS: Record<NavStatusLayout, string> = defineClassNames({
  side: "h-20 lg:h-11",
  top: "h-11 w-28",
})

/**
 * ナビの取得の失敗でページ全体を落とさない。ただし Next.js の redirect（getUser がセッション切れのときに投げる）などは投げ直し、ログイン画面へ移す
 */
const ignoreUnlessNavigation = (error: unknown): null => {
  unstable_rethrow(error)
  return null
}

export function NavStatusPlaceholder({ layout }: { layout: NavStatusLayout }) {
  return <div aria-hidden className={PLACEHOLDER_SIZE_CLASS[layout]} />
}

export async function NavStatus({ layout }: { layout: NavStatusLayout }) {
  const [user, stats] = await Promise.all([getUser().catch(ignoreUnlessNavigation), getUserStats().catch(ignoreUnlessNavigation)])

  return (
    <div className={layout === "side" ? "flex flex-col items-center gap-3 lg:flex-row lg:justify-between lg:px-2" : "flex items-center gap-3"}>
      {stats && <StreakIndicator current={stats.streak.current} hasStudiedToday={hasStudiedToday(stats.streak)} />}
      <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement={layout === "side" ? "top" : "bottom"} />
    </div>
  )
}
```

#### `components/features/navigation/AppShell.tsx`（新規）

```tsx
import { Suspense } from "react"

import { Wordmark } from "@/components/ui/Wordmark"

import { NavLinks } from "./NavLinks"
import { NavStatus, NavStatusPlaceholder } from "./NavStatus"

/**
 * 1024px 以上は左のサイドバー、640〜1023px はアイコンだけのサイドバー、640px 未満は上の細いバーと下のタブ。
 * 枠は待たずに描き、API を待つのは連続学習日数とアバターだけにする（枠ごと待つと、本文の読み込み中の表示も出なくなる）。
 * 640px 未満のバーの高さは `--nav-bar-h` の 1 か所で決め、バーの高さに合わせる部品と余白はどれもこの変数を読む
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh [--nav-bar-h:3.5rem] sm:pl-[72px] lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col border-r border-line bg-canvas/80 px-3 py-4 backdrop-blur-md sm:flex lg:w-60">
        <div className="flex h-11 shrink-0 items-center justify-center lg:justify-start lg:px-3">
          <Wordmark isTextHiddenBelowLg />
        </div>
        {/**
          * 高さの低い画面（スマホの横向き）でもアバター（設定とログアウトの入口）を隠さないよう、項目の場所だけをスクロールさせる。
          * スクロールの枠でフォーカスの輪が切れないよう、内側に余白を取る
          */}
        <nav aria-label="メイン" className="-mx-1 mt-5 min-h-0 flex-1 overflow-y-auto p-1">
          <NavLinks layout="side" />
        </nav>
        <div className="mt-3 shrink-0">
          <Suspense fallback={<NavStatusPlaceholder layout="side" />}>
            <NavStatus layout="side" />
          </Suspense>
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex h-(--nav-bar-h) items-center gap-3 border-b border-line bg-canvas/70 px-4 backdrop-blur-md sm:hidden">
        <Wordmark />
        <div className="ml-auto">
          <Suspense fallback={<NavStatusPlaceholder layout="top" />}>
            <NavStatus layout="top" />
          </Suspense>
        </div>
      </header>
      {/**
        * 上下のバーは、Tab で移った要素を画面に入れるときの計算に入らないので、本文の要素にだけバーの高さの scroll-margin を付ける
        * （輪の外側の 4px と、下のタブの上の線の 1px も足す）。html の scroll-padding にすると上のバーの中のアバターにも効き、
        * フォーカスを戻すたびにページが上に飛ぶ。
        * 下のタブの上に張り付いた主要ボタンの区画も同じく計算に入らないので、その区画の高さ（`--bottom-action-bar-h`。既定 0）も下の scroll-margin に足す
        */}
      <div className="pb-[calc(var(--nav-bar-h)+env(safe-area-inset-bottom))] max-sm:**:scroll-mt-[calc(var(--nav-bar-h)+4px)] max-sm:**:scroll-mb-[calc(var(--nav-bar-h)+var(--bottom-action-bar-h,0px)+5px+env(safe-area-inset-bottom))] sm:pb-0">{children}</div>
      <nav aria-label="メイン" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
        <NavLinks layout="bottom" />
      </nav>
    </div>
  )
}
```

#### `components/features/navigation/BottomActionBar.tsx`（M1-12〈#178〉で新規）

開始確認（`(with-nav)/passages/[id]/page.tsx`。カードの直下）と設定の目標のフォーム（`GoalForm.tsx`。保存の行）が使う。

```tsx
"use client"

import { type ReactNode, useEffect, useRef } from "react"

import { defineClassNames } from "@/libs/class-names"

/**
 * 止まる位置には、下のタブの上の線の 1px も足す。
 * 区画の中では `--bottom-action-bar-h` を 0 に戻し、中のボタンに Tab で移ったときに余計にスクロールさせない
 */
const BAR_CLASS = defineClassNames("max-sm:sticky max-sm:bottom-[calc(var(--nav-bar-h)+1px+env(safe-area-inset-bottom))] max-sm:z-10 max-sm:rounded-b-xl max-sm:border-t max-sm:border-line max-sm:bg-surface/95 max-sm:py-3 max-sm:backdrop-blur max-sm:[--bottom-action-bar-h:0px]")

/**
 * 640px 未満で、主要ボタンの区画を下のタブの上に張り付かせる。
 * sticky の区画は親の要素の外に出ないので、親の要素が低いと下のタブの上まで上がらない
 */
export function BottomActionBar({ children, className = "" }: { children: ReactNode, className?: string }) {
  const barRef = useRef<HTMLDivElement>(null)

  /**
   * 区画の高さを `--bottom-action-bar-h` で親の要素に渡す。中身（エラーの文など）が折り返すと区画の高さが変わるので、固定の値にせず測り直す
   */
  useEffect(() => {
    const bar = barRef.current
    const parent = bar?.parentElement
    if (!bar || !parent) return
    /**
     * ResizeObserver の無い環境（テストの jsdom など）では測らず、変数は既定の 0 のままにする
     */
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => parent.style.setProperty("--bottom-action-bar-h", `${bar.offsetHeight}px`))
    observer.observe(bar)
    return () => {
      observer.disconnect()
      parent.style.removeProperty("--bottom-action-bar-h")
    }
  }, [])

  return (
    <div ref={barRef} className={`${BAR_CLASS} ${className}`}>
      {children}
    </div>
  )
}
```

- 親の要素（`div`・`form`）の `style` に変数を直接書く。親は `style` の props を持たないので React の描画と食い違わない。親に `style` を足すときは、この変数を消さないようにする
- 375×667 で、2 つのボタンの下端（厚みを含む）と下のタブの上端の間は 12px（D31 (4) と同じ測り方）。768px 以上の見た目は変わらない
- テストは `test/components/features/navigation/BottomActionBar.test.tsx`（`ResizeObserver` の無い jsdom でも描けて、親の要素に変数を書かない。#178 の相互レビューの指摘）。区画の位置と高さは jsdom では測れないので、Playwright で測る（D45 (1)）

### そのほかの変更

#### `features/auth/auth.actions.ts`（新規）

今の `app/settings/actions.ts` の `logoutAction` を、中身（catch の中のコメントを含む）を変えずに移す。

```ts
"use server"

import { redirect } from "next/navigation"

import { clearAuthCookies, getRefreshToken } from "@/libs/auth"

import { authApi } from "./auth.api"

export const logoutAction = async () => {
  const refreshToken = await getRefreshToken()
  if (refreshToken) {
    try {
      await authApi.logout(refreshToken)
    } catch {
      /**
       * API 失敗時も Cookie はクリアする
       */
    }
  }
  await clearAuthCookies()
  redirect("/sign-in")
}
```

#### `features/learning-record/get-user-stats.ts`（新規）

`cache` が「同じリクエストの中で 1 回だけ取りに行く」ことを表すので、コメントは付けない。

```ts
import "server-only"

import { cache } from "react"

import type { GetUserStatsResponse } from "@repo/api-schema"

import { learningRecordApi } from "./learning-record.api"

export const getUserStats = cache(async (): Promise<GetUserStatsResponse> => learningRecordApi.getStats())
```

#### `features/user/get-user.ts`

JSDoc から、消す部品の名前（「共通ヘッダー（AppHeader）」）を外す。

```ts
/**
 * 認証中ユーザー（自分自身）を Server 側で取得する。
 * React の cache で包み、同じリクエストの中で何度呼んでも api には 1 回だけ取りに行く。
 */
```

#### `components/ui/Wordmark.tsx`

`/sign-in` でも使うので、文字を出すときの見た目は変えない。押せる範囲は透明な `before` で広げる（文字ありは 121×48、文字を隠すと 44×44。`elementFromPoint` で測った）。

```tsx
import Link from "next/link"

/**
 * ロゴ。学習した日を表す「灯ったマス」をブランドの印にする。
 * isTextHiddenBelowLg で文字を隠しても、読み上げには残す（リンクの名前が無くならないように）。
 * 見た目は小さい（文字があると高さ 23px、文字を隠すと 12px 四方）ので、透明な広がり（before）で押せる範囲を 44px 以上にする
 */
export function Wordmark({ href = "/", isTextHiddenBelowLg = false }: { href?: string, isTextHiddenBelowLg?: boolean }) {
  return (
    <Link
      className={`group relative inline-flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus before:absolute ${
        isTextHiddenBelowLg ? "before:-inset-4 lg:before:inset-x-0 lg:before:-inset-y-3" : "before:inset-x-0 before:-inset-y-3"
      }`}
      href={href}
    >
      <span
        aria-hidden
        className="size-3 rounded-[3px] bg-primary shadow-glow-primary-sm transition-shadow group-hover:shadow-glow-primary-md"
      />
      <span className={`font-code text-[15px] font-medium tracking-tight text-fg ${isTextHiddenBelowLg ? "sr-only lg:not-sr-only" : ""}`}>tech-english</span>
    </Link>
  )
}
```

#### `app/attempts/[id]/page.tsx`（期限切れの表示）

`<AppHeader current="passages" />` を消し、`ExpiredAttemptNotice` の中身を `<AppShell>` で包む（グループの外なので、ここだけ自分でナビを描く）。URL が `/attempts/[id]` なので、どの項目にも今いる印は付かない（D33 (3)）。

```tsx
    <AppShell>
      <ClearAttemptProgress attemptId={attempt.id} />
      <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
```

#### 「共通ヘッダー」を指すコメントと文書

| ファイル | 今 | 後 |
| --- | --- | --- |
| `(with-nav)/settings/delete-account/actions.ts` | 現在のページ（ユーザーを取得する共通ヘッダーを含む） | 現在のページ（ユーザーを取得するナビを含む） |
| `app/settings/delete-account/done/page.tsx` | データを取得せず共通ヘッダーも出さない | データを取得せずナビも出さない |
| `docs/auth.md` | web の Server Component（共通ヘッダーのユーザー取得など） | web の Server Component（ナビのユーザー取得など） |

#### 型の import のパス

| ファイル | 今 | 後 |
| --- | --- | --- |
| `GoalForm.tsx` | `@/app/settings/actions` | `@/app/(with-nav)/settings/actions` |
| `TimezoneSelect.tsx` | `@/app/settings/actions` | `@/app/(with-nav)/settings/actions` |
| `DeleteAccountForm.tsx` | `@/app/settings/delete-account/actions` | `@/app/(with-nav)/settings/delete-account/actions` |
| `StartAttemptForm.tsx` | `@/app/passages/[id]/actions` | `@/app/(with-nav)/passages/[id]/actions` |

## 動作確認

### テスト

5 ファイル・28 件。

#### `apps/web/test/components/features/navigation/nav-items.test.ts`（新規）

```ts
import { isNavItemActive, NAV_ITEMS, type NavItem, type NavItemKey } from "@/components/features/navigation/nav-items"

const findItem = (key: NavItemKey): NavItem => {
  const item = NAV_ITEMS.find(candidate => candidate.key === key)
  if (!item) throw new Error(`NAV_ITEMS に ${key} が無い`)
  return item
}

describe("isNavItemActive", () => {
  describe("正常系", () => {
    it("ホームは / のときだけ今いる項目にする", () => {
      expect(isNavItemActive("/", findItem("home"))).toBe(true)
      expect(isNavItemActive("/passages", findItem("home"))).toBe(false)
    })

    it("読解は一覧と、その下の開始確認でも今いる項目にする", () => {
      expect(isNavItemActive("/passages", findItem("passages"))).toBe(true)
      expect(isNavItemActive("/passages/42", findItem("passages"))).toBe(true)
    })

    it("単語は単語帳のトップで今いる項目にする", () => {
      expect(isNavItemActive("/vocabulary", findItem("vocabulary"))).toBe(true)
    })

    it("進捗は学習履歴でも今いる項目にする", () => {
      expect(isNavItemActive("/progress", findItem("progress"))).toBe(true)
      expect(isNavItemActive("/progress/history", findItem("progress"))).toBe(true)
    })

    it("どの URL でも、今いる項目は多くても 1 つ", () => {
      for (const pathname of ["/", "/passages/42", "/vocabulary", "/progress/history", "/settings"]) {
        expect(NAV_ITEMS.filter(item => isNavItemActive(pathname, item)).length).toBeLessThanOrEqual(1)
      }
    })
  })

  describe("異常系", () => {
    it("区切りでない前方一致は今いる項目にしない", () => {
      expect(isNavItemActive("/passages-archive", findItem("passages"))).toBe(false)
      expect(isNavItemActive("/progressive", findItem("progress"))).toBe(false)
    })

    it("設定ではどの項目も今いる項目にしない", () => {
      expect(NAV_ITEMS.some(item => isNavItemActive("/settings", item))).toBe(false)
      expect(NAV_ITEMS.some(item => isNavItemActive("/settings/delete-account", item))).toBe(false)
    })
  })
})
```

#### `apps/web/test/components/features/navigation/menu-focus.test.ts`（新規）

```ts
import { moveMenuFocusIndex } from "@/components/features/navigation/menu-focus"

describe("moveMenuFocusIndex", () => {
  describe("正常系", () => {
    it("下と Tab は次へ、最後の次は最初に戻る", () => {
      expect(moveMenuFocusIndex(0, 2, "ArrowDown", false)).toBe(1)
      expect(moveMenuFocusIndex(1, 2, "ArrowDown", false)).toBe(0)
      expect(moveMenuFocusIndex(1, 2, "Tab", false)).toBe(0)
    })

    it("上と Shift+Tab は前へ、最初の前は最後に戻る", () => {
      expect(moveMenuFocusIndex(0, 2, "ArrowUp", false)).toBe(1)
      expect(moveMenuFocusIndex(1, 2, "ArrowUp", false)).toBe(0)
      expect(moveMenuFocusIndex(0, 2, "Tab", true)).toBe(1)
    })

    it("Home と End は端へ移る", () => {
      expect(moveMenuFocusIndex(1, 3, "Home", false)).toBe(0)
      expect(moveMenuFocusIndex(0, 3, "End", false)).toBe(2)
    })
  })

  describe("異常系", () => {
    it("メニューの外にフォーカスがあるときは、下で最初・上で最後へ移る", () => {
      expect(moveMenuFocusIndex(-1, 2, "ArrowDown", false)).toBe(0)
      expect(moveMenuFocusIndex(-1, 2, "ArrowUp", false)).toBe(1)
    })

    it("ほかのキーと、項目が無いときは移らない", () => {
      expect(moveMenuFocusIndex(0, 2, "a", false)).toBeNull()
      expect(moveMenuFocusIndex(0, 2, "Enter", false)).toBeNull()
      expect(moveMenuFocusIndex(0, 0, "ArrowDown", false)).toBeNull()
    })
  })
})
```

#### `apps/web/test/components/features/navigation/streak-status.test.ts`（新規）

```ts
import { hasStudiedToday } from "@/components/features/navigation/streak-status"

const buildStreak = (studiedFlags: boolean[]) => ({
  current: 0,
  longest: 0,
  recent_days: studiedFlags.map((hasStudied, index) => ({ date: `2026-12-${String(index + 1).padStart(2, "0")}`, has_studied: hasStudied })),
})

describe("hasStudiedToday", () => {
  describe("正常系", () => {
    it("末尾の日（今日）が学習済みなら true", () => {
      expect(hasStudiedToday(buildStreak([false, true]))).toBe(true)
    })

    it("前の日が学習済みでも、末尾の日（今日）がまだなら false", () => {
      expect(hasStudiedToday(buildStreak([true, false]))).toBe(false)
    })
  })

  describe("異常系", () => {
    it("日が 1 つも無ければ false", () => {
      expect(hasStudiedToday(buildStreak([]))).toBe(false)
    })
  })
})
```

#### `apps/web/test/components/features/navigation/NavLinks.test.tsx`（新規）

```tsx
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { NavLinks } from "@/components/features/navigation/NavLinks"

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/" } }))

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

const LABELS = ["ホーム", "読解", "単語", "進捗"]

const findCurrentLinks = (): HTMLElement[] =>
  screen.getAllByRole("link").filter(link => link.getAttribute("aria-current") === "page")

describe("NavLinks", () => {
  beforeEach(() => {
    pathname.current = "/"
  })

  describe("正常系", () => {
    it.each(["bottom", "side"] as const)("%s：4 つの項目を、アイコンだけの幅でもラベルの名前で読み上げる", (layout) => {
      render(<NavLinks layout={layout} />)

      const links = within(screen.getByRole("list")).getAllByRole("link")
      expect(links.map(link => link.textContent)).toEqual(LABELS)
      expect(screen.getByRole("link", { name: "読解" }).getAttribute("href")).toBe("/passages")
      expect(screen.getByRole("link", { name: "進捗" }).getAttribute("href")).toBe("/progress")
    })

    it("開始確認（/passages/42）では読解だけに今いる印を付ける", () => {
      pathname.current = "/passages/42"
      render(<NavLinks layout="side" />)

      expect(findCurrentLinks()).toEqual([screen.getByRole("link", { name: "読解" })])
    })

    it("学習履歴（/progress/history）では進捗に今いる印を付ける", () => {
      pathname.current = "/progress/history"
      render(<NavLinks layout="bottom" />)

      expect(findCurrentLinks()).toEqual([screen.getByRole("link", { name: "進捗" })])
    })

    it("Tab で項目を上から順に移る", async () => {
      const user = userEvent.setup()
      render(<NavLinks layout="side" />)

      for (const label of LABELS) {
        await user.tab()
        expect(screen.getByRole("link", { name: label })).toBe(document.activeElement)
      }
    })
  })

  describe("異常系", () => {
    it("設定ではどの項目にも今いる印を付けない", () => {
      pathname.current = "/settings"
      render(<NavLinks layout="side" />)

      expect(findCurrentLinks()).toEqual([])
    })
  })
})
```

#### `apps/web/test/components/features/navigation/AvatarMenu.test.tsx`（新規）

```tsx
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AvatarMenu } from "@/components/features/navigation/AvatarMenu"

const { logoutAction, pathname } = vi.hoisted(() => ({ logoutAction: vi.fn(), pathname: { current: "/vocabulary" } }))

vi.mock("@/features/auth/auth.actions", () => ({ logoutAction }))
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

const renderMenu = () => render(<AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />)

describe("AvatarMenu", () => {
  beforeEach(() => {
    logoutAction.mockReset()
    pathname.current = "/vocabulary"
  })

  describe("正常系", () => {
    it("Tab でアバターに移り、Enter で開くと最初の項目にフォーカスする。Esc で閉じてアバターに戻す", async () => {
      const user = userEvent.setup()
      renderMenu()
      const button = screen.getByRole("button", { name: "アカウントのメニュー" })
      expect(button.getAttribute("aria-expanded")).toBe("false")

      await user.tab()
      await user.keyboard("{Enter}")

      expect(button.getAttribute("aria-expanded")).toBe("true")
      expect(screen.getByRole("menu", { name: "アカウント" })).toBeTruthy()
      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)

      await user.keyboard("{Escape}")

      expect(screen.queryByRole("menu")).toBeNull()
      expect(button.getAttribute("aria-expanded")).toBe("false")
      expect(button).toBe(document.activeElement)
    })

    it("Space でも開ける", async () => {
      const user = userEvent.setup()
      renderMenu()

      await user.tab()
      await user.keyboard(" ")

      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)
    })

    it("Tab と上下のキーで項目の間を回り、メニューの外に出ない", async () => {
      const user = userEvent.setup()
      renderMenu()
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))
      const settings = screen.getByRole("menuitem", { name: "設定" })
      const logout = screen.getByRole("menuitem", { name: "ログアウト" })

      await user.tab()
      expect(logout).toBe(document.activeElement)

      await user.tab()
      expect(settings).toBe(document.activeElement)

      await user.tab({ shift: true })
      expect(logout).toBe(document.activeElement)

      await user.keyboard("{ArrowDown}")
      expect(settings).toBe(document.activeElement)

      await user.keyboard("{ArrowUp}")
      expect(logout).toBe(document.activeElement)
    })

    it("設定を押すとメニューを閉じる", async () => {
      const user = userEvent.setup()
      renderMenu()
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      const settings = screen.getByRole("menuitem", { name: "設定" })
      expect(settings.getAttribute("href")).toBe("/settings")
      await user.click(settings)

      expect(screen.queryByRole("menu")).toBeNull()
    })

    it("ログアウトは送信中の文言にし、もう一度押しても送らない", async () => {
      const user = userEvent.setup()
      let finishLogout: (() => void) | undefined
      logoutAction.mockImplementation(async () => new Promise<void>((resolve) => { finishLogout = resolve }))
      renderMenu()
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      await user.click(screen.getByRole("menuitem", { name: "ログアウト" }))
      const pendingItem = await screen.findByRole("menuitem", { name: "ログアウトしています…" })
      await user.click(pendingItem)

      expect(pendingItem.getAttribute("aria-busy")).toBe("true")
      expect(logoutAction).toHaveBeenCalledTimes(1)

      finishLogout?.()
      expect(await screen.findByRole("menuitem", { name: "ログアウト" })).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("メニューの外を押すと閉じ、フォーカスは押した所のまま動かさない", async () => {
      const user = userEvent.setup()
      render(
        <>
          <AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />
          <button type="button">外のボタン</button>
        </>,
      )
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      const outside = screen.getByRole("button", { name: "外のボタン" })
      await user.click(outside)

      expect(screen.queryByRole("menu")).toBeNull()
      expect(outside).toBe(document.activeElement)
    })

    it("開いたままページが移ると（ブラウザの戻るなど）閉じ、Tab はメニューの外へ移る", async () => {
      const user = userEvent.setup()
      const { rerender } = renderMenu()
      const button = screen.getByRole("button", { name: "アカウントのメニュー" })
      await user.click(button)
      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)

      pathname.current = "/passages"
      rerender(<AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />)

      expect(screen.queryByRole("menu")).toBeNull()
      expect(button.getAttribute("aria-expanded")).toBe("false")
      expect(document.activeElement).toBe(document.body)
      await user.tab()
      expect(button).toBe(document.activeElement)
    })

    it("メニューの中の押せない所（名前）を押した後も、Tab で項目に戻り、Esc で閉じる", async () => {
      const user = userEvent.setup()
      renderMenu()
      const button = screen.getByRole("button", { name: "アカウントのメニュー" })
      await user.click(button)

      await user.click(screen.getByText("Alice"))
      await user.tab()
      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)

      await user.click(screen.getByText("Alice"))
      await user.keyboard("{Escape}")
      expect(screen.queryByRole("menu")).toBeNull()
      expect(button).toBe(document.activeElement)
    })

    it("名前が取れなかったときも、アバターのボタンとメニューは使える", async () => {
      const user = userEvent.setup()
      render(<AvatarMenu avatarUrl={null} name={null} placement="top" />)

      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      expect(screen.getByRole("menuitem", { name: "設定" })).toBeTruthy()
      expect(screen.getByRole("menuitem", { name: "ログアウト" })).toBeTruthy()
    })
  })
})
```

#### `apps/web/test/components/features/navigation/StreakIndicator.test.tsx`（新規）

```tsx
import { render, screen } from "@testing-library/react"

import { StreakIndicator } from "@/components/features/navigation/StreakIndicator"

describe("StreakIndicator", () => {
  describe("正常系", () => {
    it("日数と今日学習したかを 1 つの文で読み上げる", () => {
      render(<StreakIndicator current={12} hasStudiedToday />)

      expect(screen.getByText("連続学習 12 日。今日は学習済み")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("まだ学習していない日は、0 日と今日がまだであることを読み上げる", () => {
      render(<StreakIndicator current={0} hasStudiedToday={false} />)

      expect(screen.getByText("連続学習 0 日。今日はまだ学習していません")).toBeTruthy()
    })
  })
})
```

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

- `pnpm --filter web build` の出力の Route の一覧に、`/`・`/passages`・`/passages/[id]`・`/passages/random`・`/vocabulary`・`/vocabulary/session`・`/progress`・`/progress/history`・`/settings`・`/settings/delete-account`・`/settings/delete-account/done`・`/attempts/[id]`・`/attempts/[id]/result` が 1 つずつ出る（グループの中と外で同じ URL ができていない）
- Lighthouse（モバイル、`pnpm --filter web build && pnpm --filter web start`）で `/` と `/passages` を、main と同じ手元の環境で 3 回ずつ測り、中央値で Performance と Accessibility が main より下がっていない（2 点以内の揺れは同じとみなす。C11 と D21。Performance 80 以上・Accessibility 95 以上は M7-3 までの目標）。#171 では `/` が main 79 に対して 78、`/passages` が main 77 に対して 77、Accessibility は `/` 92・`/passages` 100 で main と同じだった
- 本番のビルドでは dev ログイン（`/api/dev/login`）が 404 なので、Playwright と Lighthouse には `pnpm --filter api issue-test-token <userId>` の token を cookie に入れる
- api はユーザーごとに 1 分 300 回の制限があり、全ページ × 全項目を続けて押すと 429 でエラーの画面になる。1 回ごとに 2 秒ほど間を空ける

before / after を `docs/screenshots/web-global-nav/{before,after}-{番号}-{画面}-{375,768,1280}.png` に撮る（ファーストビュー）。

| 番号 | 画面 | 状態 |
| --- | --- | --- |
| 01 | `/` | alice（今日学習済み・明かりが灯る。ホームに印） |
| 02 | `/passages` | 一覧（読解に印） |
| 03 | `/vocabulary` | カードあり（単語に印） |
| 04 | `/progress/history` | 「進捗」に今いる印 |
| 05 | `/settings` | どの項目にも印が無い。`05-settings-menu` はアバターのメニューを開いた状態（after だけ） |
| 06 | `/attempts/[id]`・`/vocabulary/session`・`/attempts/[id]/result` | ナビが出ない（after だけ） |
| 07 | `/` | bob（明かりが暗い・0 日） |
| 08〜11 | `/passages/[id]`・`/progress`・`/settings/delete-account`・期限切れの `/attempts/[id]` | ナビの付き方 |
| 12 | `/` | bob が 1 問解いて結果の「マイページへ」で戻った後（1 日・灯る。after だけ） |
| 13 | `/passages/999999`・`/attempts/999999` | グループの中の 404 はナビ付き、外はナビなし |
| 14・15 | キーボードのフォーカス | ナビの項目（375px は下のタブ）、メニューの項目（after だけ） |
| 16 | 800×360 | 項目の場所だけがスクロールし、アバターとメニューが出る（after だけ） |
| 17 | `/vocabulary`（375・1280） | `/passages` でメニューを開き、ブラウザの「戻る」で戻った後。before は開いたまま、after は閉じている |
| 18 | 空の状態（375 だけ） | 単語帳が空（bob）・絞り込み 0 件・公開中 0 件。次の行動のボタン（または説明の文）が下のタブより上にある（D31 (4)。after だけ） |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | alice、今日 1 問解いた | 375px・768px・1280px で、ナビのある 9 ページ（`/`・`/passages`・`/passages/[id]`・`/vocabulary`・`/progress`・`/progress/history`・`/settings`・`/settings/delete-account`・期限切れの `/attempts/[id]`）からナビの 4 項目を 1 回ずつ押す | どのページからも 1 回の操作で行け、今いる印（`aria-current="page"`）が移る |
| 正常（キーボード） | alice | Tab でナビの項目とアバターに移り、Enter で開く・`↓` `Tab` で移る・`Esc` で閉じる。Space で開いて Enter | フォーカスが見え、メニューの外に出ず、`Esc` でアバターに戻る。Enter で「設定」に移るとメニューは閉じる |
| 正常（ログアウト） | alice | アバターのメニューの「ログアウト」 | `/sign-in` に移り、もう一度 `/` を開くとログインに案内される |
| 境界（メニューを開いたまま戻る） | alice | 375px・768px・1280px で `/vocabulary` →「読解」で `/passages` に移り、アバターのメニューを開いて（押して・Enter で）ブラウザの「戻る」。「進む」も | 戻った先でメニューが閉じ（`aria-expanded="false"`）、Tab はメニューの中を回らない。もう一度押すと開く |
| 空 | bob、何もしない | `/` を開く | 連続学習日数が「0 日」で明かりが暗い。読み上げは「連続学習 0 日。今日はまだ学習していません」 |
| ナビを出さない画面 | alice | 解答（`/attempts/[id]`）・単語帳の 1 回分・結果 | ナビが出ない |
| 境界（戻ったときの日数） | bob | 1 問解いて提出し、結果から「マイページへ」で `/` に戻る | 連続学習日数が「1 日」になり、明かりが灯る |
| 境界（幅） | alice | 639px・640px・1023px・1024px | 640px でアイコンだけのサイドバー、1024px でラベルつきのサイドバーに切り替わる。横スクロールが出ない |
| 境界（低い画面） | alice | 800×360（スマホの横向き）・1024×400 で `/passages` を開き、アバターを押す | 項目の場所だけがスクロールし、アバターは画面の中。メニューが上に開く |
| 境界（固定のバーとフォーカス） | alice、375×667 | `/progress`・`/passages`・`/settings`・`/vocabulary` を Tab で最後まで移る。600px スクロールしてからメニューを Esc で閉じ、Shift+Tab でロゴに移る | Tab で前へ進めたとき、フォーカスした要素は輪を含めて上下のバーの裏に入らない（Shift+Tab で `textarea` に戻ったときは上が隠れる。設計方針の `scroll-margin` の項）。Esc と Shift+Tab でページが動かない |
| 境界（空の状態と下のタブ） | bob の `/vocabulary`（単語帳が空）、alice の `/passages?difficulty=3`（絞り込み 0 件）、公開中の問題を写した DB で下書きに戻した `/passages`（公開中 0 件）。375×667 | 次の行動のボタン（「問題一覧へ」「絞り込みを解除する」）と説明の文の下端を、下のタブの上端と比べる | ボタンの下端（`--lip` の厚みを含む）が下のタブの上端から 8px 以上離れている（D31 (4)）。#171 で M1-8 を取り込んだ後に測ると、絞り込み 0 件が 12px、単語帳が空が 146px、公開中 0 件の説明の文が 134px だった |
| エラー | alice | 存在しない問題（`/passages/999999`） | 404 の画面がナビ付きで出る（root の `not-found.tsx`。D33 (2)）。グループの外の `/attempts/999999` はナビなし |

データの戻し方：確かめるときは `tech-english_dev` を写した worktree の DB を使う。bob の提出を戻すときは、`reading_attempts` テーブルの bob（id 41）の行を消す（`attempt_answers` テーブルと `attempt_word_lookups` テーブルの行は cascade で消える）。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 375px・768px・1280px の各幅で、全ページ（ナビのあるページ）からナビの全項目に 1 回の操作で行ける | 上の D3 の「正常」とスクリーンショット |
| キーボードだけでナビとアバターのメニューを操作できる（Tab・Enter・Esc） | D3 の「キーボード」、`AvatarMenu.test.tsx`・`NavLinks.test.tsx` |
| 解答・単語帳の 1 回分ではナビが出ない | スクリーンショット 06 |
| HTB・Duolingo のナビとの比較表（品質ゲートの C） | 下の表を PR に載せる |
| ★ `AppHeader` が残っていない | `grep -rn "AppHeader" apps/web/src --include='*.tsx' \| grep -v "apps/web/src/app/mock/"` が何も返さない |
| ★ Lighthouse（モバイル）で `/` と `/passages` の Performance と Accessibility が main より下がっていない（C11・D21） | main と PR の結果を PR に載せる |
| ★ 押せる物が 375px で 44px 四方以上（C5） | 下のタブ・アバター・メニューの項目・ロゴを DOM で測る |

比較表の観点（「上回る / 同等 / 劣る」と根拠のスクリーンショット）。

| 観点 | 参考 |
| --- | --- |
| 項目の数と、迷わずに主な機能へ行けるか | HTB の左のサイドバー、Duolingo の web の左のサイドバー |
| 今いる場所が色以外でも分かるか | 同上 |
| スマホで親指が届くか（下のタブ） | Duolingo のアプリの下のタブ |
| 連続学習日数がいつも見えるか | Duolingo の上のバーの連続日数 |
| アカウントの操作（設定・ログアウト）の場所 | HTB のアバターのメニュー |
| キーボードで操作できるか | ― |

## 次の step での利用

- **step7（M1-7 ホームの器）**: `(with-nav)/page.tsx` を消し、`(with-nav)/(home)/page.tsx` にホームを置く。`getUserStats` をホームでも使う（ナビと 1 回の取得）。ナビのラベルとずれた「マイページ」の文言を直す（D33 (6)）
- **step9（M1-9 読み込み中）**: `(with-nav)/**/loading.tsx` の骨組みは、ナビの内側（本文の場所）だけに出る
- **M2-4（XP の表示）**: `NavStatus` の連続学習日数の右に `XpIndicator` を足す（[未決 8](../README.md#未決事項)）。XP の数字も、ナビでは Rubik にせず UI の書体にする（D33 (1)）。1024px 以上では、連続学習日数と XP をまとめてサイドバーの上（ロゴの下）に上げる（左下では目に入りにくいため。D37 (1)）。中身を変えたら、同じ `NavStatus.tsx` の `NavStatusPlaceholder` の寸法も合わせる
- **M2-5（ボード）**: ナビのアイコンの形（`d`）を `navigation/nav-icon-paths.ts` の `NAV_ICON_PATHS` に移し、`grammar`（`nav-grammar.svg`）を足す。マスの読解・単語・文法のアイコンは、ここから同じ形を使う（1 つの意味に 1 つの形。D45 (5)）
- **M3-3（文法の章の一覧）**: `NAV_ITEMS` の 4 番目に「文法」（`/grammar`、前方一致）を足す。アイコンの形は M2-5 が `NAV_ICON_PATHS` に足した `grammar` を使う。下のタブは `grid-cols-5` にする
- **主要ボタンが下のタブに隠れる画面**: `BottomActionBar` で包み、主要ボタンを含むカードやフォームの直下に置く（M1-12）
- **M3-4（節の解説）**: 節を読むときにサイドバーをアイコンだけに畳む（`AppShell` に畳む状態を足す）
- **M3-8（ログインなしで解説を読む）**: ログインしていないときの `NavStatus`（アバターの代わりに「ログイン」）
- **M4-2（一覧を作り直す）**: 問題一覧の見出し「問題」をナビのラベル「読解」とそろえる（D33 (6)）
- **M5-5（プランの画面）**: アバターのメニューに「プラン」を足す
- **M7-0（表示の速さ）**: ナビのある画面を開くたびに `GET /api/user/stats` を 1 回呼ぶことを前提に、stats の応答時間を測る（D33 (4)）
- **safe area の PR（M7-3 より前）**: root の `layout.tsx` に `viewport-fit=cover` を足すときに、下のタブの `env(safe-area-inset-bottom)` が効くことと、横向きの左右・上の余白を確かめる（D33 (5)）
- **意図的に省いたもの**: グループの `error.tsx`（エラーでもナビを残す）、ナビのアイコンの正式なデザイン（M1-11〈#176〉で差し替えた）、ルミの顔の連続日数の印、本文へ飛ぶスキップリンク
