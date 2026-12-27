# 文法の解説書（教材の package・中身の API・記録と採点・解説書の画面・パスの文法のユニット）

ロードマップの M3「文法」の設計。技術文書を読むための文法を、教科書のような解説書（部 → 章 → 節 → 章末テスト）として自前で作り、HTB Academy のモジュールの画面のように「左の目次 + 本文 + 節の末尾の確認問題 + 完了して次へ」で読ませる。教材の正本はリポジトリの Markdown + YAML の新しい package `@repo/grammar-content` に置き、採点は api で行う（D5）。解説はログインしなくても全章読め、確認問題と進捗の記録はログインの後（O3）。ホームのボードは文法の章の 1 本道にする（1 ユニット = 1 章。O16・`relaunch/decisions.md` の D68）。読解と単語のマスは並べず、M2 の「準備運動」のユニットは M2-2r で無くした（D70）。

教材は Claude が下書きし、オーナーが確かめてから載せる（O2）。基礎編 8 章の下書きは `docs/kentakki416/relaunch/content/grammar/` にあり、M3-1 で作る package に取り込み、章ごとにオーナーの確認を経て公開する。

このドキュメントは **仕様（What）** と **設計（How）** を分けて記述する：

- **仕様**：ユーザーから見える挙動・ルール・データの意味
- **設計**：実装にあたっての技術的な選択と制約

## 関連 spec

