# step3: 章の一覧と章のトップ、ナビの「文法」（M3-3）

> **M3-3b（#218）で変えたこと（`relaunch/decisions.md` の D92 (7) (b)）**：この設計書の下の章の状態の記述（状態の表の「完了」「途中」、設計方針の「章の「完了」は章の全部の節の完了」、テストの表の `summarizeGrammarChapterProgress`、コメントの指示）より、次を正とする。章の「完了」は、全部の節を終えて章末テストを採点した章（不合格を含む。採点でボードのマスが埋まるため。D80 (5)。合格は今までどおり別の札）。節を全部終えて章末テストが未受験の章は「途中」にし、章のカードの状態の札の横に「章末テストが残っています」を出す。絞り込みの「完了」「途中」、「続きから」の行き先（章末テスト。D92 (1)）、章のトップの主要ボタンも、同じ要約（`summarizeGrammarChapterProgress` の `state` と `isOnlyTestRemaining`）から決める

> **M3-3c で変えたこと（`relaunch/decisions.md` の D93 (3)・D98 (3)・D100 (4)。形は `relaunch/design/screens.md` の「章のカードの状態の行」「章を終えた後の次の一手」）**：この設計書の下の章のカード・「続きから」・章のトップの主要ボタンの記述（「全部の節を終えていれば出さない」「全部の節を完了、章末テストも受けた → もう一度読む」）より、次を正とする。「合格の印がまだの章」は、完了（節を全部終えて章末テストを採点した）で `tests` の `is_passed` が false の章。(a) 章のカードは、状態の札の横に「章末テスト 最高 3 / 9」（`tests` の `best_correct_count` / `exercise_count`）と文字のリンク「受け直す」（その章の章末テストへ。`relative z-10` でカードのリンクより前に出し、カードの外側の輪は章の名前のリンクのときだけ出す）を出す。章のトップの主要ボタンは「章末テストを受け直す」で章末テストへ、下の行は「章末テスト 最高 3 / 9（約 10 分）」。(b) 一覧の「続きから」の場所は、見える章をすべて終えても消さず、小見出し「見える章をすべて終えました」にする。合格の印がまだの章があれば、名前「第 1 章 受動態 章末テスト」・下の行「合格の印がまだです（最高 3 / 9、約 10 分）」・主要「章末テストを受け直す」。すべて合格なら、名前「次の章を準備しています」・下の行「それまでは、読みたい記事を選んで読みましょう」・主要「読みたい記事を選ぶ」（`/passages`）。(c) ボード（`/`）の全部の章を終えたときの最後のカードも、合格の印がまだの章があれば、文を「第 1 章の章末テストは、合格の印がまだです（最高 3 / 9）」・主要を「章末テストを受け直す」にする（上の行・見出しは今のまま。learning-path の step5 の「全部完了」の行の文言より、こちらを正とする）。合格の印がまだの章が 2 つ以上なら番号の小さい章で、一覧とボードで同じ章にするため `grammar-toc.ts` の 1 つの純関数（`findFirstGrammarRetakeTest`）で決める。ホームは全部の章を終えたときだけ `GET /api/grammar-progress` と目次を読む（ほかの状態では使わないので、毎回の読み込みを増やさない）。途中の章があるときは、一覧の「続きから」とボードは今のまま（道の先が主。受け直しはカードと章のトップから 1 回）

> **着手の前に決めること（#190 の相互レビュー、`relaunch/decisions.md` の D78 (2)）**：この画面に `loading.tsx` を置くと、Next.js は骨組みを先に流すので、無い章・節の URL の `notFound()` が HTTP の 404 ではなく「200 + `noindex` の meta」になる（ログインの後の画面〈M1-9〉では受け入れた）。`/grammar` 以下はログインしなくても開く公開のページで、検索の結果に出るかに効く。推奨：公開の中身（目次・章・節・章末テストの問題）は教材のカタログから `generateStaticParams` で作り、`dynamicParams = false` にして、無い章・節は描く前に 404 にする（中身は 1 時間のキャッシュで、章と節の数が決まっているため）。ログインした人の進み・最高点だけを、ページの中の `Suspense` で別に読み、その部分にだけ骨組みを出す（`loading.tsx` はページ全体に置かない）。404 ではなく「200 + `noindex`」で足りるとするなら、そう決めた理由をこの設計書に書く。決めるのはこの step を書き直す人（M3-3 の作者）とディレクタ。下書きの章を出し分ける（M3-9）ので、`generateStaticParams` の章の一覧は本番では公開した章だけになることも確かめる

