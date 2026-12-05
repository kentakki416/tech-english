# step4: XP の表示（M2-4）

XP が増えたことが分かるようにする。ナビ（`NavStatus`）の連続学習日数の右に XP の累計を出し、読解の結果画面と単語帳のふりかえりの一番上に、得たもの 3 つの札（読解は「正解」「得た XP」「時間」、単語帳は「覚えた」「まだ」「得た XP」）と XP の内訳の 1 行を出す。札の数は 0 から増える動きで出し、`prefers-reduced-motion` では動かさずに最後の値を出す。仕様は [README の「XP」](../README.md#xp)。

札と内訳の行は、問題を解いた後の画面の「完了の区画」（[relaunch/design/completion-screen.md](../../../relaunch/design/completion-screen.md)）の下半分にあたる。札の上のルミ・見出し・一言、札の下の連続日数、出る順の動き（1.5 秒以内・押せば飛ぶ）は step7（M2-7）が足す。文法の節の完了（M3-5）と章末テストの結果（M3-6）も同じ札を使う（`relaunch/decisions.md` の D80 (4)）。

値はすべて api が返したものを描く（R5）。結果画面は `GET /api/attempt/:id` の `rewards.xp`（step1 で `submittedAttemptSchema` に足す）、ふりかえりは単語帳の答えのレスポンスの `rewards.xp` を 1 回分の保存できた答えだけ足し合わせ、累計は `GET /api/user/stats` の `xp.total` を使う。重みの計算は web に書かない。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [画面の状態](#画面の状態)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | コンポーネント | 変わること |
| --- | --- | --- |
| ナビのあるページ全部（`app/(with-nav)/**`） | `AppShell`・`NavStatus`（Server・async） | 連続学習日数の右に XP の累計。1024px 以上では、連続学習日数と XP をまとめてサイドバーの上（ロゴの下）に上げ、アバターは左下に残す（D37 (1)・D59） |
| `/attempts/[id]/result` | `page.tsx`（Server）→ `ResultScreen`（Client） | 結果の列（1024px 以上は右の列、未満は本文の上）の一番上の点数の区画を、3 つの札（正解・得た XP・時間）と内訳の 1 行（累計を括弧で）に替える。読む速さとアシストの使用は札の下に小さく残す |
| `/vocabulary/session` | `page.tsx`（Server）→ `VocabularySession`（Client）→ `SessionReview` | ふりかえりの「覚えた / まだ」の数を 3 つの札（覚えた・まだ・得た XP）に替え、下に内訳の 1 行（累計を括弧で） |

### 呼び出す API

| メソッド / パス | 呼び出すタイミング | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/user/stats` | ナビ（今のまま）、結果画面とふりかえりの累計（新しく） | Server Component（`getUserStats`。`cache`） | 必須 |
| `GET /api/attempt/:id` | 結果画面（今のまま。`rewards` が足される） | Server Component（`attemptApi.getDetail`） | 必須 |
| `POST /api/vocabulary/review` | 単語帳の 1 枚の答え（今のまま。`rewards` が足される） | Server Action（`reviewVocabularyCardAction`） | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/xp/xp-labels.ts`（新規） | XP の数の書き方、内訳の名前と、内訳を読点でつないだ 1 行。内訳の 1 項目の型は `@repo/api-schema` の `XpBreakdownItemResponse` を使う（F6） |
| `apps/web/src/features/xp/count-up.ts`（新規） | 数が増える動きの途中の値 |
| `apps/web/src/features/learning-reward/completion-stats.ts`（新規） | 札の数の書き方（数・XP・時間）と、読解の「時間」の札の補足 |
| `apps/web/src/features/vocabulary/session-rewards.ts`（新規） | 1 回分の答えの報酬を足し合わせる |
| `apps/web/src/libs/prefers-reduced-motion.ts`（新規） | `prefers-reduced-motion` を読む（`usePrefersReducedMotion`・`readPrefersReducedMotion`。step6・step10 も使う）。main の `use-card-tilt.ts`・`FlashCard.tsx` と #181 の `BottomActionBar.tsx` にも同じ `matchMedia` の 1 行があるが、置き換えはこの step の範囲の外（A1）。新しく書く部品だけがこれを使う |
| `apps/web/src/components/features/learning-reward/use-count-up.ts`（新規） | 数が増える動きのフック |
| `apps/web/src/components/features/learning-reward/CompletionStats.tsx`（新規） | 得たもの 3 つの札（`CompletionStats`・`CompletionStatCard`）と、その下の内訳の 1 行。置き場所は M2-7・M3-5 の部品と同じ `learning-reward` |
| `apps/web/src/components/features/navigation/XpIndicator.tsx`（新規） | ナビの XP の累計 |
| `apps/web/src/components/features/navigation/NavStatus.tsx` | `XpIndicator` を足し、1024px 以上のロゴの下に出す置き方 `side-header` を足す。同じファイルの取得中の空の場所（`NavStatusPlaceholder` の `PLACEHOLDER_SIZE_CLASS`）の寸法を、XP を足した後の大きさに合わせる |
| `apps/web/src/components/features/navigation/AppShell.tsx` | 1024px 以上で、連続学習日数と XP の場所をサイドバーの左下からロゴの下に移す。アバターは左下に残す（D37 (1)・D59） |
| `apps/web/src/app/attempts/[id]/result/page.tsx` | `getUserStats` を並べて取得し、累計を渡す |
| `apps/web/src/app/attempts/[id]/result/loading.tsx` | 点数の区画の骨組みを、札 3 つ・内訳 1 行・読む速さとアシストの 2 列の形にする（読み込み後にずれないように） |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | 点数の区画（スコアの四角・「問正解」・時間の棒）を `CompletionStats` に替え、読む速さとアシストの使用を下に小さく残す |
| `apps/web/src/app/vocabulary/session/actions.ts` | 保存できたときに `rewards` を返す |
| `apps/web/src/app/vocabulary/session/page.tsx` | `getUserStats` を並べて取得し、1 回分の前の累計を渡す |
| `apps/web/src/components/features/vocabulary/VocabularySession.tsx` | 答えに `rewards` を持たせる |
| `apps/web/src/components/features/vocabulary/SessionReview.tsx` | 「覚えた / まだ」の数を `CompletionStats`（覚えた・まだ・得た XP）に替える。M1-12b がまだなら、640px 未満で主要ボタンを画面の下に張り付かせる（D62 (2)） |
| `apps/web/test/features/xp/xp-labels.test.ts`・`count-up.test.ts`（新規）・`apps/web/test/features/learning-reward/completion-stats.test.ts`（新規）・`apps/web/test/features/vocabulary/session-rewards.test.ts`（新規） | テスト |
| `docs/screenshots/web-xp-display/` | before / after |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 問題を解いた後の画面（O15 (4)） | [completion-screen.md](../../../relaunch/design/completion-screen.md) の「完了の区画の形」と「画面ごとの中身」 | 札は等しい幅で横に 3 つ（間 8px、640px 以上 12px）。地 `raised` の 60%、枠 1px `line`、角丸 `rounded-card`、内側 10px / 8px / 12px。上に名前（11px 700、色つき）、数（Rubik 800 26px、`tabular-nums`）、下に補足（11px `fg-faint`）。内訳の行は札の下に 12px `fg-muted`。ルミ・見出し・連続日数・動きは step7 |
| ナビ | [screens.md の「全画面に共通すること」](../../../relaunch/design/screens.md#全画面に共通すること) | XP は藤色（`select`）。黄緑は進捗、藤色は XP と分ける |
| 文法の確認問題の見出し | screens.md の「節のページ」 | 「+15 XP」を藤色で出す作り（数字は Rubik）。札の「得た XP」も同じ色と書体にそろえる |
| 試作 | `relaunch/design/prototypes/index.html` | 数字は Rubik 800〜900、`tabular-nums`。ただしナビの数字は Rubik にしない（D33 (1)。下の設計方針） |

モックとの違い：screens.md の進捗の「今週の XP」のカードは M6-4 で作る。この step はナビの累計と、完了の区画の札と内訳の行だけ。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step1（M2-1） | `rewards.xp`（`earned`・`breakdown`）、`GET /api/user/stats` の `xp` | 前提 |
| M1-5（design-foundation の step5） | `NavStatus`・`getUserStats`（`cache`） | 前提 |
| M1-3（design-foundation の step3） | ボタンの部品（`ResultScreen`・`SessionReview` のボタンは M1-3 で置き換え済み） | 前提 |
| M1-9（design-foundation の step9） | `app/attempts/[id]/result/loading.tsx` | 前提（マージ済み。#190）。骨組みの点数の箱を札の形にする |
| M1-12b（#192。D62 (2)） | ふりかえりの主要ボタンを 640px 未満で画面の下に張り付かせる `BottomActionBar` の `placement="page-bottom"` | 前提（マージ済み。2026-12-05）。札を足しても、その張り付く形のまま変えない |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant P as result/page.tsx（Server）
    participant S as ResultScreen（Client）
    participant C as CompletionStats
    participant API as Express API

    U->>P: /attempts/:id/result を開く
    par
        P->>API: GET /api/attempt/:id（rewards 付き）
    and
        P->>API: GET /api/user/stats（cache。失敗なら null）
    end
    API-->>P: 結果と rewards.xp、stats.xp.total
    P->>S: result・xpTotal
    S->>C: 正解の数・得た XP・時間、内訳の 1 行
    C->>C: useCountUp（札ごと。reduced motion なら最後の値）
    C-->>U: 3 / 4・+25・6:12（数が増える）と「初めての問題 +10、正解 3 問 +15（累計 1,240 XP）」
```

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant V as VocabularySession（Client）
    participant A as reviewVocabularyCardAction
    participant API as Express API
    participant R as SessionReview

    U->>V: カードに答える（10 枚まで）
    loop 1 枚ごと（保存を待たずに次へ）
        V->>A: 答え
        A->>API: POST /api/vocabulary/review
        API-->>A: due_date・stage・rewards
        A-->>V: status: saved と rewards
    end
    V->>R: answers（rewards 付き）・1 回分の前の累計
    R->>R: summarizeSessionXp（保存できた答えだけ足す）
    R-->>U: 覚えた 8・まだ 2・+10 の札と「単語 10 枚 +10（累計 1,250 XP）」
```

### 処理の流れ

1. ナビ：`NavStatus` は今と同じく `getUserStats` で取得し、`stats.xp.total` を `XpIndicator` に渡す（取得に失敗したら連続学習日数と同じく出さない）
2. 結果画面：`page.tsx` が `loadAttempt` と `getUserStats` を並べて取得する。統計の失敗は累計を出さないだけにする
3. `ResultScreen` が正答数・`rewards.xp.earned`・かかった時間を `CompletionStats` の 3 つの札にし、`rewards.xp.breakdown` と累計を `describeXpBreakdownSummary` で内訳の 1 行にする
4. 札は数を `useCountUp` で 0 から数え上げる。内訳の行は api の内訳の順に読点でつなぎ、累計が取れれば括弧で足す
5. 単語帳：`reviewVocabularyCardAction` が保存できた答えの `rewards` を返し、`VocabularySession` が答えに持たせる
6. ふりかえり：`summarizeSessionXp` が保存できた答えの XP と内訳を足し、`page.tsx` が渡した 1 回分の前の累計に得た XP を足して累計にする。「覚えた」「まだ」「得た XP」の札と内訳の 1 行にする

## 画面の状態

| 場所 | 状態 | 出す内容 |
| --- | --- | --- |
| ナビ | 統計を取れた | 藤色の数字と「XP」（「1,240 XP」）。読み上げは「累計 1240 XP」 |
| ナビ | 統計を取れない | 出さない（連続学習日数と同じ） |
| 結果画面 | いつも | 3 つの札：「正解」3 / 4（補足に正誤の小さなマス）・「得た XP」+25（名前と数が藤色）・「時間」6:12（補足「制限 10:00」、超えたら `wrong` の色で「1:05 超過」）。札の下に内訳の 1 行「初めての問題 +10、正解 3 問 +15（累計 1,240 XP）」。その下に罫線と、読む速さ・アシストの使用の 2 列（12px） |
| 結果画面 | 統計を取れない | 内訳の行の括弧（累計）だけ出さない |
| ふりかえり | 保存できた答えがある | 3 つの札：「覚えた」8（名前が黄緑）・「まだ」2・「得た XP」+10。札の下に内訳の 1 行「単語 10 枚 +10（累計 1,250 XP）」、その下に今の進み具合のマス |
| ふりかえり | 保存中の答えがある | 「得た XP」の札を「…」と補足「計算しています」にし、内訳の行は空ける（高さは取る）。保存が終われば数を出す |
| ふりかえり | 得た XP が 0（全部保存に失敗した・今日の分でないカードだけだった） | 「得た XP」の札は「0」、内訳の行は「この回で得た XP はありません（累計 1,240 XP）」。保存に失敗したカードは今の「もう一度送る」で送り直すと数に入る |
| どこでも | `prefers-reduced-motion: reduce` | 数は動かさず、最初から最後の値 |

内訳の行の名前：

| `kind` | 行の名前 | 例 |
| --- | --- | --- |
| `reading_first_submission` | 初めての問題 | +10 |
| `reading_repeat_submission` | 解いたことのある問題 | +5 |
| `reading_correct_answers` | 正解 {count} 問 | 正解 3 問 +15 |
| `vocabulary_review` | 単語 {count} 枚 | 単語 10 枚 +10 |
| `unit_completed` | ユニットを完了 | +20 |

`amount` が 0 の項目（正解 0 問）は出さない。項目は api の順に「初めての問題 +10、正解 3 問 +15」と読点でつなぎ（中黒で並べない。B5）、累計が取れれば「（累計 1,240 XP）」を足す。

## 設計方針

- **XP の色は藤色（`select`）**。黄緑は進捗とボタンの色なので、XP に使うと主要ボタンと紛れる（screens.md）
- **数字の書体は、結果画面とふりかえりの札の数だけ Rubik（`font-display` 800）にし、ナビの累計は UI の書体（Plex Sans JP 700、`font-bold`）にする**（D33 (1)）。ナビは全ページに出るので、ナビで Rubik を使うと Rubik を使わないホームでも字形（35KB）を読み、`/` の Lighthouse が下がる（M1-5 で連続学習日数の数字を Rubik から戻したのと同じ理由。`StreakIndicator.tsx` のコメント）。結果画面とふりかえりは C11 の対象の画面ではない
- **値は api の値をそのまま描く**。内訳の行は api の `breakdown` の順に並べ、名前だけを web で付ける（`xp-labels.ts`）。重み（初めて 10・正解 5 など）を web に書かない（R5・F6）
- **累計は統計（`GET /api/user/stats`）の値**。結果画面とふりかえりはナビの外の画面（解答・結果・1 回分はナビを出さない）なので、そこでも累計を出してロードマップの完了条件「得た XP と累計が api の値と一致」を満たす。結果画面は提出の後に取るので、この提出の分が入った累計になる。ふりかえりは 1 回分の前に取った累計に、この回で得た XP を足す（別の端末で同時に学んだときだけずれるが、ナビに戻れば正しい値になる）
- **ふりかえりの XP は報酬が返ってきた答えだけ**を足す。報酬が返っていない答え（保存に失敗した答え）は XP が分からない。通信が切れて失敗になったときは api では保存済みで XP が付いていることがあるが、送り直すと api が `client_review_id` で同じ答えの報酬を返すので、送り直して保存できれば足され、二重には数えない
- **数が増える動きは 600ms、最初は速く最後はゆっくり**（`ease-out-soft` と同じ考え方の 3 次の減速）。途中の値は純関数 `calculateCountUpValue` にしてテストする。3 つの札の数（正解の数・得た XP・時間の秒）に同じ動きを使う。札ごとに少しずつずらして数える出る順は step7 が足す
- **reduced motion は `useSyncExternalStore` で `matchMedia` を読む**。effect の中で同期に `setState` しない（`eslint-plugin-react-hooks` 7 の規則）。サーバーの描画では 0 から始め、reduced motion の人にはハイドレーションのときに最後の値に変わる（動きではなく値の切り替え）。読み上げには最初から最後の値を `sr-only` で渡す
- **+XP を出すのは完了の画面だけ**（B8）。解答中・カードをめくっている間は出さない。ナビの累計は B8 の対象外（品質ゲートの B8 に D27 として書き足し済み）
- **1024px 以上では、連続学習日数と XP をまとめてサイドバーの上（ロゴの下）に出す**（D37 (1)）。M1-5 ではサイドバーの左下に 16px で出していて、Duolingo の web（右の列の上）や HTB（上の帯の右）より目に入りにくかった（#171 の相互レビュー）。M1-5 の `NavStatus` は連続学習日数とアバターを 1 つの塊で描くので、1024px 以上では連続学習日数と XP の塊とアバターを分け、アバター（設定とログアウトの入口）は左下に残す（D59。サイドバーの左下に自分のメニューを置く形は Slack・Discord など広く使われ、M1-5 から位置を変えないので慣れた人を迷わせない。上を学習の数字だけにする）。640〜1023px のアイコンだけのサイドバーと 640px 未満の上のバーは今の場所のまま。同じ値を幅ごとに 2 か所に描くときは、出さない方を `hidden`（`display: none`）にして読み上げで 2 回読ませない。`getUserStats` は `cache` で包んであるので、2 か所で呼んでも取得は 1 回
- **サイドバーの高さが低い画面でも項目とアバターを隠さない**（C13）。1024px 以上でロゴの下に数字の塊を足すと項目の場所が狭くなる。今の `AppShell` と同じく項目の場所（`nav`）だけをスクロールさせ、数字の塊とアバターは `shrink-0` にする。1280×600 で項目の場所がスクロールし、アバターが画面に残ることを確かめる
- **取得中の空の場所の寸法も一緒に直す**。M1-5 は取得の間に、取得後と同じ大きさの空の場所（`NavStatus.tsx` の `NavStatusPlaceholder`）を置き、読み込み後にナビの中の物が動かないようにしている（C10）。XP を足すと中身の高さ・幅が変わるので、同じファイルの `PLACEHOLDER_SIZE_CLASS` を合わせないと、640〜1023px のサイドバーで読み込み後に連続学習日数とアバターの位置が動く
- **結果とふりかえりの得たものは、完了の区画の 3 つの札にまとめる**（D80 (4)。completion-screen.md の案 B）。XP を点数の下の別の区画（見出し・大きな数・内訳の行）にすると、点数・XP・時間が 3 か所に分かれ、375px で XP の区画がファーストビューの下端にかかる。札は等しい幅で横に並べ、名前の色で役割を示す（正解は `correct`、覚えたは `primary`、得た XP は名前と数の両方を `select`、時間とまだは `fg-muted`）。色だけで伝えず、名前の文字で示す
- **この step は札と内訳の行と骨組みまで**（D80 (4)）。札の上のルミ・見出し・一言、札の下の連続日数、出る順（1.5 秒以内・押せば飛ぶ）と、低い点のときの「間違えた N 問の解説を見る」は step7（M2-7）が `CompletionHero` で包んで足す。札を先に作っておくと、step7 で XP の区画を作り直さずに済む
- **結果画面の点数の区画は札に置き換える**。スコアの四角と「問正解」の大きな数は「正解」の札に（正誤の四角は補足の小さなマス。`ScoreSquares` の `sm`）、かかった時間と時間の棒は「時間」の札に入る（超過は補足を `wrong` の色で「1:05 超過」）。超過したかは api の `is_overtime` で決める。読む速さとアシストの使用は罫線の下に 2 列で小さく（12px）残す。アシストの使用は「和訳 0 段落、設問の和訳 0 問、単語 0 回、読み上げ 0 段落」と読点でつないだ 1 つの文にする。名前・数・単位の間の空白は改行しない空白（U+00A0）にする（数と単位の間で折り返すと、375px で「問、」「段落」だけが次の行に残るため）。項目ごとに折り返さない形（`whitespace-nowrap`）にはしない。行の余りを使えず、数が 2 桁になると 375px で 4 行になって骨組み（3 行）とずれるため（実装で測った。今の形は 360・375px で数が 1〜3 桁とも 3 行）
- **ふりかえりの「覚えた」と「まだ」は別の札にする**（D62 (6) をこの step で済ませる）。今の「覚えた 6 / 4 まだ」は分数に読める。今の進み具合のマス（10 枚の正誤）は札と内訳の行の下に残す
- **補足と内訳の行は、中身が無いときも 1 行の高さを取る**。ふりかえりは保存が終わると「得た XP」の札の補足と内訳の行が替わるので、そこで札と下の物が動かないようにする（C10）
- 結果画面の骨組み（M1-9 の `loading.tsx`）の点数の箱を、札 3 つ・内訳 1 行・読む速さとアシストの 2 列の形にする（C10）。ルミの丸と見出しの箱は、この step の画面にまだ無いので置かない（置くと読み込み後に下がずれる）。step7 が中身と一緒に足し、1 秒を超えたらルミの丸の場所でルミが待つ形は M1-9d が足す（D80 (1)）

## 対応内容

### `apps/web/src/features/xp/xp-labels.ts`（新規）

```ts
import type { XpBreakdownItemResponse } from "@repo/api-schema"

type XpBreakdownLine = {
  amount: number
  kind: XpBreakdownItemResponse["kind"]
  label: string
}

const XP_AMOUNT_FORMAT = new Intl.NumberFormat("ja-JP")

export const formatXpAmount = (amount: number): string => XP_AMOUNT_FORMAT.format(amount)

const describeXpBreakdownItem = (item: XpBreakdownItemResponse): string => {
  switch (item.kind) {
  case "reading_correct_answers":
    return `正解 ${item.count} 問`
  case "reading_first_submission":
    return "初めての問題"
  case "reading_repeat_submission":
    return "解いたことのある問題"
  case "unit_completed":
    return "ユニットを完了"
  case "vocabulary_review":
    return `単語 ${item.count} 枚`
  }
}

/**
 * 0 XP の項目（正解 0 問）は出さない。並びは api の順のまま
 */
const buildXpBreakdownLines = (breakdown: readonly XpBreakdownItemResponse[]): XpBreakdownLine[] =>
  breakdown
    .filter(item => item.amount > 0)
    .map(item => ({ amount: item.amount, kind: item.kind, label: describeXpBreakdownItem(item) }))

/**
 * 完了の区画の札の下の 1 行。累計は統計を取れたときだけ括弧で足す
 */
export const describeXpBreakdownSummary = ({
  breakdown,
  total,
}: {
  breakdown: readonly XpBreakdownItemResponse[]
  total: number | null
}): string => {
  const items = buildXpBreakdownLines(breakdown).map(line => `${line.label} +${formatXpAmount(line.amount)}`)
  const earned = items.length > 0 ? items.join("、") : "この回で得た XP はありません"
  return total === null ? earned : `${earned}（累計 ${formatXpAmount(total)} XP）`
}

export const forTesting = { buildXpBreakdownLines }
```

### `apps/web/src/features/xp/count-up.ts`（新規）

```ts
export const COUNT_UP_DURATION_MS = 600

export const calculateCountUpValue = ({
  durationMs,
  elapsedMs,
  target,
}: {
  durationMs: number
  elapsedMs: number
  target: number
}): number => {
  if (durationMs <= 0 || elapsedMs >= durationMs) return target
  if (elapsedMs <= 0) return 0
  const progress = elapsedMs / durationMs
  return Math.round(target * (1 - (1 - progress) ** 3))
}
```

### `apps/web/src/features/learning-reward/completion-stats.ts`（新規）

```ts
import { formatXpAmount } from "@/features/xp/xp-labels"
import { formatSeconds } from "@/libs/format"

export type CompletionStatFormat = "count" | "duration" | "xp"

export const formatCompletionStatValue = (format: CompletionStatFormat, value: number): string => {
  switch (format) {
  case "count":
    return String(value)
  case "duration":
    return formatSeconds(value)
  case "xp":
    return value === 0 ? "0" : `+${formatXpAmount(value)}`
  }
}

/**
 * 超過したかは api の is_overtime で決める。経過と制限の差は超過の長さを出すのにだけ使う
 */
export const describeTimeLimitNote = ({
  elapsedSeconds,
  isOvertime,
  timeLimitSeconds,
}: {
  elapsedSeconds: number
  isOvertime: boolean
  timeLimitSeconds: number
}): string => (isOvertime ? `${formatSeconds(elapsedSeconds - timeLimitSeconds)} 超過` : `制限 ${formatSeconds(timeLimitSeconds)}`)
```

### `apps/web/src/features/vocabulary/session-rewards.ts`（新規）

```ts
import type { LearningActivityRewards, XpBreakdownItemResponse } from "@repo/api-schema"

export type SessionAnswerRewards = {
  rewards: LearningActivityRewards | null
}

export type SessionXpSummary = {
  breakdown: XpBreakdownItemResponse[]
  earned: number
}

const mergeXpBreakdowns = (lists: readonly (readonly XpBreakdownItemResponse[])[]): XpBreakdownItemResponse[] => {
  const merged = new Map<XpBreakdownItemResponse["kind"], XpBreakdownItemResponse>()
  for (const item of lists.flat()) {
    const current = merged.get(item.kind)
    merged.set(item.kind, current
      ? { amount: current.amount + item.amount, count: current.count + item.count, kind: item.kind }
      : { ...item })
  }
  return [...merged.values()]
}

/**
 * 報酬が返ってきた答え（rewards がある）だけを足す。報酬が返っていない答えは XP が分からない（送り直すと api が同じ答えの報酬を返す）
 */
export const summarizeSessionXp = (answers: readonly SessionAnswerRewards[]): SessionXpSummary => {
  const saved = answers.flatMap(answer => (answer.rewards ? [answer.rewards] : []))
  return {
    breakdown: mergeXpBreakdowns(saved.map(rewards => rewards.xp.breakdown)),
    earned: saved.reduce((sum, rewards) => sum + rewards.xp.earned, 0),
  }
}
```

### `apps/web/src/libs/prefers-reduced-motion.ts`（新規）

```ts
"use client"

import { useSyncExternalStore } from "react"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

const subscribe = (listener: () => void) => {
  const media = window.matchMedia(REDUCED_MOTION_QUERY)
  media.addEventListener("change", listener)
  return () => media.removeEventListener("change", listener)
}

export const readPrefersReducedMotion = (): boolean => window.matchMedia(REDUCED_MOTION_QUERY).matches

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, readPrefersReducedMotion, () => false)
}
```

### `apps/web/src/components/features/learning-reward/use-count-up.ts`（新規）

```ts
"use client"

import { useEffect, useState } from "react"

import { calculateCountUpValue, COUNT_UP_DURATION_MS } from "@/features/xp/count-up"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

export function useCountUp(target: number): number {
  const isReducedMotion = usePrefersReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (isReducedMotion) return
    let frame = 0
    const startedAt = performance.now()
    const step = (now: number) => {
      const next = calculateCountUpValue({ durationMs: COUNT_UP_DURATION_MS, elapsedMs: now - startedAt, target })
      setValue(next)
      if (next < target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [isReducedMotion, target])

  return isReducedMotion ? target : value
}
```

### `apps/web/src/components/features/learning-reward/CompletionStats.tsx`（新規）

札の並び（`<dl>`）と 1 枚の札。札の中身（名前・数・補足）は画面ごとに違うので、呼ぶ側が札を並べる。読み上げは「正解 3 / 4」のように名前と最後の値を読む（数える途中の値は `aria-hidden`）。

```tsx
"use client"

import type { ReactNode } from "react"

import { type CompletionStatFormat, formatCompletionStatValue } from "@/features/learning-reward/completion-stats"
import { defineClassNames } from "@/libs/class-names"

import { useCountUp } from "./use-count-up"

export type CompletionStatTone = "correct" | "muted" | "primary" | "xp"

const LABEL_TONE_CLASS: Record<CompletionStatTone, string> = defineClassNames({
  correct: "text-correct",
  muted: "text-fg-muted",
  primary: "text-primary",
  xp: "text-select",
})

/**
 * 札の補足と札の下の 1 行は、中身が無いときも 1 行の高さを取る。中身が後から来ても（ふりかえりの保存の後など）、札と下の物を動かさないため
 */
const RESERVED_LINE_CLASS = defineClassNames("min-h-[1lh]")

/**
 * 札の数（文法の節をもう一度完了したときは 2 つ）にかかわらず、等しい幅で 1 行に並べる
 */
export function CompletionStats({ children, footnote }: { children: ReactNode, footnote: string | null }) {
  return (
    <div>
      <dl className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">{children}</dl>
      <p className={`mt-3 text-center text-xs text-fg-muted ${RESERVED_LINE_CLASS}`}>{footnote}</p>
    </div>
  )
}

/**
 * 数は 0 から増えるが、読み上げには数える途中の値を渡さず、最後の値だけを読ませる
 */
export function CompletionStatCard({
  format,
  isPending = false,
  label,
  note,
  suffix = "",
  tone,
  value,
}: {
  format: CompletionStatFormat
  isPending?: boolean
  label: string
  note?: ReactNode
  suffix?: string
  tone: CompletionStatTone
  value: number
}) {
  const shownValue = useCountUp(isPending ? 0 : value)

  return (
    <div className="flex min-w-0 flex-col items-center rounded-card border border-line bg-raised/60 px-2 pt-2.5 pb-3 text-center">
      <dt className={`text-[11px] font-bold ${LABEL_TONE_CLASS[tone]}`}>{label}</dt>
      <dd className={`mt-1 font-display text-[26px] leading-none font-extrabold whitespace-nowrap tabular-nums ${tone === "xp" ? "text-select" : "text-fg"}`}>
        {isPending ? "…" : (
          <>
            <span aria-hidden>{formatCompletionStatValue(format, shownValue)}{suffix}</span>
            <span className="sr-only">{formatCompletionStatValue(format, value)}{suffix}</span>
          </>
        )}
      </dd>
      <dd className={`mt-1.5 text-[11px] text-fg-faint ${RESERVED_LINE_CLASS}`}>{isPending ? "計算しています" : note}</dd>
    </div>
  )
}
```

375px では札 1 枚の幅が約 106px になる。数（「11:05」「+125」「10 / 10」）と補足（「1:05 超過」、正誤のマス 10 個）が札からはみ出さないことをスクリーンショットで確かめる。

### `apps/web/src/components/features/navigation/XpIndicator.tsx`（新規）

```tsx
import { formatXpAmount } from "@/features/xp/xp-labels"

/**
 * isUnitBelow は単位を数字の下に置く。幅 72px のアイコンだけのサイドバーで、5 桁（「10,808 XP」）を横に並べるとはみ出すため
 */
export function XpIndicator({ isUnitBelow = false, total }: { isUnitBelow?: boolean, total: number }) {
  return (
    <span className={isUnitBelow ? "inline-flex flex-col items-center" : "inline-flex items-baseline gap-1"}>
      <span aria-hidden className="text-base font-bold text-select tabular-nums">{formatXpAmount(total)}</span>
      <span aria-hidden className="text-xs text-fg-muted">XP</span>
      <span className="sr-only">累計 {total} XP</span>
    </span>
  )
}
```

### `apps/web/src/components/features/navigation/NavStatus.tsx`

連続学習日数の右に足す（M1-5 の [step5 の「XP の場所」](../../design-foundation/tasks/step5-web-global-nav.md)）。1024px 以上でロゴの下に出す分は、`NavStatus` に置き方 `side-header` を足して描く（連続学習日数と XP だけ。アバターは描かない）。`side`（サイドバーの下）は、1024px 未満は連続学習日数・XP・アバターを縦に、1024px 以上はアバターだけ（`lg:hidden`）にする。アバターは M1-5 と同じく下の行の右端（`lg:items-end`）に残し、上に開くメニューの右端そろえ（`AvatarMenu` の `top`）も変えない。

```tsx
type NavStatusLayout = "side" | "side-header" | "top"

const PLACEHOLDER_SIZE_CLASS: Record<NavStatusLayout, string> = defineClassNames({
  "side": "h-33 lg:h-11",
  "side-header": "h-6",
  "top": "h-11 w-44",
})
```

```tsx
export async function NavStatus({ layout }: { layout: NavStatusLayout }) {
  const [user, stats] = await Promise.all([getUser().catch(ignoreUnlessNavigation), getUserStats().catch(ignoreUnlessNavigation)])
  const streak = stats && <StreakIndicator current={stats.streak.current} hasStudiedToday={hasStudiedToday(stats.streak)} />

  switch (layout) {
  case "side":
    return (
      <div className="flex flex-col items-center gap-3 lg:items-end lg:px-2">
        {stats && (
          <div className="flex flex-col items-center gap-3 lg:hidden">
            {streak}
            <XpIndicator isUnitBelow total={stats.xp.total} />
          </div>
        )}
        <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement="top" />
      </div>
    )
  case "side-header":
    return (
      <div className="flex h-6 items-center gap-4">
        {streak}
        {stats && <XpIndicator total={stats.xp.total} />}
      </div>
    )
  case "top":
    return (
      <div className="flex items-center gap-3">
        {streak}
        {stats && <XpIndicator total={stats.xp.total} />}
        <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement="bottom" />
      </div>
    )
  }
}
```

640〜1023px のアイコンだけのサイドバー（幅 72px、中身の幅 48px）では縦に並ぶ。5 桁の累計を「10,808 XP」と横に並べると、768px で左右に 1px ずつサイドバーからはみ出したので（実装で測った）、この幅だけ単位を数字の下に置く（`isUnitBelow`）。

`PLACEHOLDER_SIZE_CLASS`（取得中の空の場所）は、XP を足した後の大きさに合わせる。`side` は 640〜1023px で連続学習日数（24px）・XP（数字 24px と単位 16px）・アバター（44px）を間 12px で並べた 132px（`h-33`）、1024px 以上はアバターの 44px。`side-header` は 24px。`top`（640px 未満の上のバー）は 3 桁の XP のときの幅（`w-44`。右寄せなので、幅が違ってもアバターと連続学習日数の位置は動かない）。取得の前後で連続学習日数とアバターの位置が動かないことを、375px・768px・1280px で DOM の位置を比べて確かめる。

`AppShell` は、ロゴの下に `NavStatus layout="side-header"` を `hidden lg:block` の箱（`mt-4 shrink-0 px-3`）で包んで置く（D37 (1)。設計方針）。1024px 未満は `display: none` で、読み上げで 2 回読ませない。

### `apps/web/src/app/attempts/[id]/result/page.tsx`

```tsx
import { getUserStats } from "@/features/learning-record/get-user-stats"
```

```tsx
export default async function AttemptResultPage({ params }: Props) {
  const { id } = await params
  const [attempt, stats] = await Promise.all([
    loadAttempt(id),
    getUserStats().catch(() => null),
  ]).catch(redirectIfSessionRejected)
  if (attempt === null) notFound()

  switch (attempt.status) {
  case "submitted":
    return (
      <>
        <ResultScreen result={attempt} xpTotal={stats?.xp.total ?? null} />
        <ClearAttemptProgress attemptId={attempt.id} />
      </>
    )
  case "in_progress":
    redirect(`/attempts/${attempt.id}`)
  case "expired":
    redirect(`/passages/${attempt.passage.id}`)
  }
}
```

### `apps/web/src/components/features/attempt/ResultScreen.tsx`

```tsx
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { describeTimeLimitNote } from "@/features/learning-reward/completion-stats"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"
```

```tsx
export function ResultScreen({ result, xpTotal }: { result: SubmittedAttempt, xpTotal: number | null }) {
```

結果の列の一番上の点数の区画（`ScoreSquares` の `lg`・「問正解」・かかった時間と時間の棒・読む速さ・アシストの使用の `<section>`）を、次に置き換える。時間の棒が無くなるので、`TIME_BAR_MAX_RATIO` と `timeRatio` と、使わなくなった `formatSeconds` の import を消す。

```tsx
          <section aria-label="結果" className="border-b border-line px-5 pt-6 pb-6 sm:px-6">
            <CompletionStats footnote={describeXpBreakdownSummary({ breakdown: result.rewards.xp.breakdown, total: xpTotal })}>
              <CompletionStatCard
                format="count"
                label="正解"
                note={<ScoreSquares animate results={results} size="sm" />}
                suffix={` / ${result.question_count}`}
                tone="correct"
                value={result.correct_count}
              />
              <CompletionStatCard format="xp" label="得た XP" tone="xp" value={result.rewards.xp.earned} />
              <CompletionStatCard
                format="duration"
                label="時間"
                note={(
                  <span className={result.is_overtime ? "text-wrong" : undefined}>
                    {describeTimeLimitNote({ elapsedSeconds, isOvertime: result.is_overtime, timeLimitSeconds })}
                  </span>
                )}
                tone="muted"
                value={elapsedSeconds}
              />
            </CompletionStats>

            <dl className="mt-5 grid grid-cols-2 gap-x-6 border-t border-line pt-4 text-xs">
              <div>
                <dt className="text-fg-muted">読む速さ</dt>
                <dd className="mt-1 text-fg tabular-nums">
                  <span className="text-sm font-semibold">{result.words_per_minute ?? "―"}</span> WPM
                  <p className="text-fg-faint">設問を解く時間を含む</p>
                </dd>
              </div>
              <div>
                <dt className="text-fg-muted">アシストの使用</dt>
                <dd className="mt-1 leading-relaxed text-fg tabular-nums">
                  {[
                    `和訳 ${result.translated_block_count} 段落`,
                    `設問の和訳 ${result.translated_question_count} 問`,
                    `単語 ${result.word_lookup_count} 回`,
                    `読み上げ ${result.listened_block_count} 段落`,
                  ].map(item => item.replaceAll(" ", "\u00a0")).join("、")}
                </dd>
              </div>
            </dl>
          </section>
```

上部バー（1024px 以上）と下に張り付くボタンの区画（640px 未満）は変えない。区画の中にボタンを置かない（主要ボタンが 2 つに見えるため。completion-screen.md）。

### `apps/web/src/app/attempts/[id]/result/loading.tsx`

M1-9 の骨組みの、結果の列の一番上の箱（スコアの四角・「問正解」・時間・読む速さ・アシストの使用）を、札 3 つ・内訳 1 行・2 列の形に置き換える。札の高さは読み込み後の札を DOM で測って 93px にした。2 列は読み込み後の行の高さに合わせる（名前は `text-xs` の 1 行、読む速さは `text-sm` の数の 20px と補足の 1 行、アシストの使用は `leading-relaxed` の 1 つの文で 375px は 3 行・1024px 以上の右の列は 2 行）。ルミの丸と見出しの箱は置かない（step7 が足す）。

骨組みは 768×1024 のように縦に長い画面では画面より低く、`flex-col-reverse` は余った高さを上に回すので、結果の列が上のバーから 76px 下がった。骨組みの外側の箱に `justify-end` を足して余りを下に回す（読み込み後は画面より高いので起きない）。

```tsx
      <div className="flex flex-1 flex-col-reverse justify-end lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_480px]">
```

```tsx
          <div className="border-b border-line px-5 pt-6 pb-6 sm:px-6">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {[0, 1, 2].map(card => <Skeleton key={card} className="h-[93px]" radius="card" />)}
            </div>
            <div className="mt-3 flex h-[1lh] items-center justify-center text-xs">
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-x-6 border-t border-line pt-4 text-xs">
              <div>
                <div className="flex h-[1lh] items-center">
                  <Skeleton className="h-3 w-12" />
                </div>
                <div className="mt-1">
                  <div className="flex h-5 items-center">
                    <Skeleton className="h-3.5 w-20" />
                  </div>
                  <div className="flex h-[1lh] items-center">
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              </div>
              <div>
                <div className="flex h-[1lh] items-center">
                  <Skeleton className="h-3 w-20" />
                </div>
                <div className="mt-1 leading-relaxed">
                  {[0, 1, 2].map(line => (
                    <div key={line} className={`flex h-[1lh] items-center ${line === 2 ? "sm:hidden" : ""}`}>
                      <Skeleton className="h-3 w-full max-w-40" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
```

取得の前後で、札の上端と設問ごとの結果の 1 行目の上端の差が 8px 以内であることを 375px・768px・1280px で測る（M1-9 の測り方。実装では 375px と 1280px が 0px、768px は 3px）。

### `apps/web/src/app/vocabulary/session/actions.ts`

保存できたときに、この答えの報酬も返す（型の上のコメントの「答えた後の段階と次に出す日」に「この答えの報酬」を足す）。

```ts
import { type LearningActivityRewards, type ReviewVocabularyCardRequest, reviewVocabularyCardRequestSchema } from "@repo/api-schema"
```

```ts
export type ReviewVocabularyCardActionResult =
  | { dueDate: string | null, rewards: LearningActivityRewards, stage: number, status: "saved" }
  | { status: "failed" }
```

```ts
    const card = await vocabularyApi.review(parsed.data)
    return { dueDate: card.due_date, rewards: card.rewards, stage: card.stage, status: "saved" }
```

### `apps/web/src/app/vocabulary/session/page.tsx`

```tsx
import { getUserStats } from "@/features/learning-record/get-user-stats"
```

```tsx
export default async function VocabularySessionPage() {
  const [session, stats] = await Promise.all([
    vocabularyApi.getSession(),
    getUserStats().catch(() => null),
  ]).catch(redirectIfSessionRejected)
  const summary = session.cards.length === 0 ? await vocabularyApi.getSummary().catch(redirectIfSessionRejected) : null

  return (
    <VocabularySession
      key={crypto.randomUUID()}
      cards={session.cards}
      initialXpTotal={stats?.xp.total ?? null}
      nextDueDate={summary?.next_due_date ?? null}
      reviewAction={reviewVocabularyCardAction}
    />
  )
}
```

（`key` の上の今のコメントは残す）

### `apps/web/src/components/features/vocabulary/VocabularySession.tsx`

```tsx
export function VocabularySession({
  cards,
  initialXpTotal,
  nextDueDate,
  reviewAction,
}: {
  cards: VocabularyCard[]
  initialXpTotal: number | null
  nextDueDate: string | null
  reviewAction: ReviewAction
}) {
```

```tsx
      startSaving(() => {
        setAnswers(previous => previous.map(item => (item.clientReviewId === target.clientReviewId
          ? { ...item, rewards: result.status === "saved" ? result.rewards : item.rewards, saveStatus: result.status }
          : item)))
      })
```

```tsx
    const next: CardAnswer = { activeSeconds, clientReviewId: crypto.randomUUID(), grade, lemma: current.lemma, rewards: null, saveStatus: "saving" }
```

```tsx
          <SessionReview answers={answers} cards={cards} initialXpTotal={initialXpTotal} onRetrySave={retryFailed} />
```

### `apps/web/src/components/features/vocabulary/SessionReview.tsx`

`CardAnswer` に `rewards` を足す（型の上のコメントはそのまま）。

```tsx
import type { LearningActivityRewards, ReviewVocabularyCardRequest } from "@repo/api-schema"

import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { summarizeSessionXp } from "@/features/vocabulary/session-rewards"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"
```

```tsx
export type CardAnswer = {
  activeSeconds: number
  clientReviewId: string
  grade: ReviewVocabularyCardRequest["grade"]
  lemma: string
  rewards: LearningActivityRewards | null
  saveStatus: "failed" | "saved" | "saving"
}
```

```tsx
export function SessionReview({
  answers,
  cards,
  initialXpTotal,
  onRetrySave,
}: {
  answers: CardAnswer[]
  cards: VocabularyCard[]
  initialXpTotal: number | null
  onRetrySave: () => void
}) {
```

```tsx
  const xp = summarizeSessionXp(answers)
```

「覚えた / まだ」の数の `<p>` を札にし、今の進み具合のマスをその下に残す（D62 (6)。今は「覚えた 6 / 4 まだ」が分数に読める）。

```tsx
      <div className="mt-4">
        <CompletionStats
          footnote={isSaving ? null : describeXpBreakdownSummary({
            breakdown: xp.breakdown,
            total: initialXpTotal === null ? null : initialXpTotal + xp.earned,
          })}
        >
          <CompletionStatCard format="count" label="覚えた" tone="primary" value={rememberedCount} />
          <CompletionStatCard format="count" label="まだ" tone="muted" value={answers.length - rememberedCount} />
          <CompletionStatCard format="xp" isPending={isSaving} label="得た XP" tone="xp" value={xp.earned} />
        </CompletionStats>
      </div>
      <div className="mt-3 flex justify-center"><ProgressSquares answers={answers} total={answers.length} /></div>
```

ボタン（「もう 1 回」「単語帳のトップへ」）は、M1-12b（#192）の張り付く形のまま変えない。

## 動作確認

### テスト

#### `apps/web/test/features/xp/xp-labels.test.ts`（新規）

```ts
import { describeXpBreakdownSummary, formatXpAmount, forTesting } from "@/features/xp/xp-labels"

const { buildXpBreakdownLines } = forTesting

describe("formatXpAmount", () => {
  describe("正常系", () => {
    it("3 桁ごとにカンマを入れる", () => {
      expect(formatXpAmount(0)).toBe("0")
      expect(formatXpAmount(1240)).toBe("1,240")
      expect(formatXpAmount(12340)).toBe("12,340")
    })
  })
})

describe("buildXpBreakdownLines", () => {
  describe("正常系", () => {
    it("読解の内訳に名前を付け、api の順に並べる", () => {
      expect(buildXpBreakdownLines([
        { amount: 10, count: 1, kind: "reading_first_submission" },
        { amount: 15, count: 3, kind: "reading_correct_answers" },
        { amount: 20, count: 1, kind: "unit_completed" },
      ])).toEqual([
        { amount: 10, kind: "reading_first_submission", label: "初めての問題" },
        { amount: 15, kind: "reading_correct_answers", label: "正解 3 問" },
        { amount: 20, kind: "unit_completed", label: "ユニットを完了" },
      ])
    })

    it("解き直しと単語の名前", () => {
      expect(buildXpBreakdownLines([
        { amount: 5, count: 1, kind: "reading_repeat_submission" },
        { amount: 10, count: 10, kind: "vocabulary_review" },
      ]).map(line => line.label)).toEqual(["解いたことのある問題", "単語 10 枚"])
    })
  })

  describe("異常系", () => {
    it("0 XP の行（正解 0 問）は出さない", () => {
      expect(buildXpBreakdownLines([
        { amount: 10, count: 1, kind: "reading_first_submission" },
        { amount: 0, count: 0, kind: "reading_correct_answers" },
      ]).map(line => line.kind)).toEqual(["reading_first_submission"])
    })

    it("内訳が空なら行も空", () => {
      expect(buildXpBreakdownLines([])).toEqual([])
    })
  })
})

describe("describeXpBreakdownSummary", () => {
  const breakdown = [
    { amount: 10, count: 1, kind: "reading_first_submission" as const },
    { amount: 15, count: 3, kind: "reading_correct_answers" as const },
  ]

  describe("正常系", () => {
    it("内訳を読点でつなぎ、累計を括弧で足す", () => {
      expect(describeXpBreakdownSummary({ breakdown, total: 1240 })).toBe("初めての問題 +10、正解 3 問 +15（累計 1,240 XP）")
    })
  })

  describe("異常系", () => {
    it("統計を取れないときは累計を足さない", () => {
      expect(describeXpBreakdownSummary({ breakdown, total: null })).toBe("初めての問題 +10、正解 3 問 +15")
    })

    it("得た XP が無いときはそう書き、累計は足す", () => {
      expect(describeXpBreakdownSummary({ breakdown: [], total: 1240 })).toBe("この回で得た XP はありません（累計 1,240 XP）")
    })

    it("0 XP の項目（正解 0 問）はつながない", () => {
      expect(describeXpBreakdownSummary({
        breakdown: [{ amount: 10, count: 1, kind: "reading_first_submission" }, { amount: 0, count: 0, kind: "reading_correct_answers" }],
        total: null,
      })).toBe("初めての問題 +10")
    })
  })
})
```

#### `apps/web/test/features/learning-reward/completion-stats.test.ts`（新規）

```ts
import { describeTimeLimitNote, formatCompletionStatValue } from "@/features/learning-reward/completion-stats"

describe("formatCompletionStatValue", () => {
  describe("正常系", () => {
    it("数はそのまま、時間は m:ss、XP は + と 3 桁ごとのカンマ", () => {
      expect(formatCompletionStatValue("count", 8)).toBe("8")
      expect(formatCompletionStatValue("duration", 372)).toBe("6:12")
      expect(formatCompletionStatValue("xp", 1240)).toBe("+1,240")
    })
  })

  describe("異常系", () => {
    it("得た XP が 0 なら + を付けない", () => {
      expect(formatCompletionStatValue("xp", 0)).toBe("0")
    })
  })
})

describe("describeTimeLimitNote", () => {
  describe("正常系", () => {
    it("制限の中なら制限の時間", () => {
      expect(describeTimeLimitNote({ elapsedSeconds: 372, isOvertime: false, timeLimitSeconds: 600 })).toBe("制限 10:00")
    })

    it("超えたら超えた長さ", () => {
      expect(describeTimeLimitNote({ elapsedSeconds: 665, isOvertime: true, timeLimitSeconds: 600 })).toBe("1:05 超過")
    })
  })

  describe("異常系", () => {
    it("超えたかは api の値で決める（ちょうど制限の時間で超過でないとき）", () => {
      expect(describeTimeLimitNote({ elapsedSeconds: 600, isOvertime: false, timeLimitSeconds: 600 })).toBe("制限 10:00")
    })
  })
})
```

#### `apps/web/test/features/xp/count-up.test.ts`（新規）

```ts
import { calculateCountUpValue } from "@/features/xp/count-up"

describe("calculateCountUpValue", () => {
  describe("正常系", () => {
    it("始まりは 0、終わりは目標の値", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 0, target: 25 })).toBe(0)
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 600, target: 25 })).toBe(25)
    })

    it("途中は減速しながら増える（半分の時間で 7/8）", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 300, target: 80 })).toBe(70)
    })
  })

  describe("異常系", () => {
    it("時間を過ぎても目標の値を超えない", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 5000, target: 25 })).toBe(25)
    })

    it("長さが 0 なら最初から目標の値", () => {
      expect(calculateCountUpValue({ durationMs: 0, elapsedMs: 0, target: 25 })).toBe(25)
    })

    it("目標が 0 ならずっと 0", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 300, target: 0 })).toBe(0)
    })
  })
})
```

#### `apps/web/test/features/vocabulary/session-rewards.test.ts`（新規）

```ts
import type { LearningActivityRewards } from "@repo/api-schema"

import { summarizeSessionXp } from "@/features/vocabulary/session-rewards"

const buildRewards = (xp: LearningActivityRewards["xp"]): LearningActivityRewards => ({
  path: { completed_tiles: [] },
  streak: { current: 3, is_first_of_day: false },
  xp,
})

const ONE_CARD = buildRewards({ breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }], earned: 1 })

describe("summarizeSessionXp", () => {
  describe("正常系", () => {
    it("保存できた答えの XP と内訳を足す", () => {
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: ONE_CARD }, { rewards: ONE_CARD }])).toEqual({
        breakdown: [{ amount: 3, count: 3, kind: "vocabulary_review" }],
        earned: 3,
      })
    })

    it("ユニットの完了の XP も内訳に入る", () => {
      const lastCard = buildRewards({
        breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }, { amount: 20, count: 1, kind: "unit_completed" }],
        earned: 21,
      })
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: lastCard }])).toEqual({
        breakdown: [{ amount: 2, count: 2, kind: "vocabulary_review" }, { amount: 20, count: 1, kind: "unit_completed" }],
        earned: 22,
      })
    })
  })

  describe("異常系", () => {
    it("保存できていない答え（rewards が null）は数えない", () => {
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: null }])).toEqual({
        breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }],
        earned: 1,
      })
    })

    it("今日の分でないカードの答え（XP 0）は 0 のまま", () => {
      const notToday = buildRewards({ breakdown: [], earned: 0 })
      expect(summarizeSessionXp([{ rewards: notToday }])).toEqual({ breakdown: [], earned: 0 })
    })

    it("答えが無ければ 0", () => {
      expect(summarizeSessionXp([])).toEqual({ breakdown: [], earned: 0 })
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
pnpm typecheck
```

- `pnpm typecheck` で mobile も通ること（api は項目を足すだけ。E1・B7）
- Lighthouse（モバイル、本番ビルド）で `/` の Performance と Accessibility が main より下がっていない（C11。ナビはホームにも出るため）
- `verify-web-page` skill で `/`・`/attempts/{id}/result`・`/vocabulary/session` を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・XP が出ていること（D1）

before / after を `docs/screenshots/web-xp-display/{before,after}-{番号}-{場所}-{1280,375}.png` に撮る（ナビは 768px も撮る）。

| 番号 | 場所 | 作り方 |
| --- | --- | --- |
| 01 | ナビ（ホーム） | alice のまま |
| 02 | 結果画面（初めての問題） | alice が新しい問題を解いて提出 |
| 03 | 結果画面（解き直し） | alice が 02 と同じ問題をもう一度 |
| 04 | ふりかえり | alice が単語帳の 1 回分を終える |
| 05 | ふりかえり（保存中） | 開発ツールの通信を「Slow 3G」にして最後のカードに答えた直後。保存の前後で札と下の物の位置が変わらない |
| 08 | 結果画面（札の幅の限界） | 制限を超えて提出（補足「1:05 超過」）。375px で札の数と補足がはみ出さない |
| 09 | ふりかえり（全部まだ） | 全部「まだ」で答える。375×667 で主要ボタンがファーストビューに入る |
| 06 | ナビ（375px・768px・1280px、5 桁） | `GET /api/user/stats` の XP が 10,000 を超える alice（下の SQL で挑戦を足す）。375px は上のバー（ロゴ・連続学習日数・XP・アバター）が 1 行に収まるか、1280px はロゴの下の塊 |
| 07 | サイドバー（1280×600） | 高さの低い画面で、項目の場所だけがスクロールし、アバターが画面に残る（C13） |

動きの動画（D4・D44）：dev サーバか本番ビルドでアプリを起動し、実際に問題を解いて提出した結果画面で 3 つの札の数が増える様子を、通常と reduced motion（OS の「視差効果を減らす」）、375px と 1280px の 4 本（Playwright の `recordVideo` でよい）。ふりかえりも 1280px の通常で 1 本。相互レビューのエンジニアとディレクタも自分の環境で起動して録画する（作者の録画を見るだけでは不可）。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（初めての問題） | alice。まだ解いていない公開中の問題 | 解いて 4 問中 3 問正解で提出 | 結果画面の札に「正解 3 / 4」「得た XP +25」「時間」、内訳の行「初めての問題 +10、正解 3 問 +15（累計 N XP）」。累計が `GET /api/user/stats` の `xp.total` と一致。ナビの累計も同じ値 |
| 正常（解き直し） | alice。上と同じ問題 | もう一度解いて 2 問正解で提出 | 札「得た XP +9」、内訳の行「解いたことのある問題 +5、正解 2 問 +4」 |
| 正常（単語帳） | alice。今日の分が 10 枚以上 | 1 回分（10 枚）を答える | ふりかえりの札に「覚えた」「まだ」「得た XP +10」が別々に出て、分数に読めない。内訳の行「単語 10 枚 +10（累計 N XP）」、累計 = 1 回分の前の累計 + 10 = stats の値 |
| 空（正解 0） | alice | 新しい問題を 0 問正解で提出 | 札「正解 0 / 4」「得た XP +10」、内訳の行に正解の項目が出ない |
| 空（XP なし） | alice。2 つのタブで同じ 1 回分を開き、片方で全部答えた後にもう片方で答える | 2 つめのタブのふりかえり | 札「得た XP 0」、内訳の行「この回で得た XP はありません（累計 N XP）」 |
| エラー（統計） | alice。`apps/web` の dev で `getUserStats` を一時的に throw させて確かめ、確かめたら戻す | 結果画面を開く | 内訳の行の括弧（累計）だけ出ず、札と内訳は出る。ナビ（ホーム）は XP と連続学習日数が出ない |
| エラー（保存の失敗） | alice。開発ツールで Server Action の通信を止めて 2 枚答え、戻して「もう一度送る」 | ふりかえり | 送り直す前は保存できた枚数分の XP、送り直した後は全部の XP |
| 境界（reduced motion） | alice | OS の「視差効果を減らす」をオンにして結果画面を開く | 3 つの札の数が動かず、最初から「3 / 4」「+25」「6:12」 |
| 境界（桁） | alice。下の SQL で提出済みの挑戦を足し、累計を 10,000 以上にする | 768px でホーム | ナビの「10,xxx XP」が 72px の列に収まり、はみ出さない |

累計を 10,000 以上にする SQL（足した行の `id` を控え、戻すときに消す。`updated_at` カラムには既定値が無いので `now()` を入れる）：

```sql
INSERT INTO reading_attempts (user_id, passage_id, status, started_at, submitted_at, study_date, elapsed_seconds, is_overtime, question_count, correct_count, time_limit_seconds, created_at, updated_at)
SELECT user_id, passage_id, 'submitted', submitted_at - (n || ' minutes')::interval, submitted_at - (n || ' minutes')::interval, study_date, elapsed_seconds, false, question_count, question_count, time_limit_seconds, now(), now()
FROM reading_attempts, generate_series(1, 700) AS n
WHERE id = (SELECT max(id) FROM reading_attempts WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND status = 'submitted')
RETURNING id;
```

データの戻し方：足した `reading_attempts` テーブルの行は控えた `id` で `DELETE`。解いた問題・単語帳の答えはそのまま残してよい（seed のやり直しで戻る）。読解と単語帳はボードのマスを埋めないので（O16・D69 (6)）、内訳に「ユニットを完了」は出ない。その表示は文法の章末テスト（M3-6）で確かめる。

参考のサービスとの比較（C-2 の「結果・完了」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo のレッスンの完了（XP・時間・正答率の 3 枚のカード）、TryHackMe のルームの完了 | 結果の列の一番上に正解・得た XP・時間の 3 つの札が並び、内訳の行で何に付いたか分かる。375px と 1280px のファーストビューに入る |
| ★ 次の行動が 1 つ（主要ボタン）に決まっている | 同上 | この step では変えない（区画の中にボタンを置かない） |
| 連続日数と XP が常に見える（「進み」の観点） | Duolingo の上部のバー | ナビに連続学習日数と XP の累計 |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 提出・ふりかえりの後に、得た XP と累計が api の値と一致して出る | D3 の「正常」3 つ。`GET /api/attempt/:id` の `rewards.xp` と `GET /api/user/stats` の `xp.total` を本文に並べる |
| ★ 結果とふりかえりの一番上に 3 つの札が等しい幅で並び、375px で札の数と補足がはみ出さない（D80 (4)） | スクリーンショット 02〜05・08 |
| ふりかえりの「覚えた」と「まだ」が別の札で、分数（「6 / 4」）に読めない。中黒で並べない（B5。D62 (6)） | スクリーンショット 04・09 と読み上げの文 |
| 読み込みの前後と、ふりかえりの保存の前後で、札と下の物の位置が動かない（C10） | 結果の骨組みと読み込み後の札の上端・設問の 1 行目の上端の差（8px 以内）、スクリーンショット 05 |
| 数が増える動きは reduced motion で止まる | D3 の「境界（reduced motion）」と動画（D4。通常と reduced motion、375px と 1280px） |
| ★ ナビに XP の累計が出て、375px・768px・1280px ではみ出さない（C5） | スクリーンショット 01・06 |
| 1024px 以上で、連続学習日数と XP がサイドバーの上（ロゴの下）に出て、アバターは左下に残る（D37 (1)・D59） | スクリーンショット 01（1280px） |
| サイドバーの高さが低い画面でも項目とアバターが隠れない（C13） | スクリーンショット 07（1280×600） |
| ナビの XP の数字が Rubik でない（D33 (1)） | 差分（`XpIndicator` に `font-display` が無い）と、`/` を開いたときに Rubik の字形を読んでいない通信の記録 |
| 取得中の空の場所と取得後の大きさが同じで、読み込み後にナビの中の物が動かない（C10） | 375px・768px で、取得の前後の連続学習日数とアバターの位置を DOM で比べる |
| ★ 解答中・カードをめくっている間に「+XP」を出していない（B8） | 解答画面と 1 回分の途中のスクリーンショット |
| ★ ふりかえりに札を足しても、主要ボタン（「もう 1 回」）が 375×667 のファーストビューに入る（C1。今は「まだの単語」が多いとボタンが押し出される。M1-12b が先に入っていればその張り付く形を保ち、入っていなければこの step で同じ直しをする。D62） | 「まだ」が 1 枚と 10 枚の 375×667 のスクリーンショット（09） |
| ★ XP の重みを web に書いていない（R5・F6） | 差分に 10・5・2 などの XP の値が無い |
| ★ 表示の計算の純関数の全部の分岐にテストがある（E6） | `xp-labels.test.ts`・`count-up.test.ts`・`completion-stats.test.ts`・`session-rewards.test.ts` |
| ★ Lighthouse（モバイル）で `/` が main より下がっていない（C11） | main と PR の 3 回の中央値を本文に |

## 次の step での利用

- **step7（M2-7 結果・ふりかえり）**: `CompletionStats` の上にルミ・見出し・一言、下に連続日数を足して `CompletionHero` にまとめ、出る順の動き（札ごとにずらして数える・押せば飛ぶ）と、低い点のときの「間違えた N 問の解説を見る」を足す。結果の骨組みにルミの丸と見出しの箱を足す。`session-rewards.ts` に連続日数をまとめる関数を足す。`CardAnswer` の `rewards` をそのまま使う
- **step10（M2-10 救済と節目）**: `NavStatus` の `StreakIndicator` に救済の数を足す（`XpIndicator` は変えない）
- **開始確認には得られる XP の目安を出さない**（B8。開始確認は XP を出さない画面。M1 の時点の監査の M2-4 の任意の案は採らない。D62）
- **M3-5（文法の確認問題）・M3-6（章末テスト）**: 節の完了の区画と章末テストの結果で、M2-7 の `CompletionHero` の中の `CompletionStats` を使う（札は「1 回目の正解」「得た XP」「時間」、章末テストは「正解」「得た XP」「時間」）。内訳の `kind` が増えたら `xp-labels.ts` の `describeXpBreakdownItem` に足す（`switch` が網羅されていないと型チェックで落ちる）
- **M6-4（XP の推移）**: 今週の XP（`stats.xp.this_week`）と推移を進捗に出す。数の書き方は `formatXpAmount`
