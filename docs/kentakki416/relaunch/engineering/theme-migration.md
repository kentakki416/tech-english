# テーマカラーの置き換え（琥珀 → 黄緑）

> **注**: トークンの名前は `decisions.md` の D1（デザイナの対応表）で決まった。この文書の `primary-ink` は `on-primary` に、`ring-amber` は `ring-focus` になった。置換も「`-` の直後の `amber` を `primary` にする」1 つではなく、長い名前から順の 7 段で行った（PR #161）。

テーマの差し色を琥珀（amber）から黄緑にするための、今のコードの使われ方の棚卸しと、1 PR で安全に置き換える手順。

調査日は 2026-12-03、対象は main（`3e6e001`）。「確かめたこと」はコードを読んで数えたもの、「推測」は筆者の見立て。色の値そのものはデザイナが決める（ここに書く値は仮）。

## 目次

- [結論](#結論)
- [今の使われ方（確かめたこと）](#今の使われ方確かめたこと)
  - [web](#web)
  - [admin](#admin)
  - [mobile](#mobile)
- [改名するか、値だけ変えるか](#改名するか値だけ変えるか)
- [トークンの対応表](#トークンの対応表)
- [1 PR で置き換える手順](#1-pr-で置き換える手順)
- [置き換えの機械的な部分（コードモッド）](#置き換えの機械的な部分コードモッド)
- [スクリーンショットで確かめる画面](#スクリーンショットで確かめる画面)
- [web を先に変えて mobile を後にしたとき](#web-を先に変えて-mobile-を後にしたとき)
- [並行開発との順番](#並行開発との順番)
- [決めてほしいこと](#決めてほしいこと)

## 結論

| 項目 | 内容 |
| --- | --- |
| 規模 | web の本番の画面で **41 ファイル・クラス 200 個** + `globals.css`。`/mock` も入れると **64 ファイル（`globals.css` を含む）・クラス 388 個**。admin のプレビューの 4 ファイルも一緒に変える。ほかに Tailwind の任意値に直書きした琥珀の RGB が 8 か所（7 ファイル）、`heat-*` のクラスが 14 か所（琥珀の段階を使うのは学習カレンダーだけ） |
| 置き換え方 | **役割の名前（`primary`）に改名する**。値だけ変えると `bg-amber` が黄緑を指す嘘の名前が残り、デザイナの指示・設計書・コードの間で名前が食い違い続ける。改名すれば、次に色を変えるときは `globals.css` の値だけで済む |
| やり方 | 改名は機械的（`amber` の出現はすべてクラス名か CSS 変数で、識別子や文言には無い）なので、スクリプトで一括置換し、直書きの RGB 8 か所だけ手で直す |
| PR | web と admin のプレビュー（ユーザーの画面をまねている 2 ファイルと、そのモックの 2 ファイル）を **1 PR** にする。mobile は別 PR で後から |
| 順番 | **他の機能の PR より先にマージする**（web と admin の 68 ファイルを触り、後にすると全員と衝突する） |
| 安全網 | 置換後に `amber` の出現が 0 であることを grep で確かめる。Tailwind v4 は存在しない色のクラスを**エラーにせず黙って無視する**ため、目視だけでは取りこぼす |

## 今の使われ方（確かめたこと）

### web

トークンの定義は `apps/web/src/app/globals.css` の `@theme` にある（Tailwind v4。`tailwind.config` は無い）。

琥珀に関わるトークン：

| トークン | 値 | 用途（設計書の配色の表より） |
| --- | --- | --- |
| `--color-amber` | `#f3b24c` | 主要ボタン、選択中、回答済みの印、進捗、今日のマス |
| `--color-amber-bright` | `#ffca72` | 主要ボタンのホバー、残り 20% 未満のタイマー、単語のホバー |
| `--color-amber-ink` | `#2a1c05` | 琥珀の上の文字 |
| `--color-amber-wash` | `rgb(243 178 76 / 0.12)` | 選択中の選択肢・チップ・和訳ボタンの背景 |
| `--color-ink-amber` | `#94600f` | 単語帳の紙のカードの上の琥珀（明るい紙の上で読める濃さ） |
| `--color-heat-1`〜`4` | `#3b3122` → `#67502a` → `#a57a32` → `#f3b24c` | 学習カレンダーの段階（`heat-0` は灰色） |

`globals.css` の中では、ほかに次の 3 か所が琥珀を直接使う。

- `highlight-glow` / `highlight-glow-inset` の keyframes（単語帳の 1 文の強調が光る）に `rgb(243 178 76 / …)` が 4 つ
- ページの背景 `.app-backdrop::before` の「読書灯」の光が `var(--color-amber)` を `color-mix` で使う
- 冒頭のコメント「差し色は琥珀（amber）1 色に絞り」

クラスの使われ方（`/mock` を除く本番の画面。変種の接頭辞 `hover:` などを外して数えた）：

| クラス | 数 | クラス | 数 |
| --- | ---: | --- | ---: |
| `ring-amber/60` | 50 | `border-amber/40`〜`/70` | 15 |
| `bg-amber` | 34 | `bg-amber/15`〜`/80` | 9 |
| `text-amber-ink` | 21 | `ring-amber/30`・`/50`・`/70` | 6 |
| `bg-amber-bright` | 19 | `text-ink-amber` ・`border-ink-amber/*` | 5 |
| `text-amber` | 16 | `border-amber`・`decoration-amber` | 3 |
| `bg-amber-wash` | 11 | そのほか（`bg-amber-ink`・`border-amber-ink/30`） | 2 |
| `text-amber-bright` | 8 | **計** | **200** |

`ring-amber/60` が最多なのは、キーボードのフォーカスの輪（`focus-visible:ring-2 focus-visible:ring-amber/60`）の色だから。**フォーカスの見た目が全画面で変わる**ので、確かめる画面にキーボード操作の状態を入れる。

ファイルの多い順（`amber` の出現数）：

| ファイル | 数 |
| --- | ---: |
| `components/features/passage/PassageReader.tsx` | 20 |
| `components/features/attempt/ResultScreen.tsx` | 17 |
| `components/features/read-aloud/ReadAloudBar.tsx` | 12 |
| `components/features/attempt/SolvingScreen.tsx` | 11 |
| `components/features/attempt/QuestionPanel.tsx` / `components/features/vocabulary/VocabularySummaryPanel.tsx` | 各 9 |
| `PassageFilters.tsx` / `StudyCalendar.tsx` / `HistoryList.tsx` / `GoalForm.tsx` / `globals.css` | 各 7 |
| そのほか 31 ファイル | 1〜6 |

直書きの RGB（Tailwind の任意値。トークンを通らないので改名では直らない）：

| ファイル | 中身 |
| --- | --- |
| `components/ui/Wordmark.tsx` | ロゴの四角の光 `shadow-[0_0_12px_rgb(243_178_76/0.55)]` と hover（2 か所） |
| `components/features/learning-record/StudyCalendar.tsx` | 今日のマスの光 |
| `components/features/learning-record/StreakPanel.tsx` | 連続日数の最後のマスの光 |
| `components/features/vocabulary/SessionReview.tsx` | 覚えたマスの光 |
| `components/features/vocabulary/VocabularySummaryPanel.tsx` | 主要ボタンの光 |
| `components/features/vocabulary/SentenceText.tsx` | 1 文の単語の蛍光ペン（`linear-gradient` の中） |
| `components/features/vocabulary/PronunciationButtons.tsx` | 再生中の枠（`ink-amber` の RGB `148_96_15`） |

`heat-*` のクラスは 8 ファイルで 14 か所。琥珀に染まった段階（`heat-1`〜`heat-4`）を使うのは学習カレンダー（`StudyCalendar.tsx`）だけで、ほかの 7 ファイル（`GoalPanel.tsx`・`SessionReview.tsx`・`ScoreSquares.tsx`・`PassageFilters.tsx`・`ResultScreen.tsx`・`PauseOverlay.tsx`・`TypeAccuracy.tsx`）は灰色の `heat-0` を進捗のバーの下地などに使っているだけ。名前は既に役割名なので、値だけ変えればよい。

`/mock`（`apps/web/src/app/mock/**`。デザインのモック。production では proxy が開かない）は、別に 22 ファイル・クラス 188 個・直書きの RGB 8 か所。モックも同じトークンを使うので、改名すると**モックだけ色が消える**（クラスが無効になる）。一緒に置換する。

琥珀以外に、紙のカード（`--color-paper*`・`--color-ink*`）は生成りの暖色で、`PaperCard.tsx` には紙の影の茶色 `rgb(120_90_40/…)` がある。これは「紙」の色で差し色ではないので、置換の対象にしない（黄緑の中で暖色の紙を残すかはデザイナが決める）。

`global-error.tsx` は root layout の外で描くので、トークンを使わずに白地のインラインの style を持つ（琥珀は無い）。対象外。

### admin

admin は TailAdmin のテンプレートの青（`brand-*`）で、ユーザー向けの配色を使わない。琥珀が出るのは 2 種類だけ。

| 場所 | 中身 | 置き換えるか |
| --- | --- | --- |
| `components/features/passage/PassagePreview.tsx`（6）・`PassageReview.tsx`（3） | 問題の確認画面のプレビュー。**ユーザーの解答画面と同じ見た目にするため**、web のトークンの値を `#f3b24c` などで直書きしている | **web と同じ PR で置き換える**（ずれると「ユーザーにどう見えるか」を確かめる目的が崩れる）。`(dashboard)/mock/passages/[id]/` の同名の 2 ファイル（計 9 か所）も |
| `components/features/tag/TagChip.tsx` | タグの色の 1 つとしての `amber`（`TAG_COLORS` の 10 色の 1 つ） | **置き換えない**。テーマではなくタグの色。web / mobile はタグを色付きで出さない |

`TAG_COLORS`（`@repo/domain`）には `lime` もある。admin でしか色を出さないので、テーマが黄緑になっても困らない。

### mobile

トークンは `apps/mobile/src/const/design-theme.ts` の `THEME_COLORS`（web の `@theme` と同じ値を手で写している。コメントにも「web の globals.css の @theme と同じ値」とある）と、モック用の `src/const/mock-theme.ts` の `MOCK_COLORS`。

| 対象 | 数 |
| --- | --- |
| `THEME_COLORS.amber*` / `inkAmber` / `heat*` / `HEAT_COLORS` の参照（モックを除く） | 41 ファイル・111 か所 |
| `MOCK_COLORS` の同じ参照（モック） | 89 か所 |
| 直書きの `rgba(243, 178, 76, …)` | 本番の画面 2 か所（`(tabs)/index.tsx`・`(tabs)/vocabulary.tsx`）、モック 8 か所 |
| `app.json` | スプラッシュとアイコンの背景は琥珀ではない（`#E6F4FE` など）。アイコンの画像そのものは今回見ていない |

## 改名するか、値だけ変えるか

| 観点 | 値だけ変える（`--color-amber: <黄緑>`） | 役割名に改名する（`--color-primary`） |
| --- | --- | --- |
| 差分 | `globals.css` と直書きの RGB の 8 か所だけ | web と admin の 68 ファイル（ただし機械的な置換） |
| 名前の正しさ | `bg-amber` が黄緑を出す。新しく入った人が「琥珀はどれ？」と迷い、デザイナのトークン表とも食い違う | 名前と色が一致し、次に色を変えるときは `globals.css` だけで済む |
| 取りこぼしの検出 | 名前が残るので grep で検出できない（どれが置き換え済みか区別できない） | `amber` の出現が 0 になれば完了と言える |
| 並行開発 | 衝突しにくい | 68 ファイルを触るので、他の PR より先にマージする必要がある |
| mobile への波及 | なし | なし（mobile は別のファイルに値を写しているだけ） |

**推奨：改名する。** 置換は機械的にでき、grep で完了を確かめられる。値だけ変える案は今は楽だが、黄緑の上にキャラクターや学習パスの演出を重ねていくと、`amber` の名前が設計書・デザイナの指示・コードで食い違い続ける。

名前を `primary` にする理由：既存のトークンは役割名（`canvas` / `surface` / `fg` / `correct` / `wrong`）で、琥珀の役割は「1 画面に 1 つの主要ボタン・選択中・進捗」。`accent` は Tailwind v4 に `accent-*`（フォームの `accent-color`）のユーティリティがあり、`accent-accent` のような紛らわしいクラスが作れてしまうので避ける。デザイナのトークン表が別の名前を決めたら、それに合わせる（置換のスクリプトの対応表を変えるだけ）。

## トークンの対応表

値は**仮**（デザイナの試作のキャラクター `design/prototypes/character/lumi-idle.svg` の黄緑 `#c0e73f` / `#ddf87f` / `#7f9f16` に合わせた）。コントラストは `canvas`（`#12161f`）に対して筆者が計算したもので、デザイナの確定値で計算し直す。

| 今 | 改名後 | 仮の値 | メモ |
| --- | --- | --- | --- |
| `amber` | `primary` | `#c0e73f` | `canvas` との比 約 12.7 : 1 |
| `amber-bright` | `primary-bright` | `#ddf87f` | ホバー・警告前のタイマー |
| `amber-ink` | `primary-ink` | `#1d2604` | `primary` の上の文字。`primary` との比 約 11 : 1 |
| `amber-wash` | `primary-wash` | `rgb(192 231 63 / 0.12)` | |
| `ink-amber` | `ink-primary` | `#4d6410` | 紙のカード（`#f2e8d5`）との比 約 5.5 : 1 |
| `heat-0`〜`heat-4` | 名前はそのまま | `#1d2331` → `#2b3520` → `#4a6420` → `#7f9f16` → `#c0e73f` | 「灰色から黄緑」 |
| 直書きの光（`shadow-[0_0_12px_rgb(243_178_76/0.55)]` など） | `--shadow-glow-*` を `@theme` に足して `shadow-glow-sm` などにする | `0 0 12px color-mix(in srgb, var(--color-primary) 55%, transparent)` | 直書きの RGB を無くし、次に色を変えるときに漏れないようにする |

`correct`（`#6fcaa3`、正解の緑）と `primary`（黄緑）が近い色になる。結果画面は「正解」「あなたの回答」の文字を色と一緒に出しているので意味は伝わる（`ResultScreen.tsx` で確かめた）が、色覚の多様性（2 型の色覚では黄緑と緑が近く見える）を考えると、`correct` の色を青緑寄りにするか、印（✓）を足すかをデザイナに決めてもらう。

## 1 PR で置き換える手順

```mermaid
flowchart TD
    a["main で before のスクショを撮る<br/>（下の一覧の画面と状態）"] --> b["ブランチを切る"]
    b --> c["globals.css：トークンを改名し、値を黄緑にする<br/>glow の shadow トークンを足し、keyframes の RGB を color-mix に"]
    c --> d["スクリプトで apps/web/src（mock を含む）のクラスを一括置換"]
    d --> e["直書きの RGB 8 か所（+ mock 8 か所）を shadow トークンに手で直す"]
    e --> f["admin のプレビュー 4 ファイルの #f3b24c などを新しい値に"]
    f --> g{"grep で amber / 243_178_76 / f3b24c が<br/>web と admin のプレビューに 0 件か"}
    g -- いいえ --> e
    g -- はい --> h["pnpm lint:fix / typecheck / build<br/>tailwindcss/no-custom-classname の警告が増えていないか"]
    h --> i["after のスクショを撮り、before と並べて見比べる"]
    i --> j["PR（before / after を本文に）→ 2 名で相互レビュー → ディレクタの確認"]
```

補足：

- **before は必ずブランチを切る前に main で撮る**（`apps/web/CLAUDE.md` のルール）。この PR は全画面が変わるので、before が無いと「変わってはいけない所が変わった」を見つけられない
- Tailwind v4 は、`@theme` に無い色のクラス（置換し損ねた `bg-amber`）を**ビルドエラーにせず何も出さない**。ビルドが通っても色が消えているだけのことがあるので、grep を完了の条件にする
- web の ESLint は `eslint-plugin-tailwindcss` の推奨設定で `globals.css` を読んでいるので、`tailwindcss/no-custom-classname`（推奨設定では警告）が、テーマに無いクラスを警告する（推測：テンプレート文字列の中で組み立てたクラスまでは見ないことがあるので、これだけには頼らない）。置換の前後で警告の数を比べる
- 同じ PR で、`globals.css` の冒頭のコメント（「差し色は琥珀」）と、ページの背景の「読書灯」の説明を新しいデザインの意図に書き換える。背景の光そのもの（琥珀の灯り）を黄緑の光にするか、別の表現にするかはデザイナが決める
- mobile の `design-theme.ts` のコメント「web の globals.css の @theme と同じ値」は、この PR の後は事実でなくなる。mobile を置き換える PR までの間、コメントを「web と同じ値にそろえる（2026-12 時点で web だけ黄緑）」のように直すかは、mobile を触らない約束とのかね合いで決める（推奨：この PR で 1 行だけ直す。嘘のコメントを残さないため）

## 置き換えの機械的な部分（コードモッド）

`amber` の出現は、web では**すべてクラス名か CSS 変数**で、変数名・関数名・画面の文言には無い（確かめた。日本語のコメントの「琥珀」が 6 か所あるだけ）。どの書き方でも `amber` の直前は `-`（`bg-amber`・`text-ink-amber`・`--color-amber`）なので、**「`-` の直後の `amber` を `primary` にする」1 つの置換で足りる**。後ろに続く `-bright` / `-ink` / `-wash` / `/60` はそのまま残るので、`amber-ink` は `primary-ink`、`ink-amber` は `ink-primary` になる。

```bash
# プロジェクトルートで。対象は web の src（mock を含む。globals.css もこの下）
files=$(grep -rl "amber" apps/web/src)

# 1. 「-」の直後の amber を primary に
perl -pi -e 's/(?<=-)amber\b/primary/g' $files

# 2. 残りを確かめる（コメントの「琥珀（amber）」と、直書きの RGB は手で直す）
grep -rn "amber\|243_178_76\|243 178 76\|148_96_15\|f3b24c" apps/web/src
```

この置換は、web に実際に出てくる書き方（`hover:bg-amber-bright`・`text-amber-ink`・`border-ink-amber/40`・`border-amber-ink/30`・`bg-amber-wash`・`selection:bg-amber/30`・`decoration-amber/40`・`shadow-[inset_0_-2px_0_var(--color-amber)]`・`--color-ink-amber`・`color-mix(in srgb, var(--color-amber) 18%, transparent)`）を集めた試料で、期待どおりになることを確かめた（コードには適用していない）。日本語のコメントの `（amber）` は `-` が前に無いので置換されずに残る。2 の grep で見つけて手で直す。

手で直すもの：

- `globals.css`：トークンの値、`highlight-glow` の keyframes の `rgb(243 178 76 / x)` を `color-mix(in srgb, var(--color-primary) x%, transparent)` に、`--shadow-glow-*` の追加
- 直書きの RGB 8 か所（と mock の 8 か所）を `shadow-glow-*` などのトークンのクラスに
- admin の `PassagePreview.tsx`・`PassageReview.tsx`（と mock の同名ファイル）の `#f3b24c`。admin は web のトークンを読めないので、新しい値の直書きのままにする（ここは「ユーザーの画面の再現」なので、値を合わせればよい）

## スクリーンショットで確かめる画面

before / after を同じ状態で撮る。幅は PC（1280px）とスマホ（375px）の 2 つ（ヘッダーのナビはスマホで 2 段になり、選択中の下線が `primary` になる）。

| 画面（URL） | 状態 | 琥珀が出ている主な所 | 状態の作り方 |
| --- | --- | --- | --- |
| `/sign-in` | ログイン前 | ロゴの光、デモのカード | ログアウトして開く |
| `/`（マイページ） | 学習の記録あり | ナビの下線、学習カレンダー（`heat-*`・今日のマスの光）、連続日数のマス、目標の進捗、主要ボタン | dev ログイン（下の手順）→ 1 問解き、単語帳を 1 回やる |
| `/`（マイページ） | 記録なし | はじめの一歩の案内（`FirstStepGuide`） | 何もしていない bob で開く |
| `/passages` | 絞り込みを 1 つ選んだ状態 | タグ・難易度のチップの選択中、「未挑戦だけ」のスイッチ、行のフォーカスの輪 | タグを押す、Tab で行に移る |
| `/passages/[id]` | 開始の確認 | 難易度のメーター、開始ボタン、再開の案内 | 公開済みの問題を開く。挑戦中にしてから開くと再開の案内 |
| `/attempts/[id]` | 解答中 | 選択した選択肢、設問の和訳ボタン、段落の和訳、単語の意味のカード、読み上げのバー、タイマー | 選択肢を選び、単語を押し、和訳を出す |
| `/attempts/[id]` | 残り 20% 未満 | タイマーの `primary-bright` | 解答中の `reading_attempts` テーブルの `time_limit_seconds` カラムを小さくする（dev DB だけ） |
| `/attempts/[id]` | ダイアログ | 一時停止、提出の確認、ショートカット、期限切れ | 一時停止・提出・`?` キー。期限切れは `started_at` カラムを 24 時間より前にする |
| `/attempts/[id]/result` | 提出後 | スコアのバー、根拠のハイライト、調べた単語、主要ボタン | 提出する |
| `/history` | 履歴あり | 日付の絞り込み、行 | 1 問以上解いた後 |
| `/vocabulary` | カードあり | まとめのパネル、主要ボタンの光 | 1 問解いた後 |
| `/vocabulary/session` | 表・裏・発音の再生中・最後のまとめ | 紙のカードの `ink-primary`、1 文の蛍光ペン、`highlight-glow`、覚えたマスの光 | 単語帳を始め、めくり、発音を押す |
| `/settings` | 目標の入力 | 入力欄のフォーカス、曜日などの選択、タイムゾーン | 目標を編集する |
| `/settings/delete-account` | 確認 | （危険の色は `wrong`。フォーカスの輪だけ） | |
| 404・エラー | | | 存在しない URL |
| admin の `/passages/[id]` | 問題の確認 | プレビューの琥珀（用語集の下線・根拠のハイライト・和訳ボタン） | admin に dev ログインし、サンプルの問題を開く |
| 各画面 | キーボード操作 | `ring-primary/60` のフォーカスの輪（本番の画面で 50 か所） | Tab で主要な操作を順に移る |

`/mock` の画面は、置換で色が消えていないかを `/mock` の一覧から目視で確かめるだけでよい（スクショは不要）。

## web を先に変えて mobile を後にしたとき

mobile は web のトークンを読まず、`design-theme.ts` に値を写しているだけなので、**web だけ変えてもビルドも動作も壊れない**（確かめた。共有のパッケージ `@repo/api-schema` / `@repo/domain` に色は無い。`TAG_COLORS` はタグの色で、テーマではない）。困るのは次の 4 つで、どれも見た目と文書の食い違い。

| 困ること | 影響 | 対処 |
| --- | --- | --- |
| web と mobile で差し色が違う | 両方を使う人が別のサービスに見える。ただし mobile はまだストアで配っていない（推測：`eas.json` はあるが配布の記録は見当たらない）ので、利用者への影響は今は無い | mobile を出す前に置き換える。mobile の置き換えは `design-theme.ts` の値と 2 か所の直書きを変えるだけで色は変わる（改名は mobile の番で） |
| `design-theme.ts` のコメント「web と同じ値」が嘘になる | 次に mobile を触る人が値を信じる | web の PR で 1 行直す（上の手順の補足） |
| 設計書の配色の表（product-overview の「カラーパレット」、learning-record の `heat-*`）が古くなる | 新しく入ったエンジニアが古い値で実装する | web の PR と同じ時期に、設計書（このブランチ）を直す。デザイナの新しいトークン表を正にし、古い表はそこへのリンクに置き換える |
| キャラクター・学習パスの画像（dotLottie）を黄緑で作ると、mobile の琥珀の画面に黄緑の絵が乗る | 見た目のちぐはぐ | mobile で学習パスを作るのは mobile の置き換えの後にする |

admin のプレビューは「web と同時に変える」が必須（ずれると管理者が公開前に見る色と、ユーザーが見る色が違う）。

## 並行開発との順番

```mermaid
gantt
    dateFormat YYYY-MM-DD
    axisFormat %m/%d
    section テーマ
    before のスクショと置換の PR      :t1, 2026-12-04, 2d
    レビューとマージ                    :t2, after t1, 1d
    section ほかの機能
    既存の画面を触らない作業（api・DB・新しい画面の部品）は並行で可 :p1, 2026-12-04, 3d
    既存の画面を触る作業はテーマのマージの後に着手 :p2, after t2, 5d
```

- テーマの PR の間、ほかのエンジニアは **置換の対象の 68 ファイルを触らない**（新しいファイルは触ってよいが、色は `primary` の名前で書き、テーマの PR のマージを待ってから PR を出す）
- テーマの PR のマージの後に、`amber` の名前で書かれたクラスを入れる PR が来たら、レビューで弾く。恒久的な安全網として、CI で `grep -rn "amber" apps/web/src` が 0 件であることを確かめる手もある（推奨は lint の警告を数える方。新しい仕組みを足さないため）

## 決めてほしいこと

| # | 決めること | 推奨 | 決める人 |
| --- | --- | --- | --- |
| 1 | トークンの名前 | `primary`（`primary-bright` / `primary-ink` / `primary-wash` / `ink-primary`） | デザイナ（エンジニアの案として） |
| 2 | 黄緑の値と `heat-*` の 5 段階 | デザイナの確定値。仮の値は上の表 | デザイナ |
| 3 | 正解の色（`correct`）を黄緑と見分けやすくするか | 青緑寄りにするか、✓ の印を足す | デザイナ |
| 4 | 紙のカード（暖色の生成り）と「読書灯」の背景を残すか | デザイナの判断。残すなら置換の対象外のまま | デザイナ |
| 5 | mobile の置き換えの時期 | mobile の作業を再開するときの最初の PR。値だけなら 1 ファイル + 2 か所 | ディレクタ |
| 6 | `/mock` の扱い | 一緒に置換する（消すなら別の判断） | ディレクタ |