文法の棚を作る。`/grammar` に章のカード（番号・名前・説明・レベル・節の数・所要時間・よく出る場面・自分の進み具合・状態・章末テストの合格・PRO）を部ごとに並べ、状態で絞り込める。`/grammar/{章のキー}` に章のトップ（紙の扉・主要ボタン・この章で身に付くこと・節の目次・章末テストのカード・次の章）を置く。ナビの 4 番目に「文法」を足し、節のページ（step4）のパンくずを章の一覧・章のトップへのリンクにする。仕様は README の [解説書の構造](../README.md#解説書の構造)・[必要な画面の「章の一覧」「章のトップ」](../README.md#章の一覧)、見た目の値は [screens.md の「章の一覧と章のトップ」](../../../relaunch/design/screens.md#章の一覧と章のトップ) が正本。

この step はログインしている前提で描く（`/grammar` はまだ公開のパスでない）。ログインしていないときの見え方（進み具合・絞り込み・「続きから」を出さない）は step8（M3-8）が足す。進み具合は step2（M3-2）の `GET /api/grammar-progress` から読み、章末テストの最高点・合格は step10（M3-10）の記録が入るまで出ない（`tests` が空）。Pro の章はまだ無いので、PRO の札は見本のデータ（`/mock`）で確かめる。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [使う API](#使う-api)
- [依存](#依存)
- [画面の構成](#画面の構成)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
  - [スクリーンショットと比較表](#スクリーンショットと比較表)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/grammar` | Server（`app/(with-nav)/grammar/page.tsx`）+ Client（`GrammarChapterList`） | 章の一覧 |
| `/grammar/[chapterKey]` | Server（`app/(with-nav)/grammar/[chapterKey]/page.tsx`） | 章のトップ |
| `/mock/grammar-chapters` | Server（`app/mock/grammar-chapters/page.tsx`。開発のときだけ） | 章のカードの 4 つの状態（未着手・途中・完了・PRO）を見本のデータで並べる |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/grammar/grammar-progress.api.ts`（新規） | `server-only`。`grammarProgressApi.get`・`getSection`（`getSection` は step5 が使う） |
| `apps/web/src/features/grammar/grammar-toc.ts` | 章の状態・章の進み具合・「続きから」の行き先・絞り込み・章のトップの主要ボタン・次の章・所要時間の文言を足す |
| `apps/web/src/features/grammar/grammar-labels.ts` | レベル（基礎 / 中級）の名前と段、章の状態の名前、絞り込みの選択肢を足す |
| `apps/web/src/components/features/grammar/GrammarChapterList.tsx`（新規） | 絞り込み（Client。URL の `?state=` と同期）と部ごとのカードの並び |
| `apps/web/src/components/features/grammar/GrammarChapterCard.tsx`（新規） | 章のカード |
| `apps/web/src/components/features/grammar/GrammarContinueCard.tsx`（新規） | 「続きから」のカード（一覧の上） |
| `apps/web/src/components/features/grammar/GrammarChapterCover.tsx`（新規） | 章のトップの紙の扉 |
| `apps/web/src/components/features/grammar/GrammarChapterSections.tsx`（新規） | 章のトップの節の目次（節の要約つき） |
| `apps/web/src/components/features/grammar/GrammarTestCard.tsx`（新規） | 章のトップの章末テストのカード |
| `apps/web/src/components/features/grammar/GrammarStateBadge.tsx`（新規） | 未着手・途中・完了の札（文字と印） |
| `apps/web/src/components/features/grammar/GrammarSectionHeader.tsx`・`GrammarToc.tsx` | パンくずと目次の章の名前を、章の一覧・章のトップへのリンクにする |
| `apps/web/src/components/features/navigation/nav-items.ts`・`NavLinks.tsx` | 4 番目に「文法」（`/grammar`、前方一致）、下のタブを 5 列。文法のアイコンは M2-5 の `NAV_ICON_PATHS` の `grammar`（`nav-grammar.svg` の開いた本）を使い、`NavIcon.tsx` は変えない |
| `apps/web/src/app/(with-nav)/grammar/page.tsx`・`loading.tsx`（新規） | 章の一覧 |
| `apps/web/src/app/(with-nav)/grammar/[chapterKey]/page.tsx`・`loading.tsx`（新規） | 章のトップ |
| `apps/web/src/app/mock/grammar-chapters/page.tsx`（新規） | カードの 4 つの状態の見本 |
| `apps/web/test/features/grammar/grammar-toc.test.ts`・`grammar-labels.test.ts` | 足した純関数のテスト |
| `apps/web/test/features/grammar/progress-fixture.ts`（新規） | テストの進み具合のデータ |
| `apps/web/test/components/features/navigation/nav-items.test.ts` | 「文法」の今いる項目 |
| `docs/screenshots/web-grammar-chapters/` | after（新規の画面のため before なし）、ナビの before / after |

## 使う API

| メソッド / パス | 呼ぶとき | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/grammar` | 一覧・章のトップを描くとき | Server Component（`grammarContentApi.getCatalog`、キャッシュ 1 時間。step4） | 不要（token を付けない） |
| `GET /api/grammar-progress` | 同上 | Server Component（`grammarProgressApi.get`。`apiClient`） | 必須 |

`GET /api/grammar` は step4 の [使う API](./step4-web-grammar-section.md#使う-api) と同じ。章ごとの項目（抜粋）：

```json
{
  "description": "`is called` / `is deprecated` / `was rejected`。する側を書かず、される側を主語にする文",
  "exercise_count": 16,
  "goals_ja": ["be 動詞 + 過去分詞の形を見て、「〜される」「〜されている」と読める", "…"],
  "key": "passive-voice",
  "minutes": 38,
  "number": 6,
  "required_plan": "free",
  "sections": [
    { "exercise_count": 3, "key": "passive-voice.basics", "kind": "read", "minutes": 9, "name": "basics", "number": 1, "summary": "…", "title": "受動態の基本 ── 「誰がするか」を書かない文" }
  ],
  "test": { "exercise_count": 9, "key": "passive-voice.test", "minutes": 10, "title": "章末テスト：受動態" },
  "title": "受動態",
  "top_sources": ["error_message", "api_reference"]
}
```

`GET /api/grammar-progress`（step2 の `getGrammarProgressResponseSchema`、型 `GetGrammarProgressResponse`）：

```json
{
  "sections": [
    { "completed_at": "2026-12-10T03:12:40.512Z", "correct_count": 3, "exercise_count": 3, "section_key": "passive-voice.basics" },
    { "completed_at": null, "correct_count": null, "exercise_count": 4, "section_key": "passive-voice.tenses-and-modals" }
  ],
  "tests": [
    { "best_correct_count": 7, "chapter_key": "sentence-core", "completed_at": "2026-12-08T11:02:00.000Z", "exercise_count": 9, "is_passed": true, "submission_count": 2 }
  ]
}
```

- `sections` に行がある節は「始めた」（1 問以上答えた）。`completed_at` が null なら途中
- `tests` は step10（M3-10）の採点が入るまで空

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step4（M3-4） | `grammarContentApi`・`grammar-toc.ts`・`grammar-labels.ts`・`GrammarKindIcon`・`GrammarSectionHeader`・`GrammarToc` | 前提 |
| step2（M3-2） | `GET /api/grammar-progress`、`@repo/api-schema` の `grammar-progress.ts` | 前提 |
| step9（M3-9） | 章のキーのパスの検証のスキーマ | 前提 |
| M1-5 | `NAV_ITEMS`・`NavIcon`・`NavLinks`（M1-5 の設計書の申し送り「4 番目に文法、下のタブは 5 列」） | 前提 |
| M2-5 | `components/features/navigation/nav-icon-paths.ts` の `NAV_ICON_PATHS`（ナビ・マス・文法で共有するアイコンの形。`grammar` を含む） | 前提。M2-5 より先に着手したときは、M2-5 の設計書の「ナビのアイコンの形を 1 か所にまとめる」をこの step で行う |
| M1-8 | `Lumi`（`read`・`think`） | 前提 |
| M1-3 | `ButtonLink`・`Panel`・`ProgressBar`・`SegmentedControl`・`DifficultyBadge` | 前提 |
| M2-5 | ユニットの見出しの帯の藍のトークン（章のカードの扉に使う） | 入っていれば使う。無ければ `raised` の地 |
| step10（M3-10） | 章末テストの記録 | 依存しない（入るまで「未受験」） |

## 画面の構成

README の [章の一覧](../README.md#章の一覧)・[章のトップ](../README.md#章のトップ) を正とする。ここでは足りない細部だけを書く。

### 章の一覧

| 区画 | 細部 |
| --- | --- |
| 見出し | h1「文法」、件数「全 8 章、節 32」（章と節の合計。部の名前は下の部の見出しに出す）、1 行の説明 |
| 続きから | `Panel` に「続きから」の小見出し、`6-2 時制と助動詞の受動態`、「読む節」と「約 10 分」、主要ボタン「続きから読む」。何も始めていなければ「第 1 章 文の骨組みを見つける」と「第 1 章から始める」。全部の節を終えていれば出さない |
| 絞り込み | `SegmentedControl`（「状態」：すべて / 未着手 / 途中 / 完了）。右に該当の章の数（「3 章」） |
| 部の見出し | h2「第 1 部 基礎編：…」とレベルの札（`DifficultyBadge` の段 1「基礎」） |
| 章のカード | 下の表 |
| 0 件 | ルミの `think`（スマホ 64px・それ以外 120px。D31 (1)）、「この状態の章はありません」、「絞り込みを解除する」（secondary） |

章のカード（全体が章のトップへのリンク。名前のリンクを `after:absolute after:inset-0` でカード全体に広げ、読み上げの名前は章の名前だけにする）：

| 位置 | 中身 |
| --- | --- |
| 上（扉、高さ 96px） | 藍の地に章の番号（Rubik 900、48px、`fg`）。右上に PRO の章だけ藤色の「PRO」の札。挿絵が届いたら差し替える（README の未決 14） |
| 名前 | 「第 6 章」（12px `fg-faint`）と章の名前（17px 700） |
| 説明 | 1 行の説明（2 行で切る、`fg-muted`） |
| 札の行 | レベルの札（基礎 / 中級。色・文字・棒）、よく出る場面の札（`top_sources` を 2 つまで。`GRAMMAR_SOURCE_LABELS`、地なし・1px の `line-strong` の枠） |
| 数の行 | 「読む節 3 / 解く節 1」「約 37 分 + テスト 10 分」（12px `fg-muted`、数字は `tabular-nums`） |
| 進み具合 | `ProgressBar`（sm、読み上げの名前「第 6 章の進み具合」）と「2 / 4 節」。状態の札（`GrammarStateBadge`）。章末テストに合格していれば「✓ 章末テスト 合格」の小さな札 |
| PRO の章 | 説明の下に「解説は読めます。問題は Pro」（12px `select`） |

並び：640px 未満 1 列、640〜1279px 2 列、1280px 以上 3 列。カードの高さは行ごとにそろえる（`grid` の `auto-rows-fr` でなく、カードの中を `flex-col` にして進み具合を下に寄せる）。ホバーで地が `raised`、フォーカスはカードの外側に輪（`has-[:focus-visible]:outline-2`）。

### 章のトップ

| 区画 | 細部 |
| --- | --- |
| パンくず | 「文法 › 第 6 章」（文法は `/grammar` へのリンク） |
| 扉（紙） | `paper` の地のカード。左に「第 6 章」と大きな番号（Rubik 900、64px、`ink`）、章の名前（h1、`ink`）、説明、数の行（「節 4（読む 3 / 解く 1）」「約 38 分」「章末テスト 9 問」）、レベルの札。右にルミの `read`（160px。640px 未満は 96px で名前の上） |
| 主要ボタン | 扉の下。`resolveGrammarChapterPrimaryAction` で決める（下の表）。下に小さく行き先の節の名前と所要時間 |
| この章で身に付くこと | h2 と ✓ の箇条書き（`goals_ja`。✓ は `aria-hidden`、リストの意味で読ませる） |
| 節の目次 | h2「節」。行（高さ 56px 以上）：番号「6-1」、種類のアイコンと「読む」「解く」、名前、要約（1 行で切る）、「9 分」、状態（✓ 完了 / 途中 / なし）。行全体が節へのリンク |
| 章末テスト | `Panel`：「章末テスト」、「9 問」「約 10 分」、最高点と合格（「7 / 9 合格」）か「未受験」、`ButtonLink`（secondary）「章末テストへ」 |
| 次の章 | 「次の章 第 7 章 前置詞の地図 →」。最後の章では出さない |

主要ボタン（C1：1 画面に 1 つ）：

| 章の状態 | 文言 | 行き先 |
| --- | --- | --- |
| 未着手 | 始める | 最初の節 |
| 途中 | 続きから 6-2 | 最初の未完了の節 |
| 全部の節を完了、章末テストは未受験 | 章末テストを受ける | 章末テスト |
| 全部の節を完了、章末テストも受けた | もう一度読む | 最初の節 |

章の状態：

| 状態 | 決め方 | 札 |
| --- | --- | --- |
| 未着手 | 章の節のどれにも `sections` の行が無く、章末テストも受けていない | 「未着手」（1px `line` の枠と `fg-faint`） |
| 途中 | どれかに行があり、全部の節は完了していない（章末テストだけ先に受けた場合も） | 「途中」（藤色の枠と `select` の文字） |
| 完了 | 章の全部の節が完了（章末テストは問わない。合格は別の札） | 「✓ 完了」（`primary` の地と `on-primary` の文字） |

幅ごと：章のトップは本文の列を最大 720px、一覧は最大 1120px（screens.md の「幅」）。左右の余白は 640px 未満 16px。

キーボード：一覧は `Tab` で「続きから読む」→ 絞り込み → カード（名前のリンク）の順。章のトップは主要ボタン → 節の行 → 章末テスト → 次の章。

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant P as /grammar の page.tsx（Server）
    participant G as grammarContentApi
    participant R as grammarProgressApi
    participant L as GrammarChapterList（Client）

    U->>P: /grammar?state=in_progress
    par 中身（キャッシュ）
        P->>G: getCatalog()
    and 自分の進み
        P->>R: get()（token あり）
    end
    P->>P: 章ごとの状態・進み具合・「続きから」
    P->>L: 部と章のカードの値・最初の絞り込み（in_progress）
    L-->>U: 途中の章だけのカード
    U->>L: 絞り込みで「完了」を押す
    L->>L: 手元で絞り、router.replace("?state=completed", { scroll: false })
    L-->>U: 完了の章だけ（サーバーに取り直さない）
```

### 処理の流れ

1. 一覧：目次と自分の進みを並べて取る。進みの 401 は `redirectIfSessionRejected`
2. `resolveGrammarChapterState`・`summarizeGrammarChapterProgress`・`findGrammarTestProgress` で、章ごとのカードの値（状態・完了した節の数・合格）をサーバーで作り、Client の `GrammarChapterList` に渡す（目次の全体は渡さない）
3. `parseGrammarChapterStateFilter(searchParams.state)` で最初の絞り込みを決める（知らない値は「すべて」）。サーバーで絞った状態で描くので、読み込み後にカードが入れ替わらない
4. 絞り込みを押すと、`GrammarChapterList` が手元で絞り、`router.replace` で URL の `?state=` を書き換える（「すべて」は `state` を消す）。再読み込みもサーバーの取り直しもしない。戻るボタンで前の絞り込みに戻れるよう、`replace` でなく `push` にするかは D3 で確かめて決める（ロードマップの M4-2 の「戻るボタンで元の状態に戻る」に合わせて `push` を推奨）
5. `resolveGrammarContinueTarget` で「続きから」の行き先を決める
6. 章のトップ：章のキーをパスの検証のスキーマで確かめ、目次に無ければ `notFound()`。`resolveGrammarChapterPrimaryAction` で主要ボタン、`findNextGrammarChapter` で次の章

## 設計方針

- **進み具合の判定は純関数で、サーバーで行う**（E6）。web は api の記録（完了の時刻・最高点・合格）を数えて並べるだけで、合格の判定（70%）はしない（`is_passed` を使う）
- **章の「完了」は章の全部の節の完了**。章末テストは別の札（合格）にする。章末テストを完了の条件に入れると、不合格の人の章がいつまでも「途中」に見える（README の未決 6 と同じ考え方）
- **「続きから」は本の順**。始めた章のうち一番前の章の、最初の未完了の節。始めた章が全部完了なら、まだ始めていない一番前の章の最初の節。全部完了なら出さない。最後に開いた節（時刻）を使わないのは、api が節ごとの最後の時刻を返さず、教科書は順に進むのが基本だから
- **絞り込みは手元で行い、URL に残す**（C-2 の ★「絞り込みが速く〈再読み込みなし〉、URL に残る」）。章は多くて 27 なので、全部をサーバーで描いて手元で絞っても重くない。最初の描画はサーバーが `searchParams` で絞るので、URL を共有したときも同じ状態で開く
- **PRO の札は章の `required_plan` から出す**。Pro の人にも「この章の問題は Pro の範囲」という情報として出す。Free の人の鍵（押したときの案内・ボードで飛ばす）は M5-4（README の [未決 9](../README.md#未決事項)）
- **レベルの札は `DifficultyBadge` を使う**（段 1「基礎」・段 2「中級」）。`DifficultyBadge` は名前を受け取る作りで、文法の名前に使う前提で書かれている（色・棒・文字の 3 つで示す）。品質ゲートの C-2 の ★「難易度が色と文字の両方で一目で分かる」
- **よく出る場面の札**は `top_sources`（api がその章の例文で多い出どころを 2 つまで返す）。C-2 の ★「1 枚でタグが分かる」に当たる、tech-english の教材の特色
- **カードの扉は挿絵が届くまで章の番号だけ**（README の [未決 14](../README.md#未決事項)）。ルミをカードごとに出すと飾りが並ぶだけになるので、章のトップにだけ出す
- **ナビの「文法」は 4 番目**（要件のグローバルナビの順。進捗の前）。`isNavItemActive` の前方一致で `/grammar/**` が今いる項目になる。章末テスト（step6）はナビの外
- **パンくずと目次の章の名前をリンクにする**（step4 では文字だけだった）
- ログインしていないときの分岐はこの step では書かない（`/grammar` は proxy でログインに送られる）。step8 が `isSignedIn` で分ける前提で、進み具合を受ける部品は `progress: … | null` を受けられる形にしておく

## 対応内容

### `apps/web/src/features/grammar/grammar-progress.api.ts`（新規）

```ts
import "server-only"

import {
  type GetGrammarProgressResponse,
  getGrammarProgressResponseSchema,
  type GetGrammarSectionProgressResponse,
  getGrammarSectionProgressResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const grammarProgressApi = {
  get: async (): Promise<GetGrammarProgressResponse> => {
    const raw = await apiClient.get<unknown>("/api/grammar-progress")
    return getGrammarProgressResponseSchema.parse(raw)
  },
  getSection: async (sectionKey: string): Promise<GetGrammarSectionProgressResponse> => {
    const raw = await apiClient.get<unknown>(`/api/grammar-progress/sections/${encodeURIComponent(sectionKey)}`)
    return getGrammarSectionProgressResponseSchema.parse(raw)
  },
}
```

### `apps/web/src/features/grammar/grammar-toc.ts`（足す）

```ts
import type { GetGrammarProgressResponse } from "@repo/api-schema"

export type GrammarProgress = GetGrammarProgressResponse

export type GrammarTestProgress = GrammarProgress["tests"][number]

export const GRAMMAR_CHAPTER_STATES = ["not_started", "in_progress", "completed"] as const

export type GrammarChapterState = (typeof GRAMMAR_CHAPTER_STATES)[number]

export type GrammarChapterStateFilter = "all" | GrammarChapterState

export type GrammarChapterProgressSummary = {
  completedSectionCount: number
  sectionCount: number
  state: GrammarChapterState
  test: GrammarTestProgress | null
}

export type GrammarContinueTarget = {
  href: string
  isStarted: boolean
  kind: GrammarSectionSummary["kind"]
  label: string
  minutes: number
}

export type GrammarChapterPrimaryAction = {
  href: string
  label: string
}

const indexSectionProgress = (progress: GrammarProgress) =>
  new Map(progress.sections.map((row) => [row.section_key, row]))

export type GrammarSectionState = "completed" | "in_progress" | "not_started"

export const buildGrammarSectionStateMap = (progress: GrammarProgress): ReadonlyMap<string, GrammarSectionState> =>
  new Map(progress.sections.map((row) => [row.section_key, row.completed_at === null ? "in_progress" : "completed"]))

export const findGrammarTestProgress = (progress: GrammarProgress, chapterKey: string): GrammarTestProgress | null =>
  progress.tests.find((test) => test.chapter_key === chapterKey) ?? null

export const summarizeGrammarChapterProgress = (chapter: GrammarChapter, progress: GrammarProgress): GrammarChapterProgressSummary => {
  const rows = indexSectionProgress(progress)
  const startedRows = chapter.sections.flatMap((section) => {
    const row = rows.get(section.key)
    return row ? [row] : []
  })
  const completedSectionCount = startedRows.filter((row) => row.completed_at !== null).length
  const test = findGrammarTestProgress(progress, chapter.key)
  const state: GrammarChapterState = completedSectionCount === chapter.sections.length
    ? "completed"
    : startedRows.length > 0 || test !== null ? "in_progress" : "not_started"
  return { completedSectionCount, sectionCount: chapter.sections.length, state, test }
}

export const resolveGrammarChapterState = (chapter: GrammarChapter, progress: GrammarProgress): GrammarChapterState =>
  summarizeGrammarChapterProgress(chapter, progress).state

export const findFirstIncompleteSection = (chapter: GrammarChapter, progress: GrammarProgress): GrammarSectionSummary | null => {
  const rows = indexSectionProgress(progress)
  return chapter.sections.find((section) => rows.get(section.key)?.completed_at == null) ?? null
}

const buildContinueTarget = (chapter: GrammarChapter, section: GrammarSectionSummary, isStarted: boolean): GrammarContinueTarget => ({
  href: buildGrammarSectionHref(section.key),
  isStarted,
  kind: section.kind,
  label: `${formatGrammarSectionNumber(chapter.number, section.number)} ${section.title}`,
  minutes: section.minutes,
})

export const resolveGrammarContinueTarget = (catalog: GrammarCatalog, progress: GrammarProgress): GrammarContinueTarget | null => {
  const chapters = listGrammarChapters(catalog)
  for (const chapter of chapters) {
    if (resolveGrammarChapterState(chapter, progress) !== "in_progress") continue
    const section = findFirstIncompleteSection(chapter, progress)
    if (section) return buildContinueTarget(chapter, section, true)
  }
  const firstNotStarted = chapters.find((chapter) => resolveGrammarChapterState(chapter, progress) === "not_started")
  if (!firstNotStarted || firstNotStarted.sections.length === 0) return null
  const hasStartedAny = progress.sections.length > 0 || progress.tests.length > 0
  return buildContinueTarget(firstNotStarted, firstNotStarted.sections[0], hasStartedAny)
}

export const parseGrammarChapterStateFilter = (value: string | string[] | undefined): GrammarChapterStateFilter =>
  typeof value === "string" && (GRAMMAR_CHAPTER_STATES as readonly string[]).includes(value)
    ? (value as GrammarChapterState)
    : "all"

export const filterGrammarChapters = <T extends { state: GrammarChapterState }>(
  chapters: readonly T[],
  filter: GrammarChapterStateFilter,
): T[] => (filter === "all" ? [...chapters] : chapters.filter((chapter) => chapter.state === filter))

export const resolveGrammarChapterPrimaryAction = (chapter: GrammarChapter, progress: GrammarProgress): GrammarChapterPrimaryAction => {
  const summary = summarizeGrammarChapterProgress(chapter, progress)
  const firstSectionHref = buildGrammarSectionHref(chapter.sections[0].key)
  if (summary.state === "not_started") return { href: firstSectionHref, label: "始める" }
  if (summary.state === "in_progress") {
    const section = findFirstIncompleteSection(chapter, progress)
    if (section) {
      return {
        href: buildGrammarSectionHref(section.key),
        label: `続きから ${formatGrammarSectionNumber(chapter.number, section.number)}`,
      }
    }
  }
  if (summary.test === null) return { href: buildGrammarTestHref(chapter.key), label: "章末テストを受ける" }
  return { href: firstSectionHref, label: "もう一度読む" }
}

export const findNextGrammarChapter = (catalog: GrammarCatalog, chapterKey: string): GrammarChapter | null => {
  const chapters = listGrammarChapters(catalog)
  const index = chapters.findIndex((chapter) => chapter.key === chapterKey)
  return index >= 0 ? chapters[index + 1] ?? null : null
}

export const formatGrammarChapterMinutes = (chapter: GrammarChapter): string =>
  `約 ${chapter.minutes} 分 + テスト ${chapter.test.minutes} 分`

export const formatGrammarSectionKindCounts = (chapter: GrammarChapter): string => {
  const readCount = chapter.sections.filter((section) => section.kind === "read").length
  return `読む節 ${readCount} / 解く節 ${chapter.sections.length - readCount}`
}

export const formatGrammarCatalogCount = (catalog: GrammarCatalog): string => {
  const chapters = listGrammarChapters(catalog)
  const sectionCount = chapters.reduce((sum, chapter) => sum + chapter.sections.length, 0)
  return `全 ${chapters.length} 章、節 ${sectionCount}`
}
```

- `summarizeGrammarChapterProgress` の上の `/** */` に「章の完了は全部の節の完了。章末テストは状態に入れない（合格は別の札）。章末テストだけ先に受けた章は途中」を書く
- `resolveGrammarContinueTarget` の上の `/** */` に「本の順で、始めた章の最初の未完了の節。始めた章が全部終わっていれば、まだ始めていない一番前の章の最初の節。全部終わっていれば null」を書く
- `formatGrammarCatalogCount` は部の名前を使わない（部の名前の形に頼らない。部の名前は部の見出しに出す）
- `findFirstIncompleteSection` の `== null` は `undefined`（行が無い）と `null`（途中）の両方を拾うため。lint（`eqeqeq`）が止めるなら `(rows.get(section.key)?.completed_at ?? null) === null` にする

### `apps/web/src/features/grammar/grammar-labels.ts`（足す）

```ts
import type { GetGrammarCatalogResponse } from "@repo/api-schema"

import type { DifficultyLevel } from "@/components/ui/DifficultyBadge"

import type { GrammarChapterState, GrammarChapterStateFilter } from "./grammar-toc"

export type GrammarLevel = GetGrammarCatalogResponse["parts"][number]["level"]

export const GRAMMAR_LEVEL_DISPLAY: Record<GrammarLevel, { label: string; level: DifficultyLevel }> = {
  basic: { label: "基礎", level: 1 },
  intermediate: { label: "中級", level: 2 },
}

export const GRAMMAR_CHAPTER_STATE_LABELS: Record<GrammarChapterState, string> = {
  completed: "完了",
  in_progress: "途中",
  not_started: "未着手",
}

export const GRAMMAR_CHAPTER_STATE_FILTER_OPTIONS: readonly { label: string; value: GrammarChapterStateFilter }[] = [
  { label: "すべて", value: "all" },
  { label: "未着手", value: "not_started" },
  { label: "途中", value: "in_progress" },
  { label: "完了", value: "completed" },
]
```

- `features/` から `components/ui/` の型を import する向きが既存のコードに無ければ、`DifficultyLevel` の `1 | 2 | 3` をここで `satisfies` で合わせるだけにする（依存の向きは既存の作りに合わせる）

### `apps/web/src/components/features/grammar/GrammarChapterList.tsx`（新規）

```tsx
"use client"

import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/Button"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { Lumi } from "@/components/ui/Lumi"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { GRAMMAR_CHAPTER_STATE_FILTER_OPTIONS, GRAMMAR_LEVEL_DISPLAY, type GrammarLevel } from "@/features/grammar/grammar-labels"
import { filterGrammarChapters, type GrammarChapterStateFilter } from "@/features/grammar/grammar-toc"

import { GrammarChapterCard, type GrammarChapterCardValue } from "./GrammarChapterCard"

export type GrammarPartValue = {
  chapters: GrammarChapterCardValue[]
  key: string
  level: GrammarLevel
  title: string
}

export function GrammarChapterList({ initialFilter, parts }: { initialFilter: GrammarChapterStateFilter; parts: GrammarPartValue[] }) {
  const pathname = usePathname()
  const router = useRouter()
  const [filter, setFilter] = useState(initialFilter)
  const visibleParts = parts
    .map((part) => ({ ...part, chapters: filterGrammarChapters(part.chapters, filter) }))
    .filter((part) => part.chapters.length > 0)
  const visibleCount = visibleParts.reduce((sum, part) => sum + part.chapters.length, 0)

  const changeFilter = (next: GrammarChapterStateFilter) => {
    setFilter(next)
    router.push(next === "all" ? pathname : `${pathname}?state=${next}`, { scroll: false })
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl label="章の状態" options={GRAMMAR_CHAPTER_STATE_FILTER_OPTIONS} value={filter} onChange={changeFilter} />
        <p aria-live="polite" className="text-sm text-fg-muted">{visibleCount} 章</p>
      </div>
      {visibleCount === 0
        ? (
            <div className="mt-10 flex flex-col items-center gap-4 text-center">
              <Lumi className="size-16 sm:size-[120px]" pose="think" size={120} />
              <p className="text-fg-muted">この状態の章はありません</p>
              <Button variant="secondary" onClick={() => changeFilter("all")}>絞り込みを解除する</Button>
            </div>
          )
        : visibleParts.map((part) => (
            <section key={part.key} aria-labelledby={`grammar-part-${part.key}`} className="mt-8">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-lg font-bold text-fg" id={`grammar-part-${part.key}`}>{part.title}</h2>
                <DifficultyBadge label={GRAMMAR_LEVEL_DISPLAY[part.level].label} level={GRAMMAR_LEVEL_DISPLAY[part.level].level} />
              </div>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {part.chapters.map((chapter) => <li key={chapter.key}><GrammarChapterCard chapter={chapter} /></li>)}
              </ul>
            </section>
          ))}
    </div>
  )
}
```

- `Lumi` の大きさの指定（スマホで 64px）は M1-8 の `Lumi` の受け方（`size` と `className`）に合わせる（D31 (1)）
- `router.push` の `{ scroll: false }` で、押した後にページの先頭へ飛ばない
- `SegmentedControl` は 4 つまで（部品の約束）。状態の 4 つで上限ちょうど

### `apps/web/src/components/features/grammar/GrammarChapterCard.tsx`（新規）

```tsx
import Link from "next/link"

import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { GRAMMAR_LEVEL_DISPLAY, GRAMMAR_SOURCE_LABELS, type GrammarExampleSource, type GrammarLevel } from "@/features/grammar/grammar-labels"
import type { GrammarChapterState } from "@/features/grammar/grammar-toc"

import { GrammarStateBadge } from "./GrammarStateBadge"

export type GrammarChapterCardValue = {
  completedSectionCount: number | null
  description: string
  href: string
  isPro: boolean
  isTestPassed: boolean
  key: string
  kindCounts: string
  level: GrammarLevel
  minutesText: string
  number: number
  sectionCount: number
  state: GrammarChapterState
  title: string
  topSources: GrammarExampleSource[]
}

export function GrammarChapterCard({ chapter }: { chapter: GrammarChapterCardValue }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card transition-[background-color] duration-[160ms] hover:bg-raised has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus">
      <div aria-hidden className="relative flex h-24 items-end bg-raised px-5 pb-3">
        <span className="font-display text-5xl leading-none font-black text-fg">{chapter.number}</span>
        {chapter.isPro && <span className="absolute top-3 right-3 rounded-full bg-select px-2.5 py-0.5 text-xs font-bold text-on-select">PRO</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-fg-faint">第 {chapter.number} 章</p>
        <h3 className="mt-1 text-[17px] font-bold text-fg">
          <Link className="after:absolute after:inset-0 focus-visible:outline-hidden" href={chapter.href}>{chapter.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-fg-muted">{chapter.description}</p>
        {chapter.isPro && <p className="mt-1 text-xs text-select">解説は読めます。問題は Pro</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <DifficultyBadge label={GRAMMAR_LEVEL_DISPLAY[chapter.level].label} level={GRAMMAR_LEVEL_DISPLAY[chapter.level].level} />
          {chapter.topSources.map((source) => (
            <span key={source} className="rounded-full border border-line-strong px-2 py-0.5 text-xs text-fg-muted">{GRAMMAR_SOURCE_LABELS[source]}</span>
          ))}
        </div>
        <p className="mt-3 text-xs text-fg-muted tabular-nums">{chapter.kindCounts}</p>
        <p className="mt-1 text-xs text-fg-muted tabular-nums">{chapter.minutesText}</p>
        {chapter.completedSectionCount !== null && (
          <div className="mt-auto pt-4">
            <div className="flex items-center gap-3">
              <ProgressBar className="flex-1" label={`第 ${chapter.number} 章の進み具合`} size="sm" value={chapter.completedSectionCount / chapter.sectionCount} />
              <span className="text-xs text-fg-muted tabular-nums">{chapter.completedSectionCount} / {chapter.sectionCount} 節</span>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-2">
              <GrammarStateBadge state={chapter.state} />
              {chapter.isTestPassed && <span className="text-xs font-bold text-primary">✓ 章末テスト 合格</span>}
            </p>
          </div>
        )}
      </div>
    </article>
  )
}
```

- リンクの輪はカードの外側（`has-[a:focus-visible]:outline-*`）に出し、リンク自身は `focus-visible:outline-hidden`（透明な輪。強制カラーモードでは見える）にする。`outline-none` は使わない（D26 (4)。Tailwind v4 では輪まで消える）。カードの輪が見えることを 1280px のスクリーンショットで確かめる
- 扉の地（`bg-raised`）は、M2-5 のユニットの見出しの帯の藍のトークンが入っていればそれにする
- 長いクラスは `defineClassNames` の定数に出す（D26 (1)）
- `completedSectionCount` が null（ログインしていない。step8）のときは進み具合と状態を出さない
- `GrammarStateBadge` は状態の文字（「未着手」「途中」「✓ 完了」）を必ず出す（色だけで伝えない。C6）

### `apps/web/src/components/features/grammar/GrammarContinueCard.tsx`（新規）

- `Panel` に、`isStarted` で「続きから」/「最初の章」の小見出し、`label`（節の番号と名前）、`GrammarKindIcon` と「読む節」/「解く節」、`formatGrammarMinutes(minutes)`、`ButtonLink`（primary）「続きから読む」/「第 1 章から始める」
- `GrammarContinueTarget` が null なら描かない

### `apps/web/src/components/features/grammar/GrammarChapterCover.tsx`・`GrammarChapterSections.tsx`・`GrammarTestCard.tsx`（新規）

```tsx
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { Lumi } from "@/components/ui/Lumi"
import { GRAMMAR_LEVEL_DISPLAY, type GrammarLevel } from "@/features/grammar/grammar-labels"
import { formatGrammarSectionKindCounts, type GrammarChapter } from "@/features/grammar/grammar-toc"

export function GrammarChapterCover({ chapter, level }: { chapter: GrammarChapter; level: GrammarLevel }) {
  return (
    <header className="flex flex-col-reverse gap-6 rounded-card bg-linear-to-b from-paper to-paper-deep px-6 py-8 text-ink shadow-[0_2px_0_var(--color-paper-edge)] sm:flex-row sm:items-center sm:px-12">
      <div className="min-w-0 flex-1">
        <p className="flex items-end gap-3">
          <span className="text-sm font-bold text-ink-muted">第 {chapter.number} 章</span>
          <span aria-hidden className="font-display text-6xl leading-none font-black">{chapter.number}</span>
        </p>
        <h1 className="mt-3 text-[28px] leading-[1.4] font-bold">{chapter.title}</h1>
        <p className="mt-3 text-[15px] leading-[1.85] text-ink-muted">{chapter.description}</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-muted">
          <DifficultyBadge label={GRAMMAR_LEVEL_DISPLAY[level].label} level={GRAMMAR_LEVEL_DISPLAY[level].level} />
          <span>節 {chapter.sections.length}（{formatGrammarSectionKindCounts(chapter)}）</span>
          <span>約 {chapter.minutes} 分</span>
          <span>章末テスト {chapter.test.exercise_count} 問</span>
        </p>
      </div>
      <Lumi className="size-24 self-center sm:size-40" pose="read" size={160} />
    </header>
  )
}
```

- 紙の上の `DifficultyBadge`（地は色の 10%、文字は `level-*`）のコントラストを紙の上で測る。4.5:1 を切るなら、扉の外（扉の下の行）に置く
- 章の説明に `` ` ``（`is called` など）が入る。`description` は Markdown でなく文字のまま返る（step9）ので、`` ` `` で囲んだ部分をコードの見た目にするかは step9 の形に合わせる（文字のままなら `` ` `` を外して出す純関数を `grammar-labels.ts` に足す）
- `GrammarChapterSections`：`<ol>` の行。`GrammarToc` と同じ番号・アイコン・名前に、要約（`line-clamp-1`）・分・状態（`buildGrammarSectionStateMap(progress)` の `get(key) ?? "not_started"`。完了は「✓ 完了」、途中は「途中」）を足す。行全体が節へのリンク。M3-5 も同じ関数で目次に印を付ける
- `GrammarTestCard`：`Panel` の中に「章末テスト」、「{n} 問」「約 {m} 分」、`test` があれば「最高 {best} / {n}」と `is_passed` なら「合格」、無ければ「未受験」、`ButtonLink`（secondary）「章末テストへ」（`buildGrammarTestHref`）

### `apps/web/src/components/features/navigation/nav-items.ts`・`NavLinks.tsx`

```ts
export type NavItemKey = "grammar" | "home" | "passages" | "progress" | "vocabulary"

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", key: "home", label: "ホーム", match: "exact" },
  { href: "/passages", key: "passages", label: "読解", match: "prefix" },
  { href: "/vocabulary", key: "vocabulary", label: "単語", match: "prefix" },
  { href: "/grammar", key: "grammar", label: "文法", match: "prefix" },
  { href: "/progress", key: "progress", label: "進捗", match: "prefix" },
]
```

- 文法のアイコンは、M2-5 が `nav-icon-paths.ts` の `NAV_ICON_PATHS` に足した `grammar`（`nav-grammar.svg` の開いた本の線画）を使う。`NavItemKey` に `grammar` を足せば、`NavIcon` は `NAV_ICON_PATHS[name]` でそのまま描くので、`NavIcon.tsx` は変えない。ナビとマスで 1 つの意味に 1 つの形を使うため、`d` をほかのファイルに写さない（`design-system.md` の「アイコン」、D45 (5)）。M2-5 より先に着手したときは、M2-5 の設計書の「ナビのアイコンの形を 1 か所にまとめる」のとおり `nav-icon-paths.ts` を作り、`nav-grammar.svg` の `d` を丸めずに足す（M1-11 と同じく、デザインの SVG と文字列が一致することを確かめる）
- `NavLinks` の `LIST_CLASS.bottom` を `grid grid-cols-5`。375px で 5 つの項目が 44px 四方以上（375 ÷ 5 = 75px）であることを測る
- M1-8 の空の状態（D31 (4)）：下のタブの高さは変わらないので測り直しは要らないが、5 つにしてラベルが折り返さないかを 360px で確かめる

### `apps/web/src/app/(with-nav)/grammar/page.tsx`（新規）

```tsx
import type { Metadata } from "next"

import { GrammarChapterList, type GrammarPartValue } from "@/components/features/grammar/GrammarChapterList"
import { GrammarContinueCard } from "@/components/features/grammar/GrammarContinueCard"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import {
  buildGrammarChapterHref,
  formatGrammarCatalogCount,
  formatGrammarChapterMinutes,
  formatGrammarSectionKindCounts,
  type GrammarCatalog,
  type GrammarProgress,
  parseGrammarChapterStateFilter,
  resolveGrammarContinueTarget,
  summarizeGrammarChapterProgress,
} from "@/features/grammar/grammar-toc"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = { title: "文法" }

type Props = {
  searchParams: Promise<{ state?: string | string[] }>
}

const buildPartValues = (catalog: GrammarCatalog, progress: GrammarProgress): GrammarPartValue[] =>
  catalog.parts.map((part) => ({
    chapters: part.chapters.map((chapter) => {
      const summary = summarizeGrammarChapterProgress(chapter, progress)
      return {
        completedSectionCount: summary.completedSectionCount,
        description: chapter.description,
        href: buildGrammarChapterHref(chapter.key),
        isPro: chapter.required_plan === "pro",
        isTestPassed: summary.test?.is_passed ?? false,
        key: chapter.key,
        kindCounts: formatGrammarSectionKindCounts(chapter),
        level: part.level,
        minutesText: formatGrammarChapterMinutes(chapter),
        number: chapter.number,
        sectionCount: summary.sectionCount,
        state: summary.state,
        title: chapter.title,
        topSources: chapter.top_sources,
      }
    }),
    key: part.key,
    level: part.level,
    title: part.title,
  }))

export default async function GrammarChaptersPage({ searchParams }: Props) {
  const [{ state }, catalog, progress] = await Promise.all([
    searchParams,
    grammarContentApi.getCatalog(),
    grammarProgressApi.get().catch(redirectIfSessionRejected),
  ])
  const continueTarget = resolveGrammarContinueTarget(catalog, progress)
  return (
    <main className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6">
      <h1 className="text-[28px] leading-[1.3] font-bold text-fg">文法</h1>
      <p className="mt-2 text-sm text-fg-muted">{formatGrammarCatalogCount(catalog)}</p>
      <p className="mt-1 text-[15px] text-fg-muted">技術文書を読むための文法を、章ごとに読んで確かめる</p>
      {continueTarget && <GrammarContinueCard target={continueTarget} />}
      <GrammarChapterList initialFilter={parseGrammarChapterStateFilter(state)} parts={buildPartValues(catalog, progress)} />
    </main>
  )
}
```

- `buildPartValues` は表示のための計算なので、テストしたければ `features/grammar/grammar-toc.ts` に `buildGrammarChapterCardValues` として移す（E6）。上のコード例はページに置いているが、実装では移す
- 部の 1 行の説明（「技術文書を読むための…」）は仮の文言。ディレクタが直してよい

### `apps/web/src/app/(with-nav)/grammar/[chapterKey]/page.tsx`（新規）

```tsx
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache } from "react"

import { getGrammarChapterPathParamSchema } from "@repo/api-schema"

import { GrammarChapterCover } from "@/components/features/grammar/GrammarChapterCover"
import { GrammarChapterSections } from "@/components/features/grammar/GrammarChapterSections"
import { GrammarTestCard } from "@/components/features/grammar/GrammarTestCard"
import { ButtonLink } from "@/components/ui/Button"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import {
  buildGrammarChapterHref,
  findGrammarTestProgress,
  findNextGrammarChapter,
  resolveGrammarChapterPrimaryAction,
} from "@/features/grammar/grammar-toc"
import { redirectIfSessionRejected } from "@/libs/session"

type Props = {
  params: Promise<{ chapterKey: string }>
}

const loadChapter = cache(async (chapterKey: string) => {
  if (!getGrammarChapterPathParamSchema.safeParse({ chapter_key: chapterKey }).success) return null
  const catalog = await grammarContentApi.getCatalog()
  const part = catalog.parts.find((candidate) => candidate.chapters.some((chapter) => chapter.key === chapterKey))
  const chapter = part?.chapters.find((candidate) => candidate.key === chapterKey)
  return part && chapter ? { catalog, chapter, part } : null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const loaded = await loadChapter((await params).chapterKey).catch(() => null)
  return { title: loaded ? `第 ${loaded.chapter.number} 章 ${loaded.chapter.title} | 文法` : "章が見つかりません" }
}

export default async function GrammarChapterPage({ params }: Props) {
  const { chapterKey } = await params
  const [loaded, progress] = await Promise.all([loadChapter(chapterKey), grammarProgressApi.get().catch(redirectIfSessionRejected)])
  if (loaded === null) notFound()
  const { catalog, chapter, part } = loaded
  const primary = resolveGrammarChapterPrimaryAction(chapter, progress)
  const nextChapter = findNextGrammarChapter(catalog, chapter.key)

  return (
    <main className="mx-auto max-w-[720px] px-4 py-8 sm:px-6">
      <nav aria-label="パンくず" className="text-sm text-fg-muted"><Link href="/grammar">文法</Link> › 第 {chapter.number} 章</nav>
      <div className="mt-4"><GrammarChapterCover chapter={chapter} level={part.level} /></div>
      <ButtonLink className="mt-6" href={primary.href} isBlock size="lg" variant="primary">{primary.label}</ButtonLink>
      <section aria-labelledby="goals-heading" className="mt-10">
        <h2 className="text-xl font-bold text-fg" id="goals-heading">この章で身に付くこと</h2>
        <ul className="mt-3 space-y-2">
          {chapter.goals_ja.map((goal) => (
            <li key={goal} className="flex gap-2 text-[15px] leading-[1.8] text-fg"><span aria-hidden className="text-primary">✓</span>{goal}</li>
          ))}
        </ul>
      </section>
      <GrammarChapterSections chapter={chapter} progress={progress} />
      <GrammarTestCard chapter={chapter} test={findGrammarTestProgress(progress, chapter.key)} />
      {nextChapter && (
        <Link className="mt-10 flex min-h-11 items-center justify-end text-sm text-fg-muted hover:text-fg" href={buildGrammarChapterHref(nextChapter.key)}>
          次の章 第 {nextChapter.number} 章 {nextChapter.title} →
        </Link>
      )}
    </main>
  )
}
```

- `ButtonLink` の props（`isBlock`・`size`・`variant`）は M1-3 の実物に合わせる
- 主要ボタンの下に行き先の節の名前と所要時間を小さく出す（`resolveGrammarChapterPrimaryAction` に `caption` を足すか、ページで節を引く）
- パスの検証のスキーマ `getGrammarChapterPathParamSchema` は step9 が api-schema に置く（キーは `chapter_key`）
- `loading.tsx`：章の一覧はカード 6 枚の骨組み（扉と行の高さを本物に合わせる）、章のトップは扉・ボタン・箇条書き 4 行・節の行 4 本の骨組み（C10）

### `apps/web/src/components/features/grammar/GrammarSectionHeader.tsx`・`GrammarToc.tsx`

- パンくずを `<nav aria-label="パンくず">` にし、「文法」を `/grammar`、「第 6 章 受動態」を `/grammar/passive-voice` へのリンクにする（`ink-muted` の文字、下線はホバーとフォーカスで。押せる範囲は文字の高さに `py-2` を足して 44px に近づける）
- 目次の章の名前を章のトップへのリンクにする

### `apps/web/src/app/mock/grammar-chapters/page.tsx`（新規）

- `GrammarChapterCard` を 4 枚：未着手（進み 0 / 4）・途中（2 / 4、途中の札）・完了（4 / 4、✓ 完了、章末テスト合格）・PRO（`isPro: true`、第 9 章 後ろから説明する分詞、中級の札）。`/mock` は開発のときだけ開ける（`DEV_ONLY_PUBLIC_PATHS`）
- 見本のデータはこのページの中に書く（テストの fixtures を本番のコードから import しない）

## 動作確認

### テスト

#### `apps/web/test/features/grammar/progress-fixture.ts`（新規）

`buildGrammarProgress({ completed: string[], started: string[], tests: [...] })`：完了した節・始めた節・章末テストから `GetGrammarProgressResponse` を作る。

#### `apps/web/test/features/grammar/grammar-toc.test.ts`（足す）

| describe | it |
| --- | --- |
| `summarizeGrammarChapterProgress`（正常系） | 行が無ければ未着手・完了 0 / 4、1 節だけ答えた（途中の行）なら途中、2 節完了なら途中で 2 / 4、全部完了なら完了、全部完了で章末テストが不合格でも完了 |
| 同（異常系） | 章末テストだけ受けた章は途中、ほかの章の行は数えない、中身から消えた節の行は数えない |
| `resolveGrammarContinueTarget` | 何も始めていなければ第 1 章の最初の節（`isStarted: false`）、途中の章の最初の未完了の節、途中の章が 2 つなら前の章、始めた章が全部完了なら次の未着手の章の最初の節（`isStarted: true`）、全部完了なら null |
| `parseGrammarChapterStateFilter` | `completed` などはそのまま、知らない値・配列・未指定は `all` |
| `filterGrammarChapters` | `all` は全部、状態ごとに絞る、0 件は空 |
| `resolveGrammarChapterPrimaryAction` | 未着手「始める」、途中「続きから 6-2」、全部完了でテスト未受験「章末テストを受ける」、全部完了でテスト済み「もう一度読む」 |
| `findNextGrammarChapter` | 次の章、最後の章は null、部をまたぐ |
| 文言 | `formatGrammarChapterMinutes`（「約 37 分 + テスト 10 分」）、`formatGrammarSectionKindCounts`（「読む節 3 / 解く節 1」）、`formatGrammarCatalogCount`（「全 8 章、節 32」） |

#### そのほか

| テスト | 確かめること |
| --- | --- |
| `grammar-labels.test.ts` | レベルの段（基礎 1・中級 2）、状態の名前、絞り込みの選択肢が 4 つで「すべて」が先頭 |
| `nav-items.test.ts` | `/grammar`・`/grammar/passive-voice`・`/grammar/passive-voice/basics` で「文法」が今いる項目、`/grammar-x` は違う。項目の順（ホーム・読解・単語・文法・進捗） |

### コマンド

```bash
pnpm --filter "web^..." build
pnpm --filter web test test/features/grammar test/components/features/navigation
pnpm --filter web typecheck
pnpm --filter web lint:fix
```

### D3 のシナリオ

`pnpm dev`。データは alice で節を答え・完了して作り（step5 の前なので api に直接 `POST /api/grammar-progress/sections/:key/answers`・`complete` を送る。手順は PR に書く）、戻し方は `pnpm --filter api db:seed` のやり直し。

| シナリオ | ユーザーとデータ | 手順 | 期待 |
| --- | --- | --- | --- |
| 正常（初めて） | bob、文法の記録なし | `/grammar` | 「最初の章」「第 1 章から始める」、8 枚のカードが全部未着手（0 / 4）。ナビの「文法」が今いる項目 |
| 正常（途中） | alice、第 6 章の 6-1 を完了・6-2 を 1 問答えた | `/grammar` | 「続きから 6-2 …」、第 6 章のカードが途中・1 / 4 |
| 絞り込み | 同上 | 「途中」を押す → 戻るボタン → 再読み込み | 第 6 章だけ、URL が `?state=in_progress`、再読み込みでも途中だけ。戻るで全部に戻る。ネットワークにページの取り直しが無い |
| 空（0 件） | bob | `/grammar?state=completed` | ルミの think と「絞り込みを解除する」。押すと全部 |
| 章のトップ（4 つの主要ボタン） | alice、章ごとに記録を変える | `/grammar/sentence-core` ほか | 未着手「始める」、途中「続きから 1-2」、全部完了でテスト未受験「章末テストを受ける」、テスト済み「もう一度読む」（テストの記録は step10 の後に確かめ、それまでは未受験だけ） |
| 境界（存在しない章） | alice | `/grammar/unknown`・`/grammar/Passive-Voice` | 404 |
| 境界（下書きを隠す） | api を `GRAMMAR_SHOW_DRAFTS=false` | `/grammar` | 公開した章が無ければ章が 0 の表示（「公開している章はまだありません」）。部の見出しも出ない |
| PRO の札 | ― | `/mock/grammar-chapters` | 4 つの状態のカード。PRO の札と「解説は読めます。問題は Pro」 |
| ナビ | alice、375px・768px・1280px | 各幅でナビを見る | 5 項目。375px の下のタブが 5 列で折り返さない。768px はアイコンだけ |
| エラー | api を止める | `/grammar` | `error.tsx` |
| 読み込み中 | api に開発用の遅延 | `/grammar` | 骨組みが出てずれない |

- 「公開している章はまだありません」の空の状態（目次の章が 0）は、ルミの `idle` と文だけ（主要ボタンは無し）。`GrammarChapterList` の 0 件（絞り込みの結果）とは別に、ページで分ける

### スクリーンショットと比較表

- `docs/screenshots/web-grammar-chapters/`：一覧（初めて・途中・絞り込み 0 件、1280px と 375px）、章のトップ（未着手・途中、1280px と 375px）、`/mock/grammar-chapters`、ナビの before / after（375px と 1280px）
- C-2「一覧（文法の章の一覧）」の比較表（参考：HTB Academy のモジュールの一覧の公開ページと `analysis/hack-the-box.md` の「一覧画面」）：

| 観点 | 参考 | tech-english | 判定の見込み |
| --- | --- | --- | --- |
| ★ 難易度が色と文字の両方で一目で分かる | 色の札（Fundamental / Easy …） | レベルの札（色・文字・棒） | 同等 |
| ★ 1 枚で所要時間・自分の進み具合・タグが分かる | セクションの数と札 2 つ（所要時間は紹介ページ） | 所要時間・節の数（読む / 解く）・進み具合のバーと「2 / 4 節」・状態・よく出る場面の札 | 上回る |
| ★ 絞り込みと並べ替えが速く（再読み込みなし）、URL に残る | ログイン前は絞り込み無し。ログイン後は State など | 状態の絞り込み（手元・URL）。並べ替えは学ぶ順に意味があるので作らない（分析の提言） | 同等（並べ替えを作らない理由を書く） |
| 0 件のときに解除の導線 | ― | ルミと「絞り込みを解除する」 | 上回る |
| 件数の表示 | ― | 「全 8 章、節 32」「3 章」 | 上回る |
| Pro の鍵が見え、押すと何が開くか分かる | Tier の札 | 「PRO」と「解説は読めます。問題は Pro」（押したときの案内は M5-4） | 同等 |

- HTB との距離：HTB Academy の一覧と同じ大きさで並べ、カードの上半分（HTB は 3D の絵）が番号の扉であること、Easy の札が黄緑でないことを示す

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 未着手・途中・完了・鍵（PRO）の 4 つの状態のカード（ロードマップ） | スクリーンショット（鍵は `/mock/grammar-chapters`） |
| HTB Academy のモジュールの一覧との比較表（ロードマップ） | PR の比較表 |
| ★ ナビの 4 番目に「文法」、375px・768px・1280px で全ページから 1 回の操作で行ける（要件の完成の定義 #1） | D3 |
| ★ 状態の絞り込みが再読み込みなしで効き、URL に残り、戻るボタンで戻る | D3 とネットワークの記録 |
| ★ 章のトップの主要ボタンが 1 つで、状態ごとに行き先が正しい（C1） | D3 とテスト |
| ★ 状態が色と文字の両方で分かる（C6） | スクリーンショット |
| ★ 空（初めて・0 件・章が 0）・読み込み中・エラーの画面（B4） | D3 |
| ★ 章の状態・「続きから」の純関数の全部の分岐にテスト（E6） | テストの名前 |

## 次の step での利用

- **step5（M3-5）**：`grammarProgressApi.getSection` で節の状態を取り、`GrammarToc` に完了の ✓・途中・進み具合のバー（`summarizeGrammarChapterProgress`）を足す。完了の区画の「次の節へ」「章末テストへ」に `resolveAdjacentGrammarPages` を使う
- **step6（M3-6）**：`GrammarTestCard` の「章末テストへ」の行き先（`/grammar/{章}/test`）を作る。結果の後に章のトップの最高点・合格が出る
- **step8（M3-8）**：ログインしていないときは `grammarProgressApi.get` を呼ばず、`completedSectionCount: null`・絞り込みと「続きから」を出さない・主要ボタンを「読み始める」にする。`metadata` に説明と canonical を足す
- **M5-4**：Free の人の Pro の章に鍵（押したときの案内）を足す。`GrammarChapterCardValue` に `isLocked` を足す
- **M7-3**：章のカードの挿絵が届いたら扉を差し替える（README の未決 14）