- [`../../relaunch/director/roadmap.md`](../../relaunch/director/roadmap.md) — M3 の各 step の目的・範囲・完了条件の正本。この spec の step はここの ID（M3-N）に対応する。M3-9・M3-10・M3-11 と教材の M3-C0 はこの spec で足す案（[未決 1](#未決事項)）
- [`../../relaunch/decisions.md`](../../relaunch/decisions.md) — O2（教材は Claude の下書きをオーナーが確かめる）・O3（解説書はログインなしで全章公開、確認問題と進捗はログイン後）・D5（教材の正本は Markdown + YAML の package、採点は api）・D4（パスの背骨は文法の章）・D7・D21（C11 は main より下がらない）・D23 (1)（M3-5 の 4 択の部品を読解にも使う）・D25（ログインの後に元の画面へ戻る）・D26（`defineClassNames`・`outline-none` を使わない）・D28（送信中のボタンの文字のコントラスト）・D30（XP は記録から毎回数える。日付を SQL に Date で渡さない）・D34 (3)（`rewards.path` は埋まったマスの配列。(1)(2) は O16 で改めた）・D35（この設計書の未決事項の決定）・O16 と D68〜D71（ボードは文法の 1 本道、読解と単語はボードを動かさない、M3-7 を M3-7a・M3-7b に分けた）。オーナーの Q7（無料の範囲）・Q11（教材の量）・Q16（例文の英語の確かめ方）は番号で参照するだけ
- [`../../relaunch/director/product-requirements.md`](../../relaunch/director/product-requirements.md) — 文法の画面・確認問題・章末テスト・ログインなしで開けるページ・マスの種類と完了の条件の要件の正本
- [`../../relaunch/engineering/grammar-content-design.md`](../../relaunch/engineering/grammar-content-design.md) — 教材の持ち方・設問の 3 形式・採点・`grammar_section_progress` テーブルと `grammar_activities` テーブルの技術設計の案。この spec で変えたところは [資料の食い違い](#資料の食い違いと採ったもの)
- [`../../relaunch/content/grammar/README.md`](../../relaunch/content/grammar/README.md) — 基礎編 8 章の下書き・下書きの決まり・設計書の形に足した項目（`kind`・`minutes`・`mistake_ja`・`goals_ja`・構文図の役割）。`review-notes.md` はオーナーに見てほしい箇所
- [`../../relaunch/analysis/recommendations.md`](../../relaunch/analysis/recommendations.md) — 解説書の画面の構成（章の一覧・章のトップ・節のページ）、読む節と解く節、間違えた問題の解き直し、所要時間の提言
- [`../../relaunch/analysis/hack-the-box.md`](../../relaunch/analysis/hack-the-box.md) — HTB Academy のモジュールの一覧・紹介ページ・本文の作り（比較の相手）
- [`../../relaunch/design/screens.md`](../../relaunch/design/screens.md) — 解説書の見た目の方針（紙の頁・目次・確認問題のカード）の正本
- [`../../relaunch/design/design-system.md`](../../relaunch/design/design-system.md) — トークン・部品の見た目・**HTB との距離の取り方**の正本。この spec は値を写さず参照する
- [`../../relaunch/director/quality-gate.md`](../../relaunch/director/quality-gate.md) — PR をマージする基準。とくに C-2 の「一覧」「解説」「練習」「結果・完了」と G（教材の PR）
- [`../../relaunch/ads/pricing-and-plans.md`](../../relaunch/ads/pricing-and-plans.md) — 文法の解説（全章 Free）と問題（基礎編が Free）の境界。値は Q7 で決まるまで仮
- [`../../relaunch/engineering/risks.md`](../../relaunch/engineering/risks.md) — P1（ログインなしのページが api のレート制限を分け合う）・C2・C3（教材の量と誤り）
- [`../learning-path/README.md`](../learning-path/README.md) — XP（`XP_RULES`）・学習パスの規則（`resolvePathProgress`）・`getLearningActivityRewards`・`rewards`・救済の正本（`recordLearningActivity` は M2-2r で消えた。D79 (1)）。この spec は文法の活動と、カタログから組む文法のユニットを足す（マスのキーの約束「文法の節のマスのキーは節のキーと同じ」。準備運動のユニットは O16 で無くした〈M2-2r〉）
- [`../design-foundation/README.md`](../design-foundation/README.md) — 共通の部品（`components/ui/`）・ナビ（M1-5。文法の項目は M3-3 で足す）・ルミ（`Lumi`）
- [`../learning-record/README.md`](../learning-record/README.md) — 学習した日・連続学習日数・学習時間の定義の正本。文法の活動を 3 つめの元として足す
- **この spec が正本のもの**：`@repo/grammar-content`（教材のファイルの形・検査の決まり・本文の記法）、`grammar_section_progress` テーブル・`grammar_activities` テーブル、`@repo/domain` の文法の値の集合（`GRAMMAR_*`）と採点・節の完了の規則、`GET /api/grammar*`・`/api/grammar-progress*` の API、文法のユニットの定義（`GRAMMAR_PATH_UNITS`）、解説書の画面（`/grammar` 以下）

## 目次

- [仕様](#仕様)
  - [この機能で変わること](#この機能で変わること)
  - [解説書の構造](#解説書の構造)
  - [読む節と解く節](#読む節と解く節)
  - [確認問題](#確認問題)
  - [節の完了](#節の完了)
  - [章末テスト](#章末テスト)
  - [ログインなしで読める範囲](#ログインなしで読める範囲)
  - [XP・学習記録・連続日数](#xp学習記録連続日数)
  - [パスの文法のユニット](#パスの文法のユニット)
  - [無料と Pro](#無料と-pro)
  - [教材の作り方と公開の流れ](#教材の作り方と公開の流れ)
- [設計](#設計)
  - [step と ID の対応](#step-と-id-の対応)
  - [依存と並行](#依存と並行)
  - [2 名の分担と migration の順番](#2-名の分担と-migration-の順番)
  - [ぶつかりやすい場所と約束](#ぶつかりやすい場所と約束)
  - [教材の package](#教材の-package)
  - [本文のブロック](#本文のブロック)
  - [下書きの出し分け](#下書きの出し分け)
  - [中身の API とキャッシュ（レート制限と SEO）](#中身の-api-とキャッシュレート制限と-seo)
  - [採点](#採点)
  - [記録の持ち方](#記録の持ち方)
  - [節の完了の判定](#節の完了の判定)
  - [学習を 1 つ終えたときの処理に文法を足す](#学習を-1-つ終えたときの処理に文法を足す)
  - [XP の数え方](#xp-の数え方)
  - [パスに文法のユニットを足す](#パスに文法のユニットを足す)
  - [web の作り](#web-の作り)
  - [テスト](#テスト)
  - [資料の食い違いと、この設計で採ったもの](#資料の食い違いと採ったもの)
  - [M3 で作らないもの](#m3-で作らないもの)
- [必要な画面](#必要な画面)
- [必要な API](#必要な-api)
- [必要な DB 設計](#必要な-db-設計)
- [フロー図](#フロー図)
- [未決事項](#未決事項)
- [実装ステップ](#実装ステップ)

---

## 仕様

### この機能で変わること

| step | ユーザーから見える変化 |
| --- | --- |
| M3-1 | 見た目は変わらない。教材をリポジトリに書くと、形の誤り（正解が選択肢に無い・キーの重複・使えない記法など）が CI で落ちるようになる。見本の章（受動態）が下書きで入る |
| M3-9 | 見た目は変わらない。api が解説書の目次・節の本文・章末テストの問題（正解を除く）を、ログインなしで返すようになる |
| M3-2 | 見た目は変わらない。api が確認問題の答えを採点し、節の完了・自分の進み具合を記録する。文法を学んだ日が学習カレンダー・連続日数に、時間が学習時間に、節の完了が XP に入る |
| M3-10 | 見た目は変わらない。api が章末テストをまとめて採点し、最高点と合格の印・XP を記録する |
| M3-4 | `/grammar/{章}/{節}` で節の解説を読める（左の目次・紙の頁の本文・例文のカード・構文図・前後の節） |
| M3-3 | ナビに「文法」が出る。`/grammar` に章の一覧、`/grammar/{章}` に章のトップ（身に付くこと・節の目次・章末テストの入口） |
| M3-5 | 節の末尾で確認問題を 1 問ずつ解き、答えるとすぐ正誤と解説が出る。間違えた問題をもう一度解いてから「この節を完了する」で完了し、+XP とルミの反応が出る。目次に完了の印が付く |
| M3-11 | 読解の解答の選択肢が、文法の確認問題と同じ 4 択の部品（既定の枠と厚み）になる |
| M3-6 | `/grammar/{章}/test` で章末テストを解き、最後にまとめて正答率・合格の印・間違えた問題の解説が出る |
| M3-7a | 見た目は変わらない。api の学習パス（`GET /api/path`）が、文法の章のユニット（1 ユニット = 1 章。読む節 → 解く節 → 章末テスト）を返す。ボードの画面は M2-5 |
| M3-7b | 現在地の節を完了する・章末テストを採点すると、ボードのマスが埋まり、完了の区画に「マスを 1 つ進めました」と「ボードに戻る」が出る。棚で先に終えていた節のマスも、現在地に来た後の文法の活動で続けて埋まる |
| M3-8 | ログインしていなくても `/grammar` 以下を読める。確認問題の場所に「ログインして解く」、ログインの後は元の節に戻る。検索エンジン向けのタイトル・説明・サイトマップ |
| M3-C0 / M3-C1〜C8 | 基礎編の残り 7 章が下書きで入り（本番には出ない）、オーナーが確かめた章から 1 章ずつ公開される |

### 解説書の構造

```mermaid
flowchart TD
    book["解説書"] --> part["部（基礎編 など）<br/>レベル：基礎 / 中級"]
    part --> ch["章（例：第 6 章 受動態）<br/>1 行の説明・この章で身に付くこと・必要なプラン"]
    ch --> s1["節 6-1（読む節）<br/>本文・例文・構文図・確認問題 3〜4 問"]
    ch --> s2["節 6-2・6-3（読む節）"]
    ch --> s4["節 6-4（解く節）<br/>短い説明・確認問題 5 問"]
    ch --> test["章末テスト<br/>章の全体から 8〜10 問"]
```

| 単位 | 見えるもの | 決まり |
| --- | --- | --- |
| 部 | 名前（「基礎編：文の骨組みとドキュメントの決まった形」）、レベル（基礎 / 中級） | 目次の案は 27 章・5 部（O2）。M3 で書くのは第 1 部（基礎編）の 8 章 |
| 章 | 番号（全体の通し番号）、名前、1 行の説明、この章で身に付くこと（3〜6 個）、節の数（読む N・解く N）、所要時間の合計、章末テストの問題の数 | 1 章は 3〜5 節。基礎編は 4 節（読む 3・解く 1） |
| 節 | 番号（「6-1」）、読む節 / 解く節の印、名前、要約、所要時間（分）、本文、確認問題 | 1 節の所要時間は 3〜15 分（本文と確認問題を合わせて） |
| 章末テスト | 名前、所要時間、問題の数、自分の最高点と合格の印 | 8〜10 問。合格は正答 70% 以上 |
| 例文 | 英文（学ぶ文法の部分に蛍光ペンの印）、和訳、出どころの札（「API リファレンス」「エラーメッセージ」など 12 種類）、場面の説明、コード（コードのコメントの文） | 例文は自作。実在の製品の文書・メッセージを写さない |
| 構文図 | 文を区切り、区切りごとに役割の札（主語 S・動詞 V・目的語 O・補語 C・修飾 M など）と日本語のラベル、図の説明 | 役割は決まった一覧（18 種類）から選ぶ |

- **キーは一度公開したら変えない**（節のキー `passive-voice.basics`、章末テストのキー `passive-voice.test`）。進捗の記録と学習パスのマスがキーで引くため。名前と本文は変えてよい
- URL は `/grammar/{章のキー}`・`/grammar/{章のキー}/{節の名前}`（節のキーの `.` の後ろ）・`/grammar/{章のキー}/test`。節の名前に `test` は使えない

### 読む節と解く節

分析の提言（HTB Academy の理論 / 演習の印）に合わせ、節を 2 種類に分けて目次・章のトップ・ボードで印を変える。

| 種類 | 中身 | 印 | 所要時間の目安（下書き） |
| --- | --- | --- | --- |
| 読む節（`read`） | 新しい文法の説明・例文・構文図。最後に確認問題 3〜4 問 | 本の印と「読む」 | 9〜10 分 |
| 解く節（`practice`） | 章の内容をまとめて使う練習。短い説明と確認問題 5 問 | 鉛筆の印と「解く」 | 10 分 |

読む節の所要時間が提言（3〜5 分）より長いことは [未決 3](#未決事項)。

### 確認問題

| 形式 | 画面 | 答え方 | 採点 |
| --- | --- | --- | --- |
| 4 択（`choice`） | 文に空所 `____` があれば空所つきで、無ければ文をそのまま出し、問い（`prompt_ja`）を見出しにする。選択肢 4 つ | 押す、または `1`〜`4` のキー | 選んだ番号が正解と一致 |
| 並べ替え（`reorder`） | 和文の問いと、ばらばらの語のチップ | チップを押して下の欄に順に並べる。欄のチップを押すと戻る。キーボードは `Tab` でチップへ、`Enter` で置く / 戻す、`Backspace` で最後を戻す | 並べた語をつないだ文が、正解の並びのどれかと一致 |
| 穴埋め（`fill_blank`） | 文の空所が入力欄になる | 入力して `Enter` | 全角の英数字・記号（NFKC）・`−`（U+2212）と `-`・前後と連続の空白・大文字小文字・`’` と `'`・全角の空白・末尾のピリオドをならして、正解の候補のどれかと一致 |

- **1 問ずつ答え、答えたらすぐ正誤と解説を出す**（要件の判断の記録 #5）。下から出る帯に「正解」/「もう一度見てみましょう」、正しい答え、解説（なぜ正解か・なぜほかが違うか）、間違えたときはよくある間違い（`mistake_ja`）。正誤は色と印（✓ / ✕）の両方で示す（C6）
- 確認問題のカードの上に「n / N」と進み具合のバー
- 例文と同じく、問いにも出どころの札（「PR のレビュー」など）と場面の説明を出す
- 4 択の選択肢は、英語なら英文の書体（Literata）、日本語（「この文の意味として正しいもの」の和文）なら UI の書体で出す
- ヒント（`hint_ja`）がある問題は「ヒント」のボタンで、答えを明かさずに本文のどこを見るかを出す（[未決 8](#未決事項)。下書きにはまだ無い）
- 確認問題に答えている間は、ルミ・XP の数・広告を出さない（B8）。答えた分はその場で記録され、途中で閉じても残る
- **正解はブラウザに先に渡さない**。答えを送った後の返事で、正しい答えと解説を受け取る

### 節の完了

```mermaid
stateDiagram-v2
  state "未着手" as NotStarted
  state "途中" as InProgress
  state "解き直し" as Retry
  state "完了できる" as Ready
  state "完了" as Done
  [*] --> NotStarted
  NotStarted --> InProgress: 1 問目に答えた
  InProgress --> InProgress: 次の問題に答えた
  InProgress --> Retry: 全部に 1 回答え、間違えた問題がある
  InProgress --> Ready: 全部に 1 回答え、全問正解
  Retry --> Ready: 間違えた問題にもう 1 回ずつ答えた（正誤は問わない）
  Ready --> Done: 「この節を完了する」を押した
  Done --> Done: もう一度解いても完了のまま
```

- **節の完了 = 確認問題の全部に 1 回以上答え、1 回目に間違えた問題にもう 1 回ずつ答えたうえで、「この節を完了する」を押す**（分析の提言の「間違えた問題を最後に 1 回解き直させてから完了」。2 回目も間違えたら解説を出して完了にする。止めない）
- 解き直しでは、間違えた問題だけをもう一度出す（「解き直し 1 / 2」）
- 「この節を完了する」は、条件を満たすまで押せない見た目にし、押せない理由を 1 行で出す（「あと 2 問答えると完了できます」「間違えた 1 問をもう一度解くと完了できます」）
- 完了すると、節の末尾に完了の区画が出る：得た XP と内訳（節の完了 +5、1 回目の正解 1 問につき +2）、ルミの反応、「マスを 1 つ進めました」（パスのマスが埋まったとき）、その日の最初の学習なら「連続 N 日目」。主要ボタンは、パスのマスが埋まったら「ボードに戻る」、埋まらなかったら「次の節へ」（章の最後の節なら「章末テストへ」）
- 完了した節をもう一度開くと、答えた問題と結果が並び、もう一度解ける（復習）。XP は最初の完了の分だけ
- 目次・章のトップの印は、完了 ✓、途中（答えたが完了していない）、未着手の 3 つ

### 章末テスト

| 項目 | 仕様 |
| --- | --- |
| 出題 | 章末テストの問題（8〜10 問。章の全節の内容から）を順に出す |
| 答え方 | 1 問ずつ答える。テストの間は正誤を出さない。前の問題に戻って答えを変えられる。全問に答えると「採点する」 |
| 結果 | 正答数と正答率、合格（70% 以上）の印、問題ごとの正誤（✓ / ✕）、間違えた問題の正しい答え・解説・よくある間違い。正解した問題の解説も開ける |
| 完了 | 全問に答えて採点したら完了（正誤は問わない。パスの章末テストのマスもこれで埋まる）。合格の印は別に付く |
| 受け直し | 何度でも受けられる。章のトップには最高点と合格の印（「合格」は、採点の結果ではその回の正答率、章のトップ・一覧では最高点で決める） |
| XP | 初めての採点で +10、最高点を更新したら更新した正解 1 問につき +2 |
| 集中 | テストの画面はナビを出さない（解答の画面と同じ専用の上部バー）。ルミ・XP・広告は結果でだけ |

### ログインなしで読める範囲

O3 のとおり、**解説は全章ログインなしで読める**。確認問題と進捗の記録はログインの後。

| 画面 | ログインしていないとき |
| --- | --- |
| 章の一覧・章のトップ | すべて出す。自分の進み具合・最高点の代わりに「ログインすると進み具合が残ります」 |
| 節 | 本文・例文・構文図・前後の節はすべて出す。確認問題の区画には 1 問目の問いだけを見本として出し（選択肢は押せない）、「ログインして確認問題を解く」 |
| 章末テスト | 問題の数・所要時間と「ログインして章末テストを受ける」 |
| ナビ | ロゴ・「文法」・「ログイン」だけの上のバー |

- ログインの後は、ログインを押した節（確認問題の区画）に戻る（D25 の `redirect`）
- 検索エンジンに、節ごとのタイトル（節の名前・章の名前）と説明（節の要約）を出す。サイトマップに全章・全節の URL を載せる
- ログインしていない人の行動は記録しない（行動イベントは認証が要る。広告チームの要求の匿名の計測は対象外）

### XP・学習記録・連続日数

| 活動 | XP | 学習した日 | 学習時間 |
| --- | --- | --- | --- |
| 確認問題に 1 問答えた | なし | 数える | 答えるまでの秒数（本文を読んでいた時間を含む） |
| 節を完了した（初めて） | 5 + 1 回目に正解した問題 1 つにつき 2 | 数える | 完了を押すまでの秒数 |
| 節をもう一度完了した | なし | 数える | 数える |
| 章末テストを採点した | 初めて 10 + 最高点を更新した正解 1 問につき 2 | 数える | テストの秒数 |

- XP の値は `XP_RULES` の 1 か所に置き、公開の前に直す（learning-path と同じ）
- 文法を学んだ日も、学習カレンダー・連続学習日数・救済（M2-9）に数える（ロードマップの M3-2 の完了条件）
- 週の目標の「問題数」には文法を数えない。学習時間には入る（[未決 5](#未決事項)）
- ログインしていない人が読んだ時間は記録しない

### パスの文法のユニット

ホームのボードは文法の章の 1 本道（O16・D68）。1 ユニット = 文法の 1 章で、マスは本の順に、読む節 → 解く節 → 章末テスト（ユニットの最後。報酬のマス）。読解と単語のマスは並べない（読解は読解の一覧から記事を自分で選び、単語は「今日の記録」の今日の単語の復習の行と単語帳のトップから。D68）。M2 の「準備運動」のユニットは M2-2r で無くした（D70）。

| 順 | マス | 例（受動態） | 所要時間 |
| --- | --- | --- | --- |
| 1 | 文法の節（読む） | 受動態の基本 | 節の `minutes` |
| 2 | 文法の節（読む） | 時制と助動詞の付いた受動態 | 同上 |
| 3 | 文法の節（読む） | by の有無と、受動態の決まった言い回し | 同上 |
| 4 | 文法の節（解く） | 練習 | 同上 |
| 5 | 文法の章末テスト（ユニットの最後。報酬のマスで、閉じた蛍籠が置いてある） | 章末テスト：受動態 | テストの `minutes` |

- ボードに出す章は、公開した章を本の順で **第 1 章から続く分だけ**（途中の章が下書きなら、その後ろは出さない。後から公開したときに差し込みにならないため）。公開した章を下書きに戻さない。ローカルは下書きの章も出る（M3-7a）
- 新しいユーザーは第 1 章の 1 つめの節（文法 1-1）から始まる
- 文法の節のマスは「現在地のときにその節を完了する」、章末テストのマスは「現在地のときに章末テストを採点する（正誤は問わない）」で埋まる（M3-7b）。確認問題の答え・読解の提出・単語帳の答えではボードを動かさない（D69 (4)）
- 棚（`/grammar`）からは順番に関係なく節を読み、確認問題も解ける（O3・O16）。棚で先に終えた節・章末テストのマスは、未到達のうちは埋まらず、そのマスが現在地に来た後の文法の活動（節の完了・章末テストの採点）で、同じ時刻に続けて埋まる（D70）
- ユニットの見出しに章の名前と「文法ガイド」（章のトップへ。M2-5 と M3-3 のうち後からマージする方が足す）
- 公開の後は、公開した章の節を足す・消す・並べ替えない（終えた人のユニットの完了と XP が変わるため。M3-7a のテストで止める）。名前・説明・所要時間の変更はよい
- 1 ユニットは約 50 分（基礎編。[未決 13](#未決事項)）

### 無料と Pro

- 解説（読む）は全章 Free（pricing-and-plans、O3）
- 問題（確認問題と章末テスト）は基礎編の章が Free、第 2 部以降は Pro（章の `required_plan`。値は Q7 で決まるまで仮）。M3 で書くのは基礎編だけなので、M3 の間は鍵が出ない。Pro の章の鍵（`grammar_chapter_locked`）と案内は M5-4（[未決 9](#未決事項)）
- 鍵の章も一覧とボードに全部出す（先を見せる）

### 教材の作り方と公開の流れ

O2 のとおり、**Claude が下書きし、オーナーが確かめてから載せる**。教材の PR は品質ゲートの G の対象。

```mermaid
flowchart LR
    draft["Claude が章を下書き<br/>（status: draft）"] --> import["教材の PR：下書きの取り込み<br/>M3-C0（本番には出ない）"]
    import --> local["オーナーがローカルの画面で読む<br/>確認問題を先に自分で解く"]
    local --> fix["気になった所・review-notes の<br/>「見てほしい箇所」の判断を PR に"]
    fix --> second["別のモデルで英文を見直し<br/>結果をオーナーが判断"]
    second --> publish["教材の PR：章の公開<br/>M3-C1〜C8（status: published）"]
    publish --> prod["本番の解説書とボードに出る"]
```

| PR | 中身 | 品質ゲート |
| --- | --- | --- |
| M3-1（コード） | package と見本の章（受動態、下書き） | A〜F（コード）と G1 |
| M3-C0 下書きの取り込み | 残り 7 章を `status: draft` のまま package に入れる。中身は変えない | A・F10・G1・G4（写していないことは下書きの決まりと review-notes で確かめた旨）。下書きは本番に出ないので、G2・G3・G5〜G9 は公開の PR で見る |
| M3-C1〜C8 章の公開（1 章 = 1 PR、第 1 章から順に） | オーナーの確認で直した所、review-notes の「見てほしい箇所」への判断、ヒント（[未決 8](#未決事項)）、章のすべての節と章末テストを `published` に | G1〜G9 すべて。G2 はオーナーが全問を解いた記録、G3 はオーナーの判断と別のモデルの見直しの結果、G8 はオーナーが読んで解いた時間、G9 は公開の状態の画面のスクリーンショット |

- 下書きはローカル（api の `NODE_ENV` が production でない）では画面に出るので、オーナーは本番と同じ画面で確かめられる（G9）
- 章の公開の順番はパスの順（第 1 章から）。公開した章の分だけボードのユニットが増える
- 詳しい手順は [stepC](./tasks/stepC-content-grammar-chapters.md)

---

## 設計

### step と ID の対応

step のファイル名の番号は、ロードマップの `M3-N` の `N` にそろえる（design-foundation・learning-path と同じ）。教材の PR は `stepC`。

| ID | step | 題 | 列 | migration |
| --- | --- | --- | --- | --- |
| M3-1 | [step1-package-grammar-content](./tasks/step1-package-grammar-content.md) | 教材の package・形式・検証（`@repo/grammar-content`、domain の文法の値の集合、見本の章、書き方の手引き） | B | なし |
| M3-9 | [step9-api-grammar-content](./tasks/step9-api-grammar-content.md) | 中身を読む API（公開。目次・節・章末テストの問題、下書きの出し分け）（**ロードマップに足す案**） | B | なし |
| M3-2 | [step2-api-grammar-progress](./tasks/step2-api-grammar-progress.md) | 節の記録と採点の API（2 テーブルと `learning_path_completions` テーブルの `grammar_activity_id` カラム、答え・完了・進み具合、学習記録・XP・報酬） | B | **あり** |
| M3-10 | [step10-api-grammar-chapter-test](./tasks/step10-api-grammar-chapter-test.md) | 章末テストの採点と記録の API（**ロードマップに足す案**） | B | なし |
| M3-4 | [step4-web-grammar-section](./tasks/step4-web-grammar-section.md) | 節の解説の画面（読む。目次・紙の頁・例文・構文図・前後の節） | A | ― |
| M3-3 | [step3-web-grammar-chapters](./tasks/step3-web-grammar-chapters.md) | 章の一覧と章のトップ、ナビの「文法」 | A | ― |
| M3-5 | [step5-web-grammar-exercises](./tasks/step5-web-grammar-exercises.md) | 確認問題と節の完了（3 形式・解き直し・完了の区画・目次の完了の印） | A | ― |
| M3-11 | [step11-web-choice-option-reading](./tasks/step11-web-choice-option-reading.md) | 4 択の部品を読解の解答に使う（D23 (1)）（**ロードマップに足す案**） | A | ― |
| M3-6 | [step6-web-grammar-chapter-test](./tasks/step6-web-grammar-chapter-test.md) | 章末テストの画面 | A | ― |
| M3-7a | [step7a-api-path-grammar-units](./tasks/step7a-api-path-grammar-units.md) | 学習パスを文法の章から組む（カタログの本の順・第 1 章から続く分だけ・`chapter_key`・`section_type`・公開した章の並びの固定のテスト） | B | なし |
| M3-7b | [step7b-api-path-grammar-activity](./tasks/step7b-api-path-grammar-activity.md) | 文法の活動でマスを埋める（節の完了・章末テストの採点、棚で先に終えたマスを続けて埋める、報酬のマスとユニットの完了の XP） | B | なし |
| M3-8 | [step8-web-grammar-public](./tasks/step8-web-grammar-public.md) | ログインなしで解説を読めるようにする（公開のパス・ログインしていないときのバー・ログインの案内・metadata・サイトマップ） | A | ― |
| M9-G12a | [step12-other-answers](./tasks/step12-other-answers.md) | 別解で正解したときは、その答えを正しい答えとして出し、ほかの答え方を添える（D270） | A・B | なし |
| M3-C0・M3-C1〜C8 | [stepC-content-grammar-chapters](./tasks/stepC-content-grammar-chapters.md) | 下書きの取り込みと、章ごとの公開（教材の PR） | 教材（Claude が作り、オーナーが確かめる） | ― |

### 依存と並行

```mermaid
flowchart LR
    subgraph pre["M1・M2（前提）"]
        m13["M1-3 部品"]
        m15["M1-5 ナビ"]
        m18["M1-8 ルミ"]
        m21["M2-1 XP"]
        m22["M2-2 パス<br/>migration"]
        m22r["M2-2r 読解と単語のマスを外す<br/>migration"]
        m23["M2-3 プラン<br/>migration"]
        m24["M2-4 XP の表示"]
        m25["M2-5 ボード"]
        m27["M2-7 結果"]
        m29["M2-9 救済<br/>migration"]
        d25["D25 redirect の PR"]
    end
    subgraph api["api / DB / package の列（B）"]
        m31["M3-1 package"]
        m39["M3-9 中身の API"]
        m32["M3-2 記録と採点<br/>migration"]
        m310["M3-10 章末テストの API"]
        m37a["M3-7a パスを章から組む"]
        m37b["M3-7b 文法でマスを埋める"]
    end
    subgraph web["web の列（A）"]
        m34["M3-4 節の画面"]
        m33["M3-3 章の一覧・トップ"]
        m35["M3-5 確認問題と完了"]
        m311["M3-11 4 択を読解に"]
        m36["M3-6 章末テスト"]
        m38["M3-8 ログインなし"]
    end
    subgraph content["教材"]
        c0["M3-C0 取り込み"]
        c18["M3-C1〜C8 章の公開"]
    end

    m23 --> m31 --> m39
    m39 --> m32
    m21 --> m32
    m22 --> m32
    m29 -. migration の順 .-> m32
    m22 --> m22r --> m37a
    m39 --> m37a
    m32 --> m310 --> m37b
    m37a --> m37b
    m37a --> m25
    m39 --> m34
    m13 --> m34
    m34 --> m33
    m32 --> m33
    m15 --> m33
    m33 --> m35
    m32 --> m35
    m24 --> m35
    m27 --> m35
    m18 --> m35
    m35 --> m311
    m35 --> m36
    m310 --> m36
    m35 --> m38
    m36 --> m38
    d25 --> m38
    m31 --> c0 --> c18
    m35 -. 画面で確かめる .-> c18
    m36 -. 画面で確かめる .-> c18
    c18 -. 本番でボードに出る .-> m37a
```

| ID | 依存 | 並行 | 担当の案 |
| --- | --- | --- | --- |
| M3-1 | M2-3（`PLANS`） | ✅ M2 の web の step・M2-8。migration なし | B |
| M3-9 | M3-1 | ✅ すべて。migration なし | B |
| M3-2 | M3-9（設問の中身）、M2-1（`XP_RULES`・`rewards`）、M2-2・M2-2r（`learning_path_completions` テーブル・`getLearningActivityRewards`）、M3-7a | △ migration（migration を作るほかの PR〈M2-9・M6-1〉と同時に開かない。M2-9 とはどちらが先でもよい。D82 (2) (a)） | B |
| M3-10 | M3-2 | ✅ web の列。migration なし（テーブルは M3-2 で作る） | B |
| M3-7a | M2-2r（読解と単語のマスを外した `GET /api/path`）、M3-9（カタログ） | ✅ web の列・M3-2。migration なし | B |
| M3-7b | M3-2（節の完了と `grammar_activity_id` カラム）、M3-10（章末テストの活動）、M3-7a | ✅ web の列。migration なし | B |
| M3-4 | M3-9、M1-3、M1-2（紙のトークン） | ✅ M3-2 と（列が違う） | A |
| M3-3 | M3-4（目次の純関数を共有）、M3-2（進み具合）、M1-5（ナビ） | ✅ M3-10 | A |
| M3-5 | M3-3、M3-2、M2-4（XP の内訳の名前）、M2-7（ルミの反応）、M1-8 | ❌ M3-6・M3-11・M3-8 の前に | A |
| M3-11 | M3-5（`ChoiceOption`） | ✅ M3-6 | A |
| M3-6 | M3-5、M3-10 | ✅ M3-11・M3-7b | A |
| M3-8 | M3-5（確認問題の区画）、M3-6（章末テストのページのログインしていないときの案内もこの step で足す）、D25（`redirect`） | ✅ M3-11・M3-7b | A |
| M3-C0 | M3-1 | ✅ すべて（教材だけ） | 教材（Claude） |
| M3-C1〜C8 | M3-C0。画面で確かめるために M3-5・M3-6 | ✅ 章ごとに並行してよいが、公開はパスの順 | 教材（Claude が作り、オーナーが確かめる） |

- ロードマップの M3-4 の依存（M3-1 だけ）は、web が package を読めないので M3-9 に置き換える
- ロードマップの M3-3 の依存（M3-1・M3-2・M1-3）はそのまま。M3-4 を先にする（M3-4 は M3-2 を待たずに作れる）
- M3-7a の「教材（基礎編の 1 章以上）」は、ローカルでは下書きが出るので要らない。本番のボードに出るのは、公開した章を第 1 章から続く分だけ
- O16 の後の api の列の順は M3-9 → M3-7a → M3-2 → M3-10 → M3-7b（ロードマップと引き継ぎが正）。ボード（M2-5）は M3-7a の後に着手する（D71 (1)）

### 2 名の分担と migration の順番

ロードマップの担当の列のとおり、A（web）と B（api / DB / package）に分ける。レビューは列をまたぐ。教材の PR は Claude（エンジニアのエージェント）が出し、オーナーが確かめ、統括がマージする。

| 波 | A（web） | B（api / DB / package） | 同時に開く PR の migration |
| --- | --- | --- | --- |
| 1 | （M2 の web） | M3-1（M2-3 のマージの後） | （M2-9 だけ） |
| 2 | （M2 の web） | M3-9 → M3-7a、M3-C0（教材。誰が出してもよい） | （M2-9 だけ） |
| 3 | M3-4 | M3-2（migration を作るほかの PR と同時に開かない） | M3-2 だけ（M2-9 と同時に開かない） |
| 4 | M3-3 | M3-10 | なし |
| 5 | M3-5 | M3-7b | なし（M6-1 は M3-2 のマージの後に開いてよい） |
| 6 | M3-6・M3-11 → M3-8 | （M4・M5 の列へ） | ― |
| 並行 | 教材：M3-C1〜C8（オーナーの確認が済んだ章から） | | |

- **migration を作る PR を同時に 2 つ開かない**（ロードマップの約束）。M2-9 と M3-2 はどちらが先でもよい（2 つの migration は別のテーブルを作り、ぶつかるのは `snapshot.json` だけ。D82 (2) (a)）。後からマージする方は main を取り込み、自分の migration を消して `pnpm --filter api db:generate --name=<名前>` で作り直す。M3-2 が先なら、救済の呼び出しと 2 つの Controller への救済の Repository の追加、`LearningActivity` の `grammar_answer` は M2-9 が足す
- M3-2 のテーブルは章末テストの列（`correct_count`・`exercise_count`、`kind = 'test'`）も最初から作る。M3-10 は migration を作らないので、ほかの migration の PR と並べてよい
- テストの DB は worktree ごとに分ける（D12）。api のテストは接続先の DB を全部 TRUNCATE する

### ぶつかりやすい場所と約束

ロードマップの「ぶつかりやすい場所と約束」に、この機能の分を足す。

| 場所 | ぶつかる step | 約束 |
| --- | --- | --- |
| `packages/features/grammar-content/content/**` | M3-1・M3-C0・M3-C1〜C8 | 章のディレクトリごとに 1 PR。`_book.yaml` に章を足す行だけがぶつかる（並べ直すだけ） |
| `packages/domain/src/const/grammar.ts`・`rules/grammar.ts`・`const/xp.ts`・`rules/xp.ts` | M3-1・M3-2・M3-10 | B が順番に足す。`XP_RULES`・`XP_BREAKDOWN_KINDS` はキーの順を守る |
| `packages/domain/src/types/learning-path.ts`・`rules/learning-path.ts`、`apps/api/src/lib/learning-path.ts` | M2-2r・M3-7a・M3-7b | B が順番に足す |
| `apps/api/src/service/learning-activity-service.ts` | M3-2・M3-10・M3-7b（と M2-8・M2-9） | `LearningActivity` に文法の 3 つを足す（M3-2 で 2 つ、M3-10 で 1 つ）。パスの事実への変換と、節の完了・章末テストの採点が呼ぶ `recordGrammarPathActivity`・`getGrammarPathActivityRewards` は M3-7b |
| `apps/api/src/repository/drizzle/learning-record-repository.ts` | M3-2・M3-10（と M6-4・M6-5） | 文法の元を足すだけ。既存のクエリの形を変えない |
| `apps/api/src/const/index.ts` の `PUBLIC_PATHS` | M3-9 | `/api/grammar` の 1 行だけ。`/api/grammar-progress` は足さない |
| `apps/web/src/proxy.ts` の `PUBLIC_PATHS` | M3-8 | `/grammar` の 1 行だけ |
| `apps/web/src/features/grammar/`・`components/features/grammar/` | M3-4・M3-3・M3-5・M3-6・M3-8 | A が順番に足す。目次の純関数（`grammar-toc.ts`）は M3-4 が作り、M3-3・M3-5 は関数を足すだけ |
| `NAV_ITEMS`（M1-5） | M3-3 | 4 番目に「文法」。下のタブは 5 列 |
| `AppShell`・`NavLinks`・`NavStatus`・`Wordmark`（M1-5） | M3-4 | 節のページでサイドバーをアイコンに畳むため、Client の `AppShellFrame` が `data-nav-compact` を付け、各部品に `lg:group-data-[nav-compact=true]/shell:` の変種を足すだけ。畳むかは純関数 `isCompactNavPath` の 1 か所で決める |
| `app/(with-nav)/layout.tsx`（M1-5） | M3-8 | ログインしていなければ `AppShell` の代わりに `GrammarPublicBar` を描く（async にする）。ログインしているときの描き方は変えない |
| `apps/web/src/app/globals.css` | M3-4（構文図の役割の色） | 役割の色のトークン（`role-*`）を名前の順に足すだけ |
| `components/ui/ChoiceOption.tsx` | M3-5（作る）・M3-11（読解に使う） | M3-5 が作り、M3-11 は使うだけ |
| `ChoiceExercise`・`ReorderExercise`・`FillBlankExercise`・`ExerciseFeedback`（M3-5） | M3-6 | 章末テストで答えを選び直せるよう 3 つの部品に `initialAnswer` を足し、`ExerciseFeedback` から結果の中身（`ExerciseResultDetails`）を切り出すだけ。節の確認問題の挙動は変えない |
| `PathUnitHeader`（M2-5） | M2-5・M3-3 | 「文法ガイド」のリンク（`/grammar/{chapter_key}`）を、後からマージする方が足すだけ（D71 (1)） |

### 教材の package

**`packages/features/grammar-content`（`@repo/grammar-content`）を新しく作る**（D5）。Markdown の解析と検査は build のときに済ませ、api は build の結果の JSON を読むだけにする（api の実行時に remark を動かさない）。置き場所は、ルートの `CLAUDE.md` の「置き場所の決め方」の 6（名前で呼べるひとまとまりの機能。使う app が api だけでも `packages/features/` に置く。D65）。

| パス | 中身 |
| --- | --- |
| `content/_book.yaml` | 部（キー・名前・レベル）と章の順 |
| `content/{章のキー}/_chapter.yaml` | 章の名前・1 行の説明・`required_plan`・`goals_ja`・節の順 |
| `content/{章のキー}/{番号}-{節の名前}.md` | 節。frontmatter に `key`・`title`・`summary`・`kind`・`minutes`・`status`・`examples`・`figures`・`exercises`、本文は決まった記法だけ |
| `content/{章のキー}/test.yaml` | 章末テスト（`key`・`title`・`minutes`・`status`・`exercises`） |
| `src/schema/` | Zod のスキーマ（値の集合は `@repo/domain` の `GRAMMAR_*` から作る） |
| `src/markdown/` | 本文 → ブロック（remark-parse・remark-gfm・remark-directive。frontmatter は正規表現で本文から切り分ける） |
| `src/builder/` | ファイルを読み、スキーマと横断の検査（キーの重複・順番・参照・正解の範囲など）を通し、カタログを作る（`build` という名前はルートの `.gitignore` と `.dockerignore` に当たるので使わない） |
| `scripts/build-catalog.ts` | build の入口。`dist/catalog.json` を書く。検査に落ちたら build が失敗する |
| `src/index.ts` | `loadGrammarCatalog()`（`dist/catalog.json` を読む）とカタログの型 |
| `test/` | 実際の教材の全部の検査、わざと壊した教材（`test/fixtures/`）で検査が落ちるテスト、記法の変換のテスト |
| `README.md` | 教材の書き方の手引き（ファイルの形・記法・決まり・下書きと公開・確かめるコマンド） |

- **下書きの `validate.py` の決まりをすべて package の検査に移す**（content README の「下書きの決まり」）。設計書の形に足した項目（`kind`・`minutes`・`mistake_ja`・`goals_ja`、章末テストの `title`・`status`、構文図の役割 18 種類）はスキーマに入れる（F4 の推奨どおり採る）
- さらに足す：部の `level`（`basic` / `intermediate`）、設問の任意の `hint_ja`、図の `kind: illustration`（`src`・`alt`・`width`・`height`。ファイルが `apps/web/public/grammar/illustrations/` にあり 150KB 以下か〈G7〉を検査する。M3 の教材には無い）、**章の中で `status` がそろう**（章ごとに公開するため）
- 「エラー」（build を落とす）と「注意」（出すだけ）を分ける。例文の `code` に英文がそのまま入っていない、は注意（validate.py と同じ）
- 実行時に要るのは `dist/`（`index.js` と `catalog.json`）だけ。remark・zod などは build のスクリプトだけが使うので `devDependencies` にし、package.json の `files` を `dist` にする。api の Docker イメージ（`pnpm deploy`）に `catalog.json` が入ることを M3-9 で確かめる
- `@repo/grammar-content` は api だけが使う。web は `@repo/api-schema` 以外を import できない（`frontend-boundary.js`）ので、正解を含むカタログがブラウザに届く道は無い
- 値の集合（設問の形式・出どころ・節の種類・状態・図の役割・レベル・メモの種類）は `@repo/domain` の `const/grammar.ts` を正本にする（DB の CHECK と `z.enum` も同じ定数から作る）

### 本文のブロック

本文の Markdown は、決まったブロックの JSON にして api が返し、web の部品で描く（`dangerouslySetInnerHTML` を使わない。今の `PassageReader` と同じ考え方）。例文と図は frontmatter から引いてブロックの中に入れて返す（web が参照を解かなくてよい）。

| 記法 | ブロック（`type`） | 中身 |
| --- | --- | --- |
| `##` / `###` | `heading` | `level`（2 / 3）、`text`、`anchor`（目次から飛ぶ・ヒントで指す） |
| 段落（`**強調**`・`` `コード` ``） | `paragraph` | `runs: [{ text, bold?, code? }]` |
| 箇条書き・番号付き | `list` | `ordered`、`items: runs[]` |
| 表（GFM） | `table` | `header: runs[]`、`rows: runs[][]` |
| コードブロック | `code` | `lang`、`text` |
| `::example{#id}` | `example` | `example: { id, source, context_ja, en_segments: [{ text, highlight }], ja, code }`（`[[...]]` を区切りにほどく） |
| `::figure{#id}` | `figure` | 構文図 `{ kind: "sentence_diagram", sentence, segments: [{ text, role, label_ja }], caption_ja }` か挿絵 `{ kind: "illustration", src, alt, width, height, caption_ja }` |
| `:::note{tone="tip"}` … `:::` | `note` | `tone`（`tip` / `pitfall`）、`blocks`（段落と箇条書き） |

- リンク・引用・斜体・HTML・画像の記法は検査で落とす（AI が書いても落とせる範囲に絞る）
- ブロックの型は `@repo/api-schema` の `grammar.ts` を正本にし、package のカタログの型はそれに構造で合わせる（package は api-schema に依存しない。api のマッパーで変換する）

### 下書きの出し分け

- 節と章末テストの `status` が `draft` なら、api は既定で返さない（目次からも消す）。章は「章の中の全部が `published`」のときだけ出る
- api の env `GRAMMAR_SHOW_DRAFTS`（任意。無ければ `NODE_ENV !== "production"`）が真なら下書きも返す。ローカルでは下書きが見え、オーナーは本番と同じ画面で確かめられる。**下書きをマージしても本番には出ない**
- 下書きの章に答えた記録はそのまま残る（公開しても記録はキーで引くので変わらない）

### 中身の API とキャッシュ（レート制限と SEO）

**中身（`/api/grammar`）と自分の進み（`/api/grammar-progress`）を分ける。** 中身は誰が見ても同じなので、web のサーバーでキャッシュする。

| 項目 | 設計 |
| --- | --- |
| api の公開パス | `PUBLIC_PATHS` に `/api/grammar` を足す。`isPathUnderPrefix` は「完全一致か `/` の区切りの下」で比べるので、`/api/grammar-progress` は公開にならない（書き込みは全部 `/api/grammar-progress` の下に置く） |
| web の取得 | 中身は token を付けない取得の関数（`libs/public-api-client.ts`、`server-only`）で、`fetch` の `next: { revalidate: 3600, tags: ["grammar-content"] }` にする。進みは今の `apiClient`（cookie の token） |
| レート制限（リスク P1） | ログインしていない人のページの表示は、キャッシュが切れたとき（1 時間に 1 回・ページごと）しか api を呼ばない。全員で 1 分 300 回を分け合う IP の枠をほぼ使わない。ログインしている人の進みの取得は token で数えられ、IP の枠を使わない |
| SEO | ページは cookie を読むので動的に描く（SSR）。検索エンジンには本文の入った HTML が返る。タイトル・説明は `generateMetadata`（同じキャッシュの取得を使う）、`app/sitemap.ts`・`app/robots.ts` を足す（M3-8）。`sitemap.ts` は `force-dynamic`（静的にすると `next build` が api を呼び、api に届かない build で落ちる）。proxy の matcher の除外に `txt`・`xml` を足す（足さないと `/robots.txt`・`/sitemap.xml` がログインへ飛ぶ） |
| 静的に作れるか | 中身だけなら作れるが、目次の完了の印と確認問題の状態を最初の HTML に入れる（後から出すと CLS とちらつき）ため、ページは動的のままにする。完全に静的にする（Cache Components / PPR で中身を静的な殻、進みを後から流す）のは、app 全体の設定を変えるので M3 ではしない。M7-0 で Lighthouse が届かなければ考える |
| 中身の更新 | api をデプロイしてから最大 1 時間、web に古い中身が残る。教材の更新は誤りの修正と章の公開だけなので許す |

### 採点

- 採点は `@repo/domain` の純粋関数 `gradeGrammarAnswer(exercise, answer)`。入力のならし `normalizeGrammarAnswerText` も同じ場所に置き、境界（全角の空白・末尾のピリオド・`’`）を単体テストで見る
- 4 択は番号、並べ替えは語をつないだ文字列の比較（同じ語が 2 つあっても順の比較で済む）、穴埋めはならした文字列が `accepted` のどれかと一致。答えの形式が設問と違う・並べ替えの語が設問の語の並べ替えでない・番号が範囲外は「不正解」ではなく 400
- 答えた時点の正誤を記録に固定する（後で正解を直しても過去の点は変えない。`attempt_answers` テーブルと同じ考え方）
- 自由記述の意味の採点（LLM での採点）はしない

### 記録の持ち方

**新しいテーブル 2 つ。** 節・設問の中身はテーブルにしない（package にある）。`section_key` カラム・`exercise_key` カラムは外部キーの無い文字列で、キーを変えない約束で整合を保つ。中身から消えた節の記録は表示で無視する（消さない）。

| テーブル | 1 行 | 何に使うか |
| --- | --- | --- |
| `grammar_activities` | 答え（`answer`）・節の完了を押した（`complete`）・章末テストの採点（`test`）の 1 件 | 学習した日（`study_date`）と学習時間（`active_seconds`）、冪等（`client_activity_id`）、節の完了の判定（1 回目の正誤・解き直し）、章末テストの最高点、XP の元、後の弱点の集計（出どころ別の正答率） |
| `grammar_section_progress` | ユーザー × 節（章末テストは `{章}.test`） | 一覧と目次の印（途中・完了）、完了の時刻と日付、XP の元（節の 1 回目の正解の数、章末テストの最高点）、完了させた活動の ID（報酬を求める） |

- 答えの最初の 1 件で `grammar_section_progress` の行を作る（途中）。完了したら `completed_*` カラムを埋める
- **答え・完了・採点は、users の行をロックしたトランザクションで直列にする**（単語帳の答えと同じ `lockUserForReview` の作り）。同じ節の答えが同時に届いても、1 回目の判定と完了が重ならない
- `client_activity_id` が同じ要求が 2 回届いたら、1 回目の記録から同じ返事を作る（E4）
- `active_seconds` カラムはクライアントの申告を 0〜`GRAMMAR_MAX_ACTIVITY_SECONDS`（1,800 秒）に切り詰める（400 にしない。単語帳と同じ）
- 両方のテーブルの `user_id` カラムは users へ CASCADE（アカウントの削除で消える）。`USER_OWNED_TABLES` と cascade のテストの期待に足す
- ClickHouse の CDC には足さない（分析が要るようになったら。learning-path と同じ）
- **`learning_path_completions` テーブル（M2-2）に `grammar_activity_id` カラムを足す**（NULL 可・外部キーなし・NULL でなければ一意）。文法の活動で埋めたマスを報酬（`rewards.path`）が引くため。M3-7b に migration を作らせないよう、M3-2 の migration で足す。読解・単語の参照のカラムと `learning_path_completions_activity_check` は M2-2r で外したので、作り直さない

### 節の完了の判定

`@repo/domain` の `resolveGrammarSectionCompletion({ exerciseKeys, answers })`（純粋関数）。

| 出力 | 決め方 |
| --- | --- |
| `unansweredExerciseKeys` | 今の中身の設問のうち、1 回も答えていないもの |
| `retryExerciseKeys` | 1 回目に間違え、まだ 2 回目を答えていないもの |
| `canComplete` | 上の 2 つが空 |
| `firstCorrectCount` | 1 回目に正解した設問の数（XP の元） |

- 答えの順は `id` の順（`created_at` はロックを取る前の now なので、同時に届くとロックの順と逆になりうる）。中身から消えた設問の答えは無視する。中身に足された設問は未回答になる（完了済みの節は完了のまま）
- `POST .../complete` は、条件を満たしていなければ 409（`details` 無し。web は押せない見た目にしているので競合のときだけ）。満たしていれば `complete` の活動を記録し、まだ完了していなければ `completed_*` を埋める。完了済みなら活動（学習時間）だけ記録して `is_first_completion: false`

### 学習を 1 つ終えたときの処理に文法を足す

learning-path の `learning-activity-service.ts` に文法の活動を足す。

| `LearningActivity` | いつ | トランザクションの中で呼ぶ処理 | `getLearningActivityRewards` | step |
| --- | --- | --- | --- | --- |
| `{ clientActivityId, kind: "grammar_answer" }` | 確認問題の答え | 救済（M2-9）だけ。パスは埋めない | 返さない（答えの返事に報酬を載せない。B8） | M3-2 |
| `{ clientActivityId, kind: "grammar_section_completion" }` | 節の完了 | 救済、パス（M3-7b。`recordGrammarPathActivity`） | XP（初めての完了だけ）・連続日数・埋まったマス（`getGrammarPathActivityRewards`） | M3-2（パスは M3-7b） |
| `{ clientActivityId, kind: "grammar_test_submission" }` | 章末テストの採点 | 救済、パス（M3-7b。同上） | XP・連続日数・埋まったマス・ユニットの完了 | M3-10（パスは M3-7b） |

- `recordLearningActivity` は M2-2r で呼び出しごと消えた（D79 (1)）。救済は M2-9 が、読解の提出・単語帳の答え・文法の活動の 3 つのトランザクションに共通の 1 つの処理として足す（D79 (3)）。M2-9 と M3-2・M3-10 のうち後から入る方が、文法の答え・節の完了・章末テストの採点のトランザクションに呼び出しを足す。M3-7b より前は、文法の活動でもマスは埋まらず、報酬の `path.completed_tiles` は空の配列
- 学習した日：`findStudyDates` に `grammar_activities` テーブルの `study_date` カラムを足す（答えだけの日も学習した日）
- その日の最初の学習か（`hasActivityBefore`）には、文法の `complete` と `test` の行だけを足し、`answer` の行は数えない。答えの返事は報酬を載せないので、答えを数えると、文法だけの日は節の完了の画面に「連続 N 日目」・救済・節目の知らせが出なくなるため。「その日の最初の学習か」は「その日の最初の、報酬を返す活動か」と読む（朝に答えだけをして夜に読解を提出すると、読解の結果に「連続 N 日目」が出る）
- 学習時間：`summarizeByDate`・`summarizeTotals` の `studySeconds` に `active_seconds` カラムの合計を足す
- 学習カレンダーの日の内訳（文法の節の数）と学習履歴への文法の行は M6-5

### XP の数え方

**保存しない。記録から毎回数える**（D4・D30）。

| 元 | 全期間 | 今週 |
| --- | --- | --- |
| 節の完了 | `grammar_section_progress` の節の行で `completed_at` が NULL でない数 × 5 + その行の `correct_count`（1 回目の正解の数）の合計 × 2 | `completed_study_date` カラムが今週の行だけ |
| 章末テスト | 採点したテストの数 × 10 + 各テストの最高点の合計 × 2 | 今週の採点ごとの「初めてなら 10 + 最高点の伸び × 2」の合計 |

- 章末テストの採点ごとの伸びは、同じ章の前の採点の最高点との差（負なら 0）。`grammar_activities` の `test` の行を `id` の順に並べて求める（1 ユーザーの採点は数十なので、Repository が行を返し domain の純粋関数が数える）
- 報酬（`rewards.xp`）は活動ごとに同じ規則で求める。節は `grammar_section_progress.completed_activity_id` がその活動の行のときだけ +5 と正解の分
- 重みは `XP_RULES.grammarSectionCompleted`・`XP_RULES.grammarTestCompleted`、内訳の種類は `grammar_section_completed`・`grammar_section_correct_answers`・`grammar_test_completed`・`grammar_test_correct_answers`

### パスに文法のユニットを足す

| 項目 | 設計 |
| --- | --- |
| 定義の持ち方 | パスの定義を持たない。api の `lib/learning-path.ts` の `buildLearningPathUnits(catalog)` が、`GrammarContentRepository.getCatalog()`（下書きの出し分け済み）の章を本の順に並べ、1 章を 1 ユニット（`key` = `chapterKey` = 章のキー）、節の順 + 章末テストをマスにする（M3-7a）。`GRAMMAR_PATH_UNITS` は作らない（カタログの節の並びを 2 か所に書かない。D70） |
| 見える章 | 章の `number`（M3-1 が振る本の通し番号）が、並べた位置 + 1 と合うあいだだけ（第 1 章から続く分）。公開した章が 0 なら `units: []`（M2-2r の空のパス。`is_completed: false`） |
| マスのキー | 節のキー（`passive-voice.basics`）と章末テストのキー（`passive-voice.test`）。learning-path の約束どおり |
| マスの中身 | 名前・所要時間はカタログから。節のマスは節の種類（domain の `sectionKind`、API の `target.section_type`）を持つ。ボードのアイコン（読む節・解く節）に使う |
| 並びのテスト | api のテストで、実際の教材の公開した章のマスのキーの並びを期待値に固定する（M3-7a。章を公開する教材の PR で期待値の後ろに行を足し、既存の行は変えない） |
| 埋め方 | `PathActivityFacts` は `grammar_section_completion`（`sectionKey`）と `grammar_test_submission`（`chapterKey`）の 2 つ。現在地が同じ節・章のマスなら、`grammar_activity_id` に活動の ID を入れて埋める。未到達のマスは埋めない（M3-7b） |
| 先に学んだ節 | 現在地に来たマスの節（章末テスト）がもう完了していれば（`grammar_section_progress` テーブルの `completed_at` カラム）、節の完了・章末テストの採点のときに、活動の前にも後にも同じ時刻で続けて埋める（`grammar_activity_id` は NULL。マスの数まで）。埋めるのは文法の活動のときだけで、`GET /api/path` は書き込まない |
| api の配線 | ユニットをカタログから組むので、`GrammarContentRepository` を `getLearningPath`・`getUserStats`（と admin の `getAdminUser`）に渡す（M3-7a）。節の完了と章末テストの採点は `recordGrammarPathActivity`・`getGrammarPathActivityRewards`（`learning-activity-service.ts`）を呼び、`LearningPathRepository` を足す（M3-7b）。読解・単語・確認問題の答えの配線にはパスの Repository を渡さない |
| 報酬 | `rewards.path.completed_tiles` に、活動で埋めたマスと、その前後に続けて埋めたマスをマスの順に入れる。ユニットを終えたら最後のマスの `is_unit_completed` と、XP の内訳の `unit_completed`（20） |
| 公開した章 | 一度公開した章を下書きに戻さない（ユニットが消えて終えた人の XP が下がる）。章の公開は本の順（stepC） |

### web の作り

```mermaid
flowchart TD
    page["app/grammar/[chapterKey]/[sectionName]/page.tsx（Server）<br/>中身（キャッシュ）と自分の進み（ログイン時）を並べて取得"]
    toc["GrammarToc（Server）<br/>左の目次。スマホは GrammarTocDrawer（Client）"]
    head["GrammarSectionHeader（Server）<br/>番号・読む / 解く・所要時間"]
    body["GrammarBlocks（Server）<br/>見出し・段落・表・コード・メモ"]
    ex["GrammarExampleCard（Server + 訳の切り替え Client）"]
    fig["SentenceDiagram（Server）<br/>役割の札を並べる"]
    area["GrammarExerciseArea（Client）<br/>1 問ずつ・解き直し・完了"]
    parts["ChoiceExercise / ReorderExercise / FillBlankExercise<br/>ExerciseFeedback（下の帯）"]
    done["SectionCompletePanel（Client）<br/>+XP・ルミ・ボードに戻る / 次の節へ"]
    login["GrammarLoginPrompt（Server）<br/>ログインしていないとき"]
    nav["GrammarSectionNav（Server）<br/>前の節・次の節"]
    actions["actions.ts（Server Action）<br/>答え・完了 → features/grammar/grammar-progress.api.ts"]

    page --> toc & head & body & nav
    body --> ex & fig
    page --> area
    page --> login
    area --> parts
    area --> done
    area --> actions
```

| 置き場所 | 中身 | step |
| --- | --- | --- |
| `libs/public-api-client.ts` | `server-only`。token を付けない GET。`revalidate`・`tags` を受ける | M3-4 |
| `features/grammar/grammar-content.api.ts` | `server-only`。目次・節・章末テストの問題（キャッシュ） | M3-4（章末テストは M3-6） |
| `features/grammar/grammar-progress.api.ts` | `server-only`。進み・答え・完了・章末テスト | M3-3・M3-5・M3-6 |
| `features/grammar/grammar-toc.ts` | 純関数：節の番号（「6-1」）、前後の節（章の最後の節の次は章末テスト）、章の状態（未着手・途中・完了）、「続きから」の行き先、所要時間の合計の文言 | M3-4（状態は M3-3） |
| `features/grammar/exercise-flow.ts` | 純関数：1 回目 → 解き直しの順、`n / N`、完了できるか・押せない理由の文言 | M3-5 |
| `features/grammar/exercise-text.ts` | 純関数：空所 `____` で文を分ける、和文かどうか（選択肢の書体）、並べ替えの欄の並び | M3-5 |
| `features/grammar/grammar-labels.ts` | 純関数：出どころ・節の種類・役割の日本語の名前と札の文字（S / V / O / C / M） | M3-4 |
| `components/features/grammar/` | 上の図の部品と、章の一覧の `GrammarChapterCard`・`GrammarChapterList`・`GrammarChapterCover`（M3-3）、`GrammarTestRunner`・`GrammarTestResult`（M3-6）、`GrammarPublicBar`（M3-8） | 各 step |
| `components/ui/ChoiceOption.tsx` | 4 択の選択肢の部品（design-system の「選択肢（4 択）」の既定・選択中・正解・不正解に、採点の後の「正解でも自分の答えでもない」控えめの状態を足した 5 状態） | M3-5（M3-11 で読解にも） |
| `app/grammar/**/actions.ts` | Server Action：答え・完了・章末テストの採点 → `grammar-progress.api.ts` → api | M3-5・M3-6 |

- 取得は Server Component、変更は Server Action（F5）。ブラウザから Express を直接呼ばない
- **本文・目次・図は Server Component**（JS を送らない。公開ページを速くする）。答える部品・目次の引き出し・訳の切り替えだけを Client Component にする
- 学習時間は今の `use-active-seconds` で数え、答え・完了・採点のたびに「前に送ってからの秒数」を送る
- 節のページ（1024px 以上）では、M1-5 のサイドバーをアイコンだけに畳む（要件のグローバルナビ）。章末テストのページはナビを出さない（[未決 11](#未決事項)）
- 正解・解説はブラウザに先に渡さない（中身の API が返さない）
- 確認問題の正誤の音（`playCorrect`・`playWrong`。Web Audio の合成）を足し、今の効果音と同じ設定に従う（C9）
- 答え・完了の後の描き直しは `router.refresh()` にし、`revalidatePath` を使わない。`revalidatePath` は token を付けない中身のキャッシュも捨て、完了のたびに IP で数える取得が走る（リスク P1）

### テスト

| step | テスト |
| --- | --- |
| M3-1 | 実際の教材の全部が検査を通る、わざと壊した教材（正解の番号が範囲外・並べ替えの正解が語の並べ替えでない・キーの重複・節の順とファイルの順の食い違い・使えない記法・参照の無い例文・章の中で status がそろわない など）で決まったエラーが出る、記法 → ブロックの変換、`[[...]]` のほどき、domain の値の集合 |
| M3-9 | 中身の service（下書きの出し分け・存在しないキー）、マッパーが正解・解説・よくある間違いを返さない、controller（公開パス・パラメータの検証・404） |
| M3-2 | domain の採点の全分岐（3 形式・ならし・形式の違い）、節の完了の判定（未回答・解き直し・2 回目も間違い・消えた設問・足された設問）、XP、Repository（実 DB。答え・完了・ロック・学習した日・学習時間・XP の数）、同じ答え・同じ完了を 2 回送るテスト（E4）、cascade |
| M3-10 | 章末テストの XP（初回・更新・下回る）、合格の判定（70% ちょうど）、全問そろわない採点は 400、同じ採点を 2 回送るテスト（E4） |
| M3-4 | `grammar-toc.ts`（番号・前後・章の最後）、`grammar-labels.ts` |
| M3-3 | 章の状態・「続きから」の行き先・絞り込みの URL |
| M3-5 | `exercise-flow.ts`（1 回目・解き直し・全問正解・再読み込みの後の状態）、`exercise-text.ts`（空所・和文・並べ替え） |
| M3-6 | テストの進め方（未回答の数・採点できるか）・結果のルミの反応 |
| M3-7a | ユニットの組み方（節の順 + 章末テスト・名前と所要時間と節の種類）、見える章の絞り込み（0 章・1 章・途中の章だけ下書き・第 1 章が下書き）、公開した章のマスのキーの並びの固定、`chapter_key`・`section_type`、ユニットの完了の XP（週の境目） |
| M3-7b | domain の文法のマスの規則（`shouldCompleteTile`・`shouldAutoCompleteGrammarTile`）、現在地のときだけ埋める・未到達は埋めない・棚で先に終えたマスを活動の前後に続けて埋める・同じ完了を 2 回送る（E4）、報酬のマスとユニットの完了の XP、確認問題の答えでは埋めない |
| M3-8 | 公開のパスの判定、ログインの案内の `redirect` |

### 資料の食い違いと、この設計で採ったもの

| 項目 | 食い違い | 採ったもの |
| --- | --- | --- |
| 中身の API の step | ロードマップは M3-2 に中身と記録を両方入れ、M3-4 は M3-1 だけに依存。web は package を読めない | 中身の API を M3-9 に分け、M3-4 を M3-9 に依存させる（M3-2 の migration を待たずに web の列が進む）。[未決 1](#未決事項) |
| 節の完了の条件 | 要件は「読んで確認問題に全部答える（正誤は問わない）」、技術設計は「読んだ + 全部に 1 回以上答えた」、分析の提言は「間違えた問題を最後に 1 回解き直してから完了」 | 提言（間違えた問題を 1 回解き直し、2 回目の正誤は問わない）+ 完了を押す。[未決 4](#未決事項) |
| 章末テストの完了 | 技術設計は「正答 70% 以上」、要件は「全部答える（正誤は問わない）」 | 要件（全部答えて採点したら完了）。70% は合格の印。[未決 6](#未決事項) |
| 読了の記録 | 技術設計は「この節を読んだ」のボタンで `read`、`read_at` カラム | 読むだけの記録は作らない。答えと「この節を完了する」に、それまでの秒数を載せる（読むだけで閉じた時間は記録しない）。`kind` は `answer` / `complete` / `test` |
| 章末テストの記録 | 技術設計は `POST .../tests/:chapter_key` だけで記録の形を決めていない | `grammar_activities` の `kind = 'test'` の 1 行に、全問の答えと正誤（`answer` カラム）と正答数をまとめる（冪等の ID が 1 つで済む） |
| 構文図の描き方 | 技術設計・screens.md は SVG | HTML（折り返せる札の並び）。375px で SVG の固定の座標は折り返せず、文字を読み上げにくい。見た目（キーキャップの形の箱・役割の色）は screens.md のとおり |
| 目次の位置 | HTB Academy は右のパネル | 左（screens.md・提言）。左のナビと並べて「場所」をまとめる |
| M3-4 の完了条件「目次で完了が分かる」 | M3-4 は記録の API（M3-2）より前に作れる | M3-4 は現在地の印だけ。完了の印は M3-5 で足し、C-2 の「解説」の ★ は M3-5 の PR で確かめる。[未決 2](#未決事項) |
| M3-8 の判断 | ロードマップは「オーナーの判断待ち」 | O3 で決まった（全章公開・確認問題と進捗はログイン後） |
| パスの文法のユニット | D34 (1)・D35 は準備運動のユニットを残し、その後ろに読解・単語のマスを挟んだ文法のユニット（7 マス）を足す設計だった | O16・D68〜D70：ボードは文法の 1 本道。準備運動と読解・単語のマスは無くし（M2-2r）、ユニットはカタログの節の並びから組む（M3-7a。`GRAMMAR_PATH_UNITS` は作らない）。新しいユーザーは文法 1-1 から始まる |
| 確認問題の数 | 提言は読む節 1〜2 問か無し、品質ゲートの G6 と要件は 1 節 3〜5 問 | 下書きのまま（読む節 3〜4 問・解く節 5 問）。[未決 3](#未決事項) |
| 穴埋めの形式 | 要件は「空所を選ぶ」、技術設計と下書きは入力 | 入力（下書きのまま。4 択で空所を選ぶ問題は `choice` で書ける） |
| 確認問題の XP の予告 | screens.md は確認問題の見出しの横に「+15 XP」 | 数を出さない文にする（web に XP の重みを書かない〈R5・F6〉。数を出すなら api の進みの返事に見込みの XP を足す） |
| 例文の和訳 | 技術設計は「訳」で開く（既定で隠す） | 既定で出し、ページ全体の「和訳を隠す」で隠せる。解説の一部として読むため。[未決 10](#未決事項) |

### M3 で作らないもの

| もの | いつ |
| --- | --- |
| Pro の章の鍵（`grammar_chapter_locked`）と案内 | M5-4 |
| 広告の枠 `grammar_chapter_end` | M5-6 |
| 章の早見表（チートシート） | 公開の後（P1） |
| ヒントで本文の段落を光らせる | 公開の後（ヒントの文は M3-5 で出す） |
| 例文の読み上げ | 公開の後（音声の作り方を決めてから） |
| 誤りの箇所を選ぶ形式（`find_error`） | 第 1 部の中身がそろった後（技術設計の決めてほしいこと #6） |
| 飛び級（章末テストに合格したら章のマスをまとめて埋める） | P2 |
| マスの「途中」「満点」の状態 | 公開の後（P1） |
| 学習カレンダーの日の内訳・学習履歴に文法 | M6-5 |
| 進捗の 4 機能の到達度（完了した章の数） | M6-4 |
| 文法の行動イベント（節の完了など） | 記録が DB に残るので M3 では送らない。分析で要るようになったら |
| 章のカードの挿絵（デザイナ） | 届いたら差し替える。それまでは章の番号の扉（[未決 14](#未決事項)） |
| 構造化データ（JSON-LD） | 公開の後 |
| mobile の解説書 | mobile の作業を始めるとき（API はそのまま使える） |

---

## 必要な画面

見た目の値（色・角丸・書体の段・余白）は [screens.md の「文法の解説書」](../../relaunch/design/screens.md#文法の解説書) と [design-system.md](../../relaunch/design/design-system.md) を正本とし、ここでは区画・部品・状態・幅ごとの置き方・キーボードを決める。**HTB Academy から借りるのは構造（目次・節の種類の印・1 ページで閉じる流れ・身に付くことの箇条書き）だけ**で、色の組み合わせ・地・書体・挿絵・文言（「Mark Complete & Next」など）は借りない（design-system の「HTB との距離の取り方」）。最も似やすい節のページは、本文を生成りの紙（`paper`）に墨色（`ink`）で組み、HTB の暗い地と明暗を逆にする。

| 画面 | 変わること | step |
| --- | --- | --- |
| 節 `/grammar/[chapterKey]/[sectionName]` | 新規。読む（M3-4）→ 確認問題と完了（M3-5）→ ログインなし（M3-8） | M3-4・M3-5・M3-8 |
| 章の一覧 `/grammar` | 新規 | M3-3・M3-8 |
| 章のトップ `/grammar/[chapterKey]` | 新規 | M3-3・M3-8 |
| 章末テスト `/grammar/[chapterKey]/test` | 新規 | M3-6・M3-8 |
| ナビ | 4 番目に「文法」 | M3-3 |
| ホームのボード | 文法のユニット、見出しの「文法ガイド」 | M2-5（API は M3-7a・M3-7b。「文法ガイド」は M2-5 と M3-3 の後の方） |
| 読解の解答 | 選択肢を `ChoiceOption` に | M3-11 |

### 節のページ

```mermaid
flowchart LR
  subgraph side["サイドバー（M1-5。アイコンだけに畳む）"]
    icons["ホーム・読解・単語・文法・進捗"]
  end
  subgraph left["左：目次（240px、surface、画面の高さに追従）"]
    chap["章の番号と名前・進み具合のバー（2 / 4 節）"]
    toc["節の行：番号・読む / 解く の印・名前・分・完了 ✓<br/>いまの節は raised の地と左に藤色の線"]
    test["章末テストの行：問題の数・最高点"]
    other["ほかの章（たたむ）"]
  end
  subgraph center["中央：紙の頁（最大 720px）"]
    crumb["文法 › 第 6 章 受動態"]
    head["6-1・読む節・約 9 分<br/>節の名前（h1）・要約"]
    body["本文：見出し・段落・表・コード<br/>例文のカード・構文図・注意の囲み"]
    quiz["確認問題（暗い地のカード）<br/>n / N・問い・答える部品・正誤の帯"]
    done["この節を完了する → 完了の区画"]
    pn["← 前の節 / 次の節 →"]
    crumb --> head --> body --> quiz --> done --> pn
  end
  side --- left --- center
```

| 区画 | 部品と中身 | 状態 |
| --- | --- | --- |
| 目次（左） | 章の番号・名前、進み具合のバー（sm）と「2 / 4 節」。節の行（高さ 44px 以上）：番号「6-1」、読む節は本・解く節は鉛筆のアイコンと文字（「読む」「解く」）、名前、「9 分」、完了は右に ✓（黄緑）と読み上げ用の「完了」。いまの節は `raised` の地・左に 3px の藤色の線・`aria-current="page"`。章末テストの行（問題の数・最高点 / 未受験）。下に「ほかの章」（たたむ。開くと章の名前の一覧） | 完了 / 途中（右に「途中」の小さな文字）/ 未着手 / ログインなし（印なし） |
| 頁の見出し | パンくず（文法 › 第 6 章 受動態）、「6-1」「読む節」の札、「約 9 分」、節の名前（h1、Plex Sans JP 700）、要約（`ink-muted`） | ― |
| 本文 | 見出し（h2・h3。目次から飛べるアンカー）、段落（16px / 1.9、日本語の 1 行は 38 文字前後、英文の段落は 68ch まで）、表（スマホは横にスクロールする枠の中だけ）、コード（暗いコードの箱。今の `code-*` の色） | ― |
| 例文のカード | 紙の上のカード。左上に出どころの札（「API リファレンス」など）と場面の説明。英文（Literata 18px）の `[[...]]` は蛍光ペンの印（`marker`）+ 太字（色だけに頼らない）。`code` があればコードの箱の中に英文を出す。`error_message`・`log`・`cli` は等幅の書体。和訳は既定で英文の下に `ink-muted` で出し、ページ上部の「和訳を隠す」で全部隠せる | 和訳の表示 / 非表示（cookie `grammar_translation` に覚え、サーバーが最初から正しい状態で描く。localStorage だと読み込みの後に消えて CLS が出る） |
| 構文図 | `figure`。区切りごとにキーキャップの形の箱（枠 1.5px、地は役割の色の 14%）に英語、下に役割の札（S・V・O・C・M。色に加えて文字を必ず出す）と日本語のラベル。375px では箱が折り返す。下に図の説明（`figcaption`） | ― |
| 注意の囲み | `tip`（ポイント）は左に 4px の `primary-deep` の線と `marker` の半分の地、左上にルミ（`point`、64px。無ければ出さない）。`pitfall`（気をつけること）は警告のアイコンと「気をつけること」の見出し | ― |
| 確認問題 | 暗い地のカード（`surface`）。見出し「確認問題」、「1 / 3」と進み具合のバー、出どころの札、問い（`prompt_ja`）、文（空所つき / そのまま）、答える部品、「答える」（`Enter`）。答えた後は下の帯に正誤（✓ 正解 / ✕ もう一度見てみましょう）・正しい答え・解説・よくある間違い、「次の問題へ」（`Enter`）。始める前の状態だけ「全問に答えて完了すると XP がもらえます」を藤色で出す（数は出さない。web に XP の重みを書かない〈R5・F6〉。答えている間は出さない。B8） | 始める前 / 答えている / 正誤の帯 / 解き直し（「解き直し 1 / 1」）/ 全部答えた / ログインなし（1 問目の問いだけ・押せない・「ログインして確認問題を解く」） |
| 完了 | primary（lg）「この節を完了する」。押せない間は押せない見た目と理由を 1 行。押した後は完了の区画（得た XP と内訳・ルミ・「マスを 1 つ進めました」・連続 N 日目）と主要ボタン 1 つ（「ボードに戻る」か「次の節へ」） | 押せない / 押せる / 送信中 / 完了 / 完了済み（「完了しています」+ もう一度解く） |
| 前後の節 | 頁の下に 2 つのリンク（「← 6-1 受動態の基本」「6-3 by と決まった言い回し →」）。章の最後の節の次は「章末テスト →」 | 章の最初の節は前が無い |

幅ごと：

| 幅 | 置き方 |
| --- | --- |
| 1024px 以上 | サイドバー（アイコン）+ 目次 240px + 頁（最大 720px、内側の余白 48px / 56px） |
| 640〜1023px | サイドバー（アイコン）+ 頁。目次は頁の上の「目次」ボタン（章の名前と「6-1 / 4」）で左から引き出す |
| 640px 未満 | 上の細いバー + 頁の上に固定の「目次」ボタン（下から引き出す）+ 頁は画面幅（左右 8px、内側 24px / 20px）。下のタブ（M1-5） |

キーボード：`Tab` で目次 → 本文 → 確認問題の順。確認問題は `1`〜`4`（4 択）・`Enter`（答える・次へ）・`Esc`（目次の引き出しを閉じる）。引き出しを開いている間はフォーカスが外に出ない（C7）。

### 章の一覧

| 区画 | 中身 |
| --- | --- |
| 見出し | 「文法」、件数（「全 8 章、節 32」。部の名前は部の見出しに出す）、1 行の説明（「技術文書を読むための文法を、章ごとに読んで確かめる」） |
| 続きから（ログイン時） | カード 1 枚：「続きから 6-2 時制と助動詞の受動態（約 10 分）」、主要ボタン「続きから読む」。まだ何もしていなければ「第 1 章から始める」。ログインなしは「第 1 章から読む」 |
| 絞り込み | 状態（すべて / 未着手 / 途中 / 完了）の分割ボタン。URL の `?state=` に残る（再読み込みなし）。ログインなしは出さない |
| 部の見出し | 「第 1 部 基礎編：文の骨組みとドキュメントの決まった形」とレベルの札（基礎） |
| 章のカード（スマホ 1 列・768px 2 列・1280px 3 列） | 上：藍の地の扉（章の番号を Rubik 900 の大きな数字、挿絵が届くまで）。下：章の名前、1 行の説明（2 行まで）、レベルの札（基礎 / 中級。色と文字と棒）、「読む節 3 / 解く節 1」、「約 37 分 + テスト 10 分」、よく出る場面の札（その章の例文で多い出どころ 2 つ。例「エラーメッセージ」「API リファレンス」）、進み具合のバー（sm）と「2 / 4 節」、状態の札（未着手・途中・✓ 完了）、章末テストの合格の印。Pro の章は右上に藤色の「PRO」と「解説は読めます。問題は Pro」 |
| 0 件 | ルミの `think` と「絞り込みを解除する」 |

### 章のトップ

| 区画 | 中身 |
| --- | --- |
| 扉（紙） | 「第 6 章」と大きな番号、章の名前、1 行の説明、「節 4（読む 3 / 解く 1）」「約 38 分」「章末テスト 9 問」、ルミの `read`（160px） |
| 主要ボタン | 未着手「始める」（6-1 へ）、途中「続きから 6-2」、全部完了でテスト未受験「章末テストを受ける」、全部完了「もう一度読む」 |
| この章で身に付くこと | ✓ の箇条書き（`goals_ja`） |
| 節の目次 | 目次と同じ行に、節の要約を 1 行足す |
| 章末テスト | カード：問題の数・所要時間・最高点と合格の印（「7 / 9 合格」）か「未受験」、「章末テストへ」 |
| 次の章 | 「次の章：第 7 章 前置詞の地図」 |

### 章末テスト

| 状態 | 中身 |
| --- | --- |
| 始める前 | 章の名前、問題の数、所要時間、最高点、「始める」。ナビは出さない（専用の上部バー：「やめる」・「n / N」・進み具合） |
| 答えている | 1 問ずつ、正誤は出さない。問題の番号のタブ（答えた / まだ）で前の問題に戻れる。全問に答えると「採点する」（未回答があれば押せず、残りの数を出す） |
| 結果 | 正答数・正答率・合格の印、得た XP と内訳、ルミ（全問正解 `celebrate`・合格 `cheer`・不合格 `oops`）、「マスを 1 つ進めました」、問題ごとの ✓ / ✕ と間違えた問題の正しい答え・解説（開いた状態）、正解した問題の解説（たたむ）。主要ボタンは「ボードに戻る」か「次の章へ」、ほかに「もう一度受ける」 |

### HTB Academy と並べたときの判定の見込み（品質ゲートの C-2）

| C-2 の観点 | HTB Academy | tech-english | 見込み |
| --- | --- | --- | --- |
| ★ 目次で現在地と完了が分かる（解説） | 右のパネル、完了は緑の ✓ | 左に常に出す。いまの節は地と藤色の線と `aria-current`、完了は ✓ と「完了」、途中も出す | 上回る（開かずに見える・途中が分かる） |
| ★ 前後の節へ 1 回の操作で移れる | 「Mark Complete & Next」で次へ | 頁の下の前後のリンクと目次。完了の区画の主要ボタン | 同等 |
| ★ 本文が読みやすい | 暗い地に白い文字 | 紙の頁・行間 1.9・日本語 38 字前後 / 英文 68ch・例文と和訳を上下に並べる | 上回る |
| イラストが説明を助ける | 話題の 3D の絵（飾り） | 構文図（役割の札とラベル）。挿絵は後で | 上回る |
| 節の完了が分かる | ✓ | ✓ + 完了の区画（XP・マスの進み） | 上回る |
| 節の種類の印 | 本 / 立方体 | 本 / 鉛筆の印と文字 | 同等 |
| ★ 答えた直後に正誤と解説（練習） | 正誤だけ（不正解はヒントへ） | 正誤・正しい答え・解説・よくある間違い | 上回る |
| ★ n / N と残り | 無い | 「1 / 3」とバー、解き直しの数 | 上回る |
| ★ キーボードだけで終えられる | 2.0 で改善 | `1`〜`4`・`Enter`・並べ替えのキー | 同等以上 |
| ★ 1 枚で所要時間・進み具合・タグ（一覧） | セクション数と札 2 つ、所要時間は紹介ページ | 所要時間・節の数・進み具合・よく出る場面の札 | 上回る |
| ★ 難易度が色と文字で一目で分かる（一覧） | 色の札 | レベルの札（色・文字・棒） | 同等 |
| Pro の鍵が見え、押すと何が開くか分かる | Tier の札 | 「PRO」と「解説は読めます。問題は Pro」 | 同等（鍵の案内は M5-4） |

各 web の step の PR は、この表の該当の行を実際のスクリーンショット（HTB Academy の公開ページと分析チームの資料）と並べて埋め直す。

## 必要な API

| メソッド | パス | 認証 | 説明 | step |
| --- | --- | --- | --- | --- |
| GET | `/api/grammar` | 不要（公開パス） | 目次：部（キー・名前・レベル）→ 章（キー・番号・名前・説明・`required_plan`・`goals_ja`・所要時間の合計・よく出る場面・節の一覧・章末テストの要約）。下書きは出し分け | M3-9 |
| GET | `/api/grammar/sections/:section_key` | 不要 | 節：キー・章のキー・名前・要約・種類・所要時間・本文のブロック・設問（正解・解説・よくある間違いを除く） | M3-9 |
| GET | `/api/grammar/tests/:chapter_key` | 不要 | 章末テスト：キー・名前・所要時間・設問（正解などを除く） | M3-9 |
| GET | `/api/grammar-progress` | 要 | 自分の進み：節ごと（完了の時刻・1 回目の正解の数・設問の数。行があれば始めた）と章末テストごと（最高点・合格・採点の回数）。形は M3-2 で作り、章末テストの行は M3-10 の採点から入る | M3-2（章末テストは M3-10） |
| GET | `/api/grammar-progress/sections/:section_key` | 要 | 節の自分の状態：設問ごとの答えた回数・1 回目の正誤・最後の答えと正誤・正しい答えと解説（答えた設問だけ）、完了できるか（未回答・解き直し）、完了の時刻 | M3-2 |
| POST | `/api/grammar-progress/sections/:section_key/answers` | 要 | 1 問の答え。body `{ active_seconds, answer, client_activity_id, exercise_key }`。返事：正誤・正しい答え・解説・よくある間違い・節の完了の状態 | M3-2 |
| POST | `/api/grammar-progress/sections/:section_key/complete` | 要 | 節の完了。body `{ active_seconds, client_activity_id }`。返事：`is_first_completion`・`rewards`。条件を満たしていなければ 409 | M3-2 |
| GET | `/api/grammar-progress/tests/:chapter_key` | 要 | 章末テストの自分の状態：最高点・合格・最後の採点の結果 | M3-10 |
| POST | `/api/grammar-progress/tests/:chapter_key` | 要 | 章末テストの採点。body `{ active_seconds, answers: [{ answer, exercise_key }], client_activity_id }`。全問そろわなければ 400。返事：正答数・合格・最高点・問題ごとの結果・`rewards` | M3-10 |
| GET | `/api/path` | 要 | 文法のユニット（`units[].chapter_key` を足す）、文法のマスの `target`（`section_key`・`section_type` / `chapter_key`） | M3-7a |

- 答え（`answer`）の形：`{ type: "choice", choice_index }` / `{ type: "reorder", tokens: string[] }` / `{ type: "fill_blank", text }`
- パスのパラメータは snake_case（`:section_key`・`:chapter_key`。api-schema のパラメータのスキーマにそろえる）
- 同じ `client_activity_id` が同じ要求で 2 回届いたら 1 回目の記録から同じ返事（E4）。同じユーザーの別の活動（別の節・別の設問・別の種類・別の章の採点）に使われていたら 409
- キーのパスの検証は、節 `^[a-z0-9-]+\.[a-z0-9-]+$`、章 `^[a-z0-9-]+$`、どちらも 100 文字まで。合わなければ 400、合っても中身に無い（下書きで隠れている）なら 404
- 報酬（`rewards`）の形は learning-path の正本（`learningActivityRewardsSchema`）。内訳の `kind` に文法の 4 つが入る
- 有料の章の答え・採点への 403（`grammar_chapter_locked`）は M5-4
- リクエスト・レスポンスの例は各 step に書く

## 必要な DB 設計

```mermaid
erDiagram
    users ||--o{ grammar_activities : "答え・完了・章末テストの採点（M3-2）"
    users ||--o{ grammar_section_progress : "節・章末テストごとの進み（M3-2）"
    grammar_activities |o..o| grammar_section_progress : "完了させた活動（completed_activity_id、外部キーなし）"
    grammar_activities |o..o| learning_path_completions : "文法のマスを埋めた活動（grammar_activity_id、外部キーなし。M2-2 のテーブルにカラムを足す）"

    grammar_activities {
        serial id PK
        smallint active_seconds "0〜1800"
        jsonb answer "answer：1 問の答え / test：全問の答えと正誤"
        uuid client_activity_id "一意（user_id, client_activity_id）"
        smallint correct_count "test だけ"
        smallint exercise_count "test だけ"
        text exercise_key "answer だけ"
        boolean is_correct "answer だけ"
        text kind "GRAMMAR_ACTIVITY_KINDS"
        text section_key "節のキー / {章}.test"
        date study_date
        integer user_id FK "users、CASCADE"
        timestamp created_at
        timestamp updated_at
    }
    grammar_section_progress {
        serial id PK
        integer completed_activity_id "NULL 可。外部キーなし"
        timestamp completed_at "NULL 可"
        date completed_study_date "NULL 可"
        smallint correct_count "NULL 可。節：1 回目の正解の数、テスト：最高点"
        smallint exercise_count
        text section_key "一意（user_id, section_key）"
        integer user_id FK "users、CASCADE"
        timestamp created_at
        timestamp updated_at
    }
    learning_path_completions {
        serial id PK
        integer grammar_activity_id "足す。NULL 可・一意・外部キーなし"
        text tile_key "既存"
        text tile_kind "既存"
    }
```

| テーブル | step | 制約と索引 |
| --- | --- | --- |
| `grammar_activities` | M3-2 | `grammar_activities_user_id_client_activity_id_key`（一意）、`grammar_activities_user_id_study_date_idx`（学習記録の集計）、`grammar_activities_user_id_section_key_idx`（節の答えの読み出し）、`grammar_activities_kind_check`（`GRAMMAR_ACTIVITY_KINDS`）、`grammar_activities_shape_check`（`answer` は `exercise_key`・`answer`・`is_correct` があり `correct_count`・`exercise_count` が無い、`complete` は全部無い、`test` は `answer`・`correct_count`・`exercise_count` があり `exercise_key`・`is_correct` が無い）、`grammar_activities_active_seconds_check`（0〜`GRAMMAR_MAX_ACTIVITY_SECONDS`）、`grammar_activities_test_count_check`（`correct_count` が 0 以上 `exercise_count` 以下） |
| `learning_path_completions`（M2-2 のテーブル） | M3-2 | `grammar_activity_id` カラムを足す。`learning_path_completions_grammar_activity_id_key`（一意、`grammar_activity_id IS NOT NULL`）。`learning_path_completions_activity_check` は M2-2r で外したので作り直さない（マスは全部文法で、ほかの活動のカラムが無い） |
| `grammar_section_progress` | M3-2 | `grammar_section_progress_user_id_section_key_key`（一意）、`grammar_section_progress_completion_check`（`completed_at`・`completed_study_date`・`completed_activity_id`・`correct_count` が全部 NULL か全部 NULL でない）、`grammar_section_progress_correct_count_check`（0 以上 `exercise_count` 以下） |

- 新しいテーブル 2 つと、既存の `learning_path_completions` テーブルに NULL 可の `grammar_activity_id` カラム（E5 の NOT NULL の移し替えは無い）
- 章末テストの行は M3-2 の migration で作れる形にしておき、M3-10 は migration を作らない
- Drizzle の定義と migration は [step2](./tasks/step2-api-grammar-progress.md)

## フロー図

### ログインしていない人が節を読む（M3-8 の後）

```mermaid
sequenceDiagram
    actor U as 訪問者（ログインなし）
    participant P as web の proxy
    participant W as web（Server Component）
    participant C as Next のデータキャッシュ
    participant API as api
    participant K as @repo/grammar-content（dist/catalog.json）

    U->>P: GET /grammar/passive-voice/basics
    P->>P: 公開のパス（cookie なし → そのまま）
    P->>W: 描く
    W->>C: GET /api/grammar・/api/grammar/sections/passive-voice.basics（token なし、revalidate 3600）
    alt キャッシュにある
        C-->>W: 目次・節
    else 無い・1 時間を過ぎた
        C->>API: GET（IP で数える。1 時間に 1 回・ページごと）
        API->>K: 起動時に読んだカタログ（公開した章だけ）
        API-->>C: 正解を除いた節
        C-->>W: 目次・節
    end
    W-->>U: 本文の入った HTML（目次・紙の頁・例文・構文図・「ログインして確認問題を解く」）
```

### ログインしている人が確認問題を解いて節を完了する（M3-7b の後）

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant E as GrammarExerciseArea（Client）
    participant A as actions.ts（Server Action）
    participant API as api
    participant DB as Postgres

    U->>E: 1 問目を答える
    E->>A: answerGrammarExerciseAction（answer・秒数・client_activity_id）
    A->>API: POST /api/grammar-progress/sections/:key/answers
    API->>DB: BEGIN・users をロック・活動を INSERT（冪等）・進みの行を UPSERT
    API->>API: gradeGrammarAnswer・救済の共通の処理（M2-9）
    API->>DB: COMMIT
    API-->>E: 正誤・正しい答え・解説・完了の状態
    E-->>U: 下の帯（✓ / ✕・解説）
    Note over U,E: 全問 → 間違えた問題を解き直す
    U->>E: この節を完了する
    E->>A: completeGrammarSectionAction
    A->>API: POST /api/grammar-progress/sections/:key/complete
    API->>DB: BEGIN・ロック・complete の活動・completed_* を埋める
    API->>API: recordGrammarPathActivity（現在地の文法のマスと、続けて埋まるマスを埋める）
    API->>DB: learning_path_completions に INSERT・COMMIT
    API->>API: getGrammarPathActivityRewards（XP・連続日数・埋まったマス）
    API-->>E: is_first_completion・rewards
    E-->>U: +XP・ルミ・「マスを 1 つ進めました」・「ボードに戻る」
    U->>E: ボードに戻る → ホームでジャンプ（M2-6）
```

## 未決事項

判断が要るのに、資料から一意に決まらないこと。**統括が D35 で、12 を除く 16 個を推奨どおりに決めた。12 は D34 (1) で推奨と違う形に決まり、その後 O16（D68・D70）で論点が無くなった。15 は Q16 でオーナーに問う。**オーナーにしか決められないこと（文法の問題の無料の範囲と上限は Q7、教材の量は Q11）は decisions.md の番号で参照する。

| # | 問い | 推奨 | 決める人 | 影響する step |
| --- | --- | --- | --- | --- |
| 1 | ロードマップの M3 の step の切り方。M3-2 は中身の API と記録・採点と章末テストを 1 つに入れていて、1 PR の大きさ（A7 の 800 行）を大きく超える。D23 (1) の「4 択の部品を読解にも使う」はどの step にも無い | **M3-9（中身を読む API。migration なし）・M3-10（章末テストの API）・M3-11（4 択の部品を読解に）をロードマップに足し、M3-2 は節の記録と採点にする**。教材の PR は M3-C0（下書きの取り込み）と M3-C1〜C8（章の公開）にする。M3-2 を参照しているほかの step（M6-4・M6-5）は「M3-2 と M3-10」と読む | 統括・ディレクタ（ロードマップを直す） | 全部 |
| 2 | M3-4 の完了条件「目次で現在地と完了が分かる」。M3-4 は記録の API より前に作れる | M3-4 は現在地の印だけを確かめ、完了の印は M3-5 で足して確かめる。C-2「解説」の ★ の比較表は M3-4 で作り、M3-5 で完了の行を埋め直す | ディレクタ | M3-4・M3-5 |
| 3 | 下書きの読む節に確認問題を 3〜4 問付け、読む節が 9〜10 分になっている。分析の提言は「読む節 3〜5 分・確認問題は 1〜2 問か無し」（review-notes の F3） | **今のまま（読む節 3〜4 問・解く節 5 問）**。品質ゲートの G6・要件（1 節 3〜5 問）と合い、読む節も「読んだらすぐ確かめる」（提言の原則 2）になる。読む節と解く節は印と中身（新しい説明か、まとめの練習か）で分け、所要時間は正直に出す。公開の後 2 週間の `grammar_activities` の秒数（節ごとの中央値）を見て、読む節が 12 分を超えるなら 4 問目を章末テストへ移す。G8（作者以外が測った時間が目安の ±50%）で `minutes` を直す | ディレクタ | M3-C1〜C8 |
| 4 | 節の完了の条件。要件は「確認問題に全部答える（正誤は問わない）」、分析の提言は「間違えた問題を 1 回解き直してから完了」 | **提言**：全問に 1 回答え、1 回目に間違えた問題にもう 1 回ずつ答え、「この節を完了する」を押す（2 回目の正誤は問わない。止めない）。要件の「正誤は問わない」は守ったまま、解き直しで定着させる | ディレクタ（要件を直す） | M3-2・M3-5・M3-7b |
| 5 | 文法の活動を週の目標の「問題数」に数えるか（技術設計の決めてほしいこと #5） | **数えない**（「問題数」は読解の問題のまま。学習時間には入れる）。週の目標は Q10 で予定に置き換わる見込み | ディレクタ | M3-2 |
| 6 | 章末テストの完了の条件。技術設計は「正答 70% 以上」、要件は「全部答える（正誤は問わない）」 | **要件**：全問に答えて採点したら完了（パスのマスも埋まる）。70% 以上は「合格」の印として別に出す。不合格で止めると Free の人のパスが止まる | ディレクタ | M3-10・M3-6・M3-7b |
| 7 | 4 択の約半分（114 問中 59 問）が文に空所の無い問い（「この文の主語はどれ」「この文の意味として正しいもの」）になっている（review-notes の F1）。並べ替えのチップに句読点が付いたものがある（F2） | **両方とも認める**。空所が無ければ文をそのまま引用の形で出し、問いを見出しにする（技術文書を読む力を確かめる問題として欠かせない）。和文の選択肢は UI の書体で出す。句読点つきのチップは採点に影響しない（語をつないだ文字列の比較） | ディレクタ | M3-1・M3-5 |
| 8 | ヒント。分析の提言は P0（答えを明かさず本文のどこを見るか）、下書きにはヒントが無い | スキーマに任意の `hint_ja` を足し（M3-1。節の確認問題だけ。章末テストは力を測るので付けない）、あれば「ヒント」のボタンで出す（M3-5）。**章の公開の PR で Claude が全問のヒントを書き、オーナーが確かめる**。本文の段落を光らせるのは公開の後 | ディレクタ・オーナー | M3-1・M3-5・M3-C1〜C8 |
| 9 | Pro の章の鍵（`grammar_chapter_locked`）を入れる step。技術設計（plans-and-ads-foundation）は文法の step、ロードマップは M5-4 | **M5-4**。M3 で書くのは基礎編（全部 Free）だけで、鍵の章が無い。M3 は `required_plan` を中身の API で返すだけ | 統括 | M3-2・M5-4 |
| 10 | 例文の和訳を既定で出すか、「訳」で開くか | **既定で出す**。和訳は解説の一部（文法の形と意味の対応を見せる）。ページ上部の「和訳を隠す」で全部隠せ、cookie に覚える（最初の描画から正しい状態にして CLS を出さない）。読解の「訳」は自分で読む練習のためで目的が違う | ディレクタ・デザイナ | M3-4 |
| 11 | 確認問題に答えている間もナビを隠すか。要件は「文法の確認問題に答えている間はナビを出さない」 | **節のページはナビをアイコンに畳んで出したままにする**（本文と確認問題を同じページで行き来するので、隠すと戻れない）。ルミ・XP の数・広告は出さない（B8）。**章末テストのページはナビを出さない**（専用の上部バー） | ディレクタ（要件を直す） | M3-4・M3-5・M3-6 |
| 12 | 準備運動のマスの扱い（推奨はユニット 1〜3 の読解・単語のマスへ移す案だった） | **論点が無くなった（O16・D68・D70）**：ボードは文法の 1 本道になり、準備運動のユニットと読解・単語のマスは M2-2r で無くした（本番に出しておらず、公開したユニットが無いので消してよい。D34 (1) を改めた）。新しいユーザーは文法 1-1 から始まる。D34 (1)・D35 の「準備運動を残し、文法のユニットを後ろに足す」は採らなくなった | 統括（決定済み） | M2-2r・M3-7a |
| 13 | 1 ユニットの大きさ。分析の提言は 30〜45 分、要件は「1 日 1〜2 ユニット」 | **1 ユニット = 1 章を崩さない**。O16 の後は読解・単語のマスが無く、基礎編は 1 章 5 マス（節 4 つで約 38 分 + 章末テスト 10 分 = 約 50 分。D68）。1 日 10〜20 分なら 3〜5 日で 1 ユニット。要件の「1 日 1〜2 ユニット」は「1 週間に 1 ユニット」に直す | ディレクタ（要件を直す） | M3-7a |
| 14 | 章のカードと章のトップの挿絵。screens.md は章ごとのルミの挿絵、まだ無い | 挿絵が届くまで、章のカードは藍の地に章の番号（Rubik 900）だけ、章のトップはルミの `read`。挿絵は `figures` の `illustration` ではなく章の `_chapter.yaml` に `cover`（任意）を足して差し替える | デザイナ | M3-3 |
| 15 | 例文の英語の確かめ方（技術設計の決めてほしいこと #4）。別のモデルの見直しか、英語を母語とする人の確認か（費用がかかる） | 章の公開の PR で、作者（Claude）と別のモデルで全文を見直し、その指摘をオーナーが判断して G3 の記録に書く。英語を母語とする人の確認は、費用が出るなら公開の後に章ごとの抜き取りで。**Q16 の回答を待つ。それまでは別のモデルで見直してオーナーが判断する**（統括が decisions.md に Q16 を起こした） | オーナー（Q16） | M3-C1〜C8 |
| 16 | `docs/kentakki416/relaunch/content/grammar/` の下書きを package に取り込んだ後の扱い | M3-C0 のマージの後、統括が docs の章のディレクトリを消し（正本は package）、`review-notes.md` と README の「章の一覧と状態」だけを残して「package に移した」と書く。オーナーの確認の記録は章の公開の PR に残す。`validate.py` は package の検査で置き換わるので消す | 統括 | M3-C0 |
| 17 | 中身のキャッシュの長さ。api をデプロイしてから最大 1 時間、web に古い中身が残る | **1 時間**（`revalidate: 3600`）。教材の更新は誤りの修正と章の公開だけ。急ぐときは web を再デプロイする（キャッシュが消える）。on-demand の再検証の口は作らない（api から web を呼ぶ仕組みが要る） | 統括 | M3-4・M3-9 |

## 実装ステップ

| step | 内容 |
| --- | --- |
| [step1-package-grammar-content](./tasks/step1-package-grammar-content.md)（M3-1） | `@repo/grammar-content`（スキーマ・本文 → ブロック・build・検査のテスト・壊した教材のテスト・手引き）、domain の `GRAMMAR_*`、見本の章（受動態、下書き） |
| [step9-api-grammar-content](./tasks/step9-api-grammar-content.md)（M3-9） | `GrammarContentRepository`（カタログを起動時に読む）・下書きの出し分け（`GRAMMAR_SHOW_DRAFTS`）、`GET /api/grammar`・`/sections/:key`・`/tests/:chapter_key`、正解を除くマッパー、`PUBLIC_PATHS` |
| [step2-api-grammar-progress](./tasks/step2-api-grammar-progress.md)（M3-2） | domain の採点・節の完了・XP、`grammar_activities`・`grammar_section_progress` テーブル、答え・完了・進み具合の API、学習記録（学習した日・学習時間）、`LearningActivity` の文法、報酬 |
| [step10-api-grammar-chapter-test](./tasks/step10-api-grammar-chapter-test.md)（M3-10） | 章末テストの採点・最高点・合格・XP、`GET`・`POST /api/grammar-progress/tests/:chapter_key`、報酬 |
| [step4-web-grammar-section](./tasks/step4-web-grammar-section.md)（M3-4） | 節のページ（目次・紙の頁・ブロック・例文のカード・構文図・注意の囲み・前後の節）、token を付けない取得とキャッシュ、役割の色のトークン |
| [step3-web-grammar-chapters](./tasks/step3-web-grammar-chapters.md)（M3-3） | 章の一覧（カード・絞り込み・続きから）、章のトップ、ナビの「文法」、章の状態の純関数 |
| [step5-web-grammar-exercises](./tasks/step5-web-grammar-exercises.md)（M3-5） | 確認問題の 3 形式・正誤の帯・解き直し・完了の区画・目次の完了の印、`ChoiceOption`、Server Action |
| [step11-web-choice-option-reading](./tasks/step11-web-choice-option-reading.md)（M3-11） | 読解の解答の選択肢を `ChoiceOption` に（D23 (1)） |
| [step6-web-grammar-chapter-test](./tasks/step6-web-grammar-chapter-test.md)（M3-6） | 章末テストの画面（始める前・答えている・結果） |
| [step7a-api-path-grammar-units](./tasks/step7a-api-path-grammar-units.md)（M3-7a） | 学習パスをカタログの本の順に組む（第 1 章から続く分だけ。1 ユニット = 1 章、マス = 節の順 + 章末テスト）、`chapter_key`・`section_type`、公開した章のマスのキーの並びの固定のテスト、ユニットの完了の XP |
| [step7b-api-path-grammar-activity](./tasks/step7b-api-path-grammar-activity.md)（M3-7b） | 節の完了・章末テストの採点で現在地のマスを埋める、棚で先に終えたマスを続けて埋める、報酬のマスとユニットの完了の XP（`recordGrammarPathActivity`・`getGrammarPathActivityRewards`） |
| [step8-web-grammar-public](./tasks/step8-web-grammar-public.md)（M3-8） | `/grammar` を公開のパスに、ログインしていないときのバー・ログインの案内・`generateMetadata`・サイトマップ・robots |
| [step12-other-answers](./tasks/step12-other-answers.md)（M9-G12a） | 採点が合った候補の位置を返す、正しい答え（別解で正解ならその別解）とほかの答え方（`other_answers`）、正誤の帯・読み上げ・答えた問題の一覧の「ほかの答え方：…」 |
| [stepC-content-grammar-chapters](./tasks/stepC-content-grammar-chapters.md)（M3-C0・M3-C1〜C8） | 下書きの取り込みと章の公開の手順、オーナーの確認の挟み方、G1〜G9 の記録の書き方 |

各 step の PR は [品質ゲート](../../relaunch/director/quality-gate.md) の PR 本文のテンプレートで出す。本文の最初に step の ID（`M3-1` など）を書く（A1）。
