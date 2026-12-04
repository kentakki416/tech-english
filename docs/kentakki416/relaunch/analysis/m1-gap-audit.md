# M1 の時点の画面と参考の 3 サービスの差（監査）

M1（デザイン基盤・ナビ・ホームの器・ルミ）がほぼ入った main を実際に起動し、Hack The Box（HTB）・TryHackMe（THM）・Duolingo に「劣る」ところを、品質ゲートの C-2 の観点と C-1 の共通の項目で洗い出した。それぞれを、ロードマップの既存の step で直るか、新しい step が要るかに分けた。

調査日は 2026-12-04。参考のサービスは、分析の資料（[comparison.md](./comparison.md) ほか）と、ログインせずに見られる公開ページだけを使った（新しく登録・課金していない）。

## 目次

- [結論](#結論)
- [調べ方](#調べ方)
- [判定と優先度の決め方](#判定と優先度の決め方)
- [画面ごとの比較](#画面ごとの比較)
  - [1. ホーム](#1-ホーム)
  - [2. ナビ](#2-ナビ)
  - [3. 読解の一覧](#3-読解の一覧)
  - [4. 開始確認](#4-開始確認)
  - [5. 解答](#5-解答)
  - [6. 結果](#6-結果)
  - [7. 単語帳のトップ](#7-単語帳のトップ)
  - [8. 単語帳の 1 回分](#8-単語帳の-1-回分)
  - [9. ふりかえり](#9-ふりかえり)
  - [10. 進捗](#10-進捗)
  - [11. 学習履歴](#11-学習履歴)
  - [12. 設定](#12-設定)
  - [13. エラーと 404](#13-エラーと-404)
- [C-1 の共通の項目](#c-1-の共通の項目)
- [新しい step の案](#新しい-step-の案)
- [既存の step に足してほしいこと](#既存の-step-に足してほしいこと)
- [これから作る画面の参考の資料](#これから作る画面の参考の資料)
- [確かめていないこと](#確かめていないこと)

## 結論

ほとんどの「劣る」は、ロードマップの M2〜M6 で直る予定のもの（ボード・XP・演出・予定・4 機能の到達度）だった。ロードマップのどの step も持っていない差は次の 6 つ。

| # | 差 | どの画面 | 優先度 | 扱いの案 |
| --- | --- | --- | --- | --- |
| G1 | 「おすすめの 1 問」「次の問題を解く」「もう 1 問解く」が、**解いた問題も含めた全部の公開中の問題からランダムに選ぶ**。公開中が 1 問の今は、解いた後も同じ問題に戻る | ホーム・結果・一覧 | 高 | [N1](#n1-おすすめの-1-問を未挑戦から選ぶ)（新しい step。M4-1 の正式な API の前のつなぎ）。**ディレクタの判断（D62 (1)）**：API は未挑戦から先に選んでいて、同じ問題に戻ったのは未挑戦が 0 問だったため。N1 は足さず、未挑戦が無いときの扱いを M4-1・M4-2 に入れた |
| G2 | ふりかえり（単語帳の 1 回分の後）の主要ボタンが、375×667 で「まだの単語」の一覧の下に押し出され、ファーストビューに入らない（C1） | ふりかえり | 高 | [N2](#n2-ふりかえりの主要ボタンを張り付かせる)（#181 の `BottomActionBar` を使う小さな直し） |
| G3 | 押せる範囲が 44px に届かない部品が、D29 (1) の対象（解答の上部バー）の外にもある（C5） | 開始確認・結果・単語帳の 1 回分・一覧・設定・進捗 | 高 | [N3](#n3-押せる範囲を-44px-にそろえるd29-1-の範囲を広げる)（D29 (1) の PR の範囲を広げる）と、M4-2・M6-2・M6-3 の完了条件 |
| G4 | 辞書から引いた単語の意味が、記号（『』《》）付きの全文のまま出て、カードの裏では途中で切れる | 単語帳の 1 回分・ふりかえり | 中 | [N4](#n4-単語の辞書の意味を短く整える)（新しい step。M4 に置く） |
| G5 | 375px の解答で、設問のシートに選択肢が 2 つ半しか見えず、シートの中でスクロールが要る | 解答 | 中 | M3-11 の完了条件に足す（[既存の step に足してほしいこと](#既存の-step-に足してほしいこと)） |
| G6 | エラーと 404 の画面だけが白い既定のパレットで、暗い地のアプリの中で浮く | エラー・404 | 中 | D18 (3) の PR に step ID を振ってロードマップに載せる（[N5](#n5-エラーと-404-の画面をトークンにするd18-3)）。**ディレクタの判断（D62 (5)）**：D57 の M1-9a と同じものなので M1-9a に寄せた |

あわせて、**公開中の問題が 1 問**（main の dev の DB。M0-5 の 30 問以上が未了）で、一覧・おすすめ・ボードの確かめ方が成り立たない。運用の作業なので step は足さないが、M2-5 の前に済ませたい。

画面ごとの表の「劣る」は 46 行。直し先で分けると次のとおり。

```mermaid
flowchart LR
    gaps["劣る（46 行）"] --> planned["既存の step で直る（28 行）<br/>M1-9・#181・M2-4〜M2-7・M4-1〜M4-5・M5-5・M6・D29 (1) の PR・M0-5 の運用"]
    gaps --> added["既存の step に足す（10 行）<br/>M2-4・M2-5・M2-7・M3-11・M4-2・M6-2・M6-3"]
    gaps --> newstep["新しい step が要る（8 行）<br/>N1〜N5"]
```

## 調べ方

| 項目 | 中身 |
| --- | --- |
| 対象 | main の `5ee7ad42`（#180 のマージ）。#181〜#183 は open のまま入っていない |
| 起動 | 分析用の worktree で `pnpm install` と package の build、dev の DB `tech-english_dev_analysis` を `tech-english_dev` から写して migration、api 8980・web 3900（dev サーバ）。終わった後に止め、DB と worktree を消した |
| ユーザー | 初めての人：`bob`（記録なし）。学習中の人：`alice`（読解を 1 問解き、単語帳を 1 回分終え、週の目標を「問題数 5」にした）。挑戦中の状態も `alice` で撮った |
| データ | main の dev の DB は公開中の問題が 1 問だけなので、一覧の比較のために **写した DB の中だけで** 下書き 9 問を公開にした（`difficulty` カラムと `time_limit_seconds` カラムがある行だけ）。写した DB ごと消したので、戻す作業は無い。`tech-english_dev` には触れていない |
| 画面 | 自分で書いた Playwright のスクリプト（Chromium、ヘッドレス）で 375×667 と 1280×800（ホームだけ 768×1024 も）。Next.js の開発用の印は CSS で隠した。押せる範囲と横スクロールは DOM で実測した |
| 参考 | 分析の資料の記述に加え、HTB Academy の一覧・モジュールの紹介ページ・PREVIEW の節、HTB のヘルプの記事の画像、Duolingo の公式ブログの画像、THM のパスの概要とルームの見出しを撮った（[これから作る画面の参考の資料](#これから作る画面の参考の資料)） |

スクリーンショットは `screenshots/m1-audit/`（tech-english、53 枚）と `screenshots/references/`（参考のサービス、19 枚）。どれも 300KB 以下（最大 109KB）。ファイル名は `{画面}-{状態}-{幅}.jpg`。状態の `new` は初めての人、`learning` は学習中の人、`inprogress` は挑戦中、`resume` は再開。

## 判定と優先度の決め方

- 判定は品質ゲートの 3 つ（上回る・同等・劣る）。★ は品質ゲートの「主要な観点」。C-2 に種類の無い画面（開始確認・単語帳のトップ・設定・エラー）は、C-1 と、近い種類の観点で見た
- 優先度
  - **高**：★ の観点が「劣る」、C-1 の必須の項目を満たさない（その画面を作り直す PR が差し戻しになる）、または学習の流れが行き止まる（同じ問題に戻る・試す問題が無い）
  - **中**：★ の無い観点が「劣る」で、学習の流れの途中で引っかかる
  - **低**：見た目・言葉の細部
- 「直る step」は roadmap の step ID。#181（M1-12a）で直る予定のものは「#181 で直る見込み」と書いた。roadmap に無いものは「新しい step が要る」とし、[新しい step の案](#新しい-step-の案) の番号を付けた

## 画面ごとの比較

### 1. ホーム

C-2 の「進み（ホーム・ボード）」。参考は Duolingo の学習パス（[duolingo-path-start](./screenshots/references/duolingo-path-start.jpg)・[duolingo-tabs-2026](./screenshots/references/duolingo-tabs-2026.jpg)）と HTB Academy のダッシュボード（[htb-academy-help-dashboard](./screenshots/references/htb-academy-help-dashboard.jpg)）。THM のダッシュボードはログインが要り撮れなかった。

| 375×667（初めての人） | 375×667（挑戦中） | 1280×800（今日の分を終えた） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/home-new-375.jpg) | ![](./screenshots/m1-audit/home-inprogress-375.jpg) | ![](./screenshots/m1-audit/home-learning-1280.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| ★ 開いた瞬間に「次にやること」が 1 つに決まっている | Duolingo：現在地のノードに「START」の吹き出し 1 つ | 今日のパネルに主要ボタンが 1 つ（「最初の 1 問を解く」「挑戦を続ける」「もう 1 問解く」）。挑戦中は先に期限が切れる挑戦へ戻す | 同等 | [home-new-1280](./screenshots/m1-audit/home-new-1280.jpg)・[home-inprogress-1280](./screenshots/m1-audit/home-inprogress-1280.jpg) | ― | ― |
| 主要ボタンの行き先が「次」の学びになっている | Duolingo：次の新しいノード。HTB：「Modules in Progress」と未完了のおすすめ | 「おすすめの 1 問」は `/passages/random` で、解いた問題も選ぶ。公開中が 1 問の今は、解いた後の「もう 1 問解く」が同じ問題を開く | 劣る | [home-learning-375](./screenshots/m1-audit/home-learning-375.jpg)・`home-state.ts` の `RECOMMENDED_PASSAGE_PATH` | 新しい step が要る（N1）。正式には M4-1 | 高 |
| ★ 現在地がスクロールせずに見える | Duolingo：開くと現在地のノードの位置 | ボードは場所だけ（ルミと「ここに学習パスのボードが出ます」）。375px では今日のパネルの下で半分切れる | 劣る | [home-new-375](./screenshots/m1-audit/home-new-375.jpg) | M2-5（640px 未満で今日のパネルを畳むのは D46 (4)） | 高 |
| ★ マスの完了が演出で分かる | Duolingo：完了のノードに ✓、跳ねる演出 | マスが無い | 劣る | 同上 | M2-6 | 高 |
| 連続日数と XP が常に見える | Duolingo：上のバーに連続・ジェム | 連続日数は今日のパネルとナビ。XP は無い | 劣る | [home-learning-1280](./screenshots/m1-audit/home-learning-1280.jpg) | M2-4 | 中 |
| 鍵のマスで止まらない | THM：有料のルームは飛ばせる | 鍵のマスがまだ無い | 該当なし | ― | M2-5・M5-4 | ― |
| 1280px の画面の使い方 | Duolingo の web：パスの右に連続・リーグ・クエストの列 | ボードの場所と今日のパネルの下に約 400px の空き | 劣る | [home-learning-1280](./screenshots/m1-audit/home-learning-1280.jpg) | M2-5（D55 (1)） | 中 |
| 初めての人の最初の案内 | Duolingo：登録の途中で目標と実力を聞く | 「最初の 1 問から始めましょう」と「目標を決める」のリンク。予定・実力は聞かない | 劣る | [home-new-1280](./screenshots/m1-audit/home-new-1280.jpg) | M6-2（`/welcome`） | 中 |
| 始める前に得られるものが分かる | Duolingo：吹き出しに「Lesson 1 of 6」「START +35 XP」 | 「おすすめの 1 問を開きます」だけ | 劣る | [duolingo-path-start](./screenshots/references/duolingo-path-start.jpg) | M2-5 に足す（提案） | 低 |

### 2. ナビ

C-2 に種類は無い。M1-5 の比較の観点（HTB と Duolingo のナビ）で見た。

| 1280×800 | 768×1024 | 375×667（メニューを開いた） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/nav-menu-new-1280.jpg) | ![](./screenshots/m1-audit/home-new-768.jpg) | ![](./screenshots/m1-audit/nav-menu-new-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| 主機能へ 1 回の操作で行ける | HTB：Dashboard・Library・Resources。Duolingo：下のタブ 5〜6 個 | 1024px 以上は左のサイドバー、640px 未満は下のタブ、間はアイコンだけ。4 項目（文法はまだ） | 同等 | 上の 3 枚 | 文法は M3-3 | ― |
| 今いる場所が分かる | Duolingo：選んだタブの枠と色 | 地の色・左の線・太字。下のタブは上の線 | 同等 | 同上 | ― | ― |
| 連続日数と XP が常に見える | Duolingo：上のバー | 連続日数（明かりの点）は常に出る。PC では左下で目に入りにくい。XP は無い | 劣る | [nav-menu-new-1280](./screenshots/m1-audit/nav-menu-new-1280.jpg) | M2-4（連続日数と XP をサイドバーの上へ。D37 (1)） | 中 |
| アバターのメニュー | HTB：プラン・残高・バッジ | 設定・ログアウトだけ | 劣る | 同上 | M5-5（プラン） | 低 |
| 解答中・1 回分では出さない | Duolingo：レッスン中はタブを出さない | 解答と単語帳の 1 回分ではナビが出ない | 同等 | [solve-learning-375](./screenshots/m1-audit/solve-learning-375.jpg)・[session-front-learning-375](./screenshots/m1-audit/session-front-learning-375.jpg) | ― | ― |

### 3. 読解の一覧

C-2 の「一覧」。参考は HTB Academy のモジュールの一覧（[htb-academy-catalogue-1280](./screenshots/references/htb-academy-catalogue-1280.jpg)・[-375](./screenshots/references/htb-academy-catalogue-375.jpg)）と、分析の資料の HTB Labs・THM の検索（[comparison.md の 3](./comparison.md#3-一覧画面)）。

| 1280×800（公開中 10 問） | 375×667（公開中 10 問） | 375×667（未挑戦のみで 0 件） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/passages-10-learning-1280.jpg) | ![](./screenshots/m1-audit/passages-10-learning-375.jpg) | ![](./screenshots/m1-audit/passages-unattempted-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| ★ 難易度が色と文字の両方で一目で分かる | HTB：色の札（Easy 黄緑・Medium 橙・Hard 赤）と文字 | 3 本の棒（難易度ごとの色）と「Easy」「Normal」の文字 | 同等 | [passages-10-learning-1280](./screenshots/m1-audit/passages-10-learning-1280.jpg) | ― | ― |
| ★ 1 行で所要時間・自分の進み具合・タグが分かる | THM：「Easy · 30 min」とタグ。HTB：札 2 つとセクション数 | 制限時間・語数・「未挑戦」か設問ごとの正誤の印と点・技術タグ。ただし React 以外のソースには技術タグが無い | 同等 | 同上 | ―（React 以外のソースの技術タグは admin の運用で足す） | ― |
| ★ 絞り込みと並べ替えが速く、URL に残る | HTB Labs：絞り込みを URL で共有、並べ替えは見出しを押す。THM：短い順・長い順 | 絞り込みは URL に入る（`?difficulty=2`・`?unattempted_only=true`）が、履歴を置き換えるので、戻るボタンで絞り込む前に戻らず前の画面へ移る。並べ替えが無い | 劣る | `/passages` で Normal を押してから戻ると `/settings`（直前の画面）に移った | M4-2（完了条件に「戻るボタンで元の状態に戻る」がある） | 高 |
| 0 件のときに解除の導線 | HTB のログイン前の一覧は絞り込みが無い | ルミと「絞り込みを解除する」 | 上回る | [passages-unattempted-375](./screenshots/m1-audit/passages-unattempted-375.jpg)・[passages-filter-zero-1280](./screenshots/m1-audit/passages-filter-zero-1280.jpg) | ― | ― |
| 件数の表示 | THM：「1,774 results」 | 「10 問」 | 同等 | 同上 | ― | ― |
| Pro の鍵が見え、押すと何が開くか分かる | THM：有料の絞り込み | まだ無い | 該当なし | ― | M5-2・M5-4 | ― |
| 量 | HTB・THM：数百 | main の dev の DB で公開中が 1 問 | 劣る | [passages-new-1280](./screenshots/m1-audit/passages-new-1280.jpg)・[passages-new-375](./screenshots/m1-audit/passages-new-375.jpg) | M0-5（運用。30 問以上） | 高 |
| 押せる範囲 | ― | 難易度と技術タグの札が高さ 26px（C5） | 劣る | DOM の実測（[C-1](#c-1-の共通の項目)） | M4-2（完了条件に足す） | 高 |
| 375px の題名 | HTB・THM：カードで 2 行まで | 1 行で「…」に切れる | 劣る | [passages-10-learning-375](./screenshots/m1-audit/passages-10-learning-375.jpg) | M4-2（足す） | 低 |
| おすすめの 1 問 | HTB：未完了のおすすめ最大 9 件 | 「ランダムに 1 問解く」（解いた問題も選ぶ） | 劣る | G1 と同じ | M4-1・M4-2（N1 で先につなぐ） | 中 |
| 見出しとナビの言葉 | ― | 見出しが「問題」、ナビが「読解」 | 劣る | 同上 | M4-2（D33 (6)） | 低 |
| 一覧の絵・印 | HTB：話題の 3D の絵。THM：丸いアイコン | 文字だけ | 劣る | 同上 | M4-2 でデザイナが決める（★ ではない） | 低 |

### 4. 開始確認

C-2 に種類は無い。THM のルームの見出し（[thm-room-1280](./screenshots/references/thm-room-1280.jpg)）・HTB のモジュールの紹介（[htb-academy-module-1280](./screenshots/references/htb-academy-module-1280.jpg)）・Duolingo のノードの吹き出しと比べた。

| 1280×800 | 375×667 | 375×667（再開） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/start-new-1280.jpg) | ![](./screenshots/m1-audit/start-new-375.jpg) | ![](./screenshots/m1-audit/start-resume-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| 難しさと量が始める前に分かる | THM：難易度の棒・「5 min」・受講者数 | 難易度・英単語数・制限時間・設問数 | 上回る | [start-new-1280](./screenshots/m1-audit/start-new-1280.jpg) | ― | ― |
| 何について読むかが分かる | HTB：説明と「You will learn about the following」 | 出典と題だけ。技術タグ・概要は無い | 劣る | 同上 | M4-2 で一覧と合わせて検討（提案） | 低 |
| 主要ボタンが 1 つでファーストビューに入る（C1） | ― | 「開始する」。375px は張り付いた区画で押せるが、説明の 2 行目以降が区画の線で切れる | 劣る | [start-new-375](./screenshots/m1-audit/start-new-375.jpg) | #181 で直る見込み（C13） | 高 |
| 再開の残り時間と期限が読める | ― | 「残り 6:00、回答 0 / 4。あと 24 時間で期限切れ」が 375px で区画に隠れる | 劣る | [start-resume-375](./screenshots/m1-audit/start-resume-375.jpg)・[start-resume-1280](./screenshots/m1-audit/start-resume-1280.jpg) | #181 で直る見込み | 高 |
| 得られる XP の予告 | Duolingo：「START +35 XP」 | 無い | 劣る | ― | M2-4 に足すかは任意（提案） | 低 |
| 押せる範囲 | ― | 「問題一覧に戻る」が高さ 21px（C5） | 劣る | DOM の実測 | 新しい step が要る（N3） | 高 |

### 5. 解答

C-2 の「練習」に近い（THM のタスクの設問、Duolingo のレッスン）。読解は試験の形なので、答えた直後の正誤は意図して出さない。

| 1280×800 | 375×667（設問のシート） | 375×667（単語を押した） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/solve-learning-1280.jpg) | ![](./screenshots/m1-audit/solve-sheet-learning-375.jpg) | ![](./screenshots/m1-audit/solve-lookup-learning-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| ★ 今が何問目か（n / N）と残りが分かる | Duolingo：上の進み具合の棒 | 設問の番号のタブ・「回答 0 / 4」・残り時間 | 同等 | [solve-learning-1280](./screenshots/m1-audit/solve-learning-1280.jpg) | ― | ― |
| ★ キーボードだけで最後まで終えられる | Duolingo の web：数字のキーと Enter | J・K で設問、T で全文訳、R で読み上げ、⌘ + Enter で提出。下の帯に常に案内。提出の前に確認のダイアログ | 同等 | 同上・[solve-submit-dialog-learning-1280](./screenshots/m1-audit/solve-submit-dialog-learning-1280.jpg) | ― | ― |
| ★ 答えた直後に正誤と解説（文法） | Duolingo：下から帯 | 読解は提出の後にまとめて出す（試験の形） | 該当なし | ― | 文法は M3-5 | ― |
| 正誤は色と印の両方 | Duolingo：緑・赤の帯と文 | 結果の画面で ✓ / ✕ と「正解」「不正解」の文字（D20） | 同等 | [result-learning-1280](./screenshots/m1-audit/result-learning-1280.jpg) | ― | ― |
| 途中でやめても答えた分が残る | THM：答えた設問は残る | 24 時間は再開でき、回答の数も残る | 同等 | [start-resume-1280](./screenshots/m1-audit/start-resume-1280.jpg) | ― | ― |
| 分からない単語をその場で調べられる | Duolingo：単語を押すとヒント | 単語を押すと辞書の意味、用語集の語は文での意味、段落ごとの和訳 | 上回る | [solve-lookup-learning-375](./screenshots/m1-audit/solve-lookup-learning-375.jpg) | ― | ― |
| 375px で設問と選択肢が 1 画面に入る | Duolingo：問いと選択肢と「確認」が 1 画面 | 設問のシートに選択肢 A・B と C の一部だけ。シートの中でスクロールが要る | 劣る | [solve-sheet-learning-375](./screenshots/m1-audit/solve-sheet-learning-375.jpg) | M3-11 に足す（提案） | 中 |
| 押せる範囲 | ― | 上部バーのボタン 28〜32px、段落の「訳」21×17px、設問の番号 36×32px（C5） | 劣る | DOM の実測 | D28 (2)・D29 (1) の小さな PR（未着手） | 高 |

### 6. 結果

C-2 の「結果・完了」。参考は Duolingo のレッスンの完了（[duolingo.md の 6](./duolingo.md#6-フィードバックの演出)。公開の画像は見つからなかった）と THM のルームの完了（推測）。

| 1280×800 | 375×667 |
| --- | --- |
| ![](./screenshots/m1-audit/result-learning-1280.jpg) | ![](./screenshots/m1-audit/result-learning-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo：XP・時間・正答率の 3 枚のカード | 「1 / 4 問正解」と設問ごとの印・かかった時間・読む速さ・アシストの使用。XP は無い | 劣る | 上の 2 枚 | M2-4 | 高 |
| ★ 次の行動が 1 つ（主要ボタン）に決まっている | Duolingo：「続ける」1 つ | 主要ボタン「次の問題を解く」と副の「もう一度解く」「ホームへ」。行き先は G1 と同じランダム | 同等 | 同上 | 行き先は N1、「ボードに戻る」は M2-7 | ― |
| 解説・間違いに戻れる | THM：設問を見直せる | 設問ごとに開いて解説、本文に根拠のハイライト、本文の和訳と単語も使える | 上回る | [result-learning-1280](./screenshots/m1-audit/result-learning-1280.jpg) | ― | ― |
| キャラクターの反応が結果に合っている | Duolingo：キャラクターが喜ぶ・励ます | ルミが出ない | 劣る | 同上 | M2-7 | 中 |
| 押せる範囲 | ― | 上のバーの 3 つのボタンが高さ 34px、設問の開閉の行が 24px（C5） | 劣る | DOM の実測 | 新しい step が要る（N3） | 高 |

### 7. 単語帳のトップ

C-2 に種類は無い。「進み」の観点（次にやることが 1 つ）と B4 で見た。

| 1280×800（初めての人） | 1280×800（学習中） | 375×667（学習中） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/vocab-new-1280.jpg) | ![](./screenshots/m1-audit/vocab-learning-1280.jpg) | ![](./screenshots/m1-audit/vocab-learning-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| 次にやることが 1 つ | Duolingo：「START」 | 「はじめる（10 枚）」と「1〜2 分で終わります」 | 同等 | [vocab-learning-1280](./screenshots/m1-audit/vocab-learning-1280.jpg) | ― | ― |
| 空のときの次の行動 | ― | ルミと「問題一覧へ」 | 同等 | [vocab-new-1280](./screenshots/m1-audit/vocab-new-1280.jpg)・[vocab-new-375](./screenshots/m1-audit/vocab-new-375.jpg) | ― | ― |
| 新しい人にも学ぶ単語がある | Duolingo：最初のレッスンから単語 | 問題を解くまで 0 語 | 劣る | [vocab-new-1280](./screenshots/m1-audit/vocab-new-1280.jpg) | M4-3（O4 の最初の束） | 中 |
| 覚えた単語を見返せる | Duolingo：Practice Hub（有料） | 枚数だけで一覧は無い | 劣る | [vocab-learning-1280](./screenshots/m1-audit/vocab-learning-1280.jpg) | M4-4・M4-5 | 低 |

### 8. 単語帳の 1 回分

C-2 の「練習」。参考は Duolingo のレッスン。

| 1280×800（裏） | 375×667（表） | 375×667（辞書の語の裏） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/session-back-learning-1280.jpg) | ![](./screenshots/m1-audit/session-front-learning-375.jpg) | ![](./screenshots/m1-audit/session-back-learning-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| ★ 今が何問目か（n / N）と残りが分かる | Duolingo：上の棒 | 「1 / 10」。1280px は 10 個の印も | 同等 | 上の 3 枚・[session-front-learning-1280](./screenshots/m1-audit/session-front-learning-1280.jpg) | ― | ― |
| ★ キーボードだけで最後まで終えられる | Duolingo の web：数字のキー | Space でめくる、← まだ、→ 覚えた（ボタンにキーの印） | 同等 | [session-back-learning-1280](./screenshots/m1-audit/session-back-learning-1280.jpg) | ― | ― |
| 正誤（自己採点）は色と印の両方 | Duolingo：色と文 | 上の印が「覚えた」は塗り、「まだ」は枠（形も違う） | 同等 | [session-review-learning-1280](./screenshots/m1-audit/session-review-learning-1280.jpg) | ― | ― |
| 途中でやめても答えた分が残る | Duolingo：途中でやめると失う | 1 枚ずつ保存（トップに「途中でやめても、答えた分は残ります」） | 上回る | [vocab-learning-1280](./screenshots/m1-audit/vocab-learning-1280.jpg) | ― | ― |
| 意味が短く読める | Duolingo：その文での意味 1 つ | 用語集の語は「この文での意味」1 行。辞書から引いた語は『』《》付きの全文で、カードでは「…」で切れる | 劣る | [session-back-learning-375](./screenshots/m1-audit/session-back-learning-375.jpg) | 新しい step が要る（N4） | 中 |
| 押せる範囲 | ― | 「‹ 単語帳」32px、効果音 28px、発音のボタン 36px（C5） | 劣る | DOM の実測 | 新しい step が要る（N3） | 高 |

### 9. ふりかえり

C-2 の「結果・完了」。

| 1280×800 | 375×667（ファーストビュー） | 375×667（全体） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/session-review-learning-1280.jpg) | ![](./screenshots/m1-audit/session-review-learning-375.jpg) | ![](./screenshots/m1-audit/session-review-full-learning-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo：XP・時間・正答率 | 「覚えた 6 / 4 まだ」と印。XP・時間は無い | 劣る | 上の 3 枚 | M2-4 | 高 |
| ★ 次の行動が 1 つ（主要ボタン）に決まっている | Duolingo：下に張り付いた「続ける」 | 主要ボタン「もう 1 回」と「単語帳のトップへ」。375px では「まだの単語」の一覧の下に押し出され、ファーストビューに入らない（C1） | 劣る | [session-review-learning-375](./screenshots/m1-audit/session-review-learning-375.jpg) | 新しい step が要る（N2）。M2-7 で「ボードに戻る」に変わる | 高 |
| 間違いに戻れる | Duolingo：最後に間違いをやり直す | 「まだの単語」の一覧（明日もう一度出る） | 同等 | [session-review-learning-1280](./screenshots/m1-audit/session-review-learning-1280.jpg) | ― | ― |
| キャラクターの反応が結果に合っている | Duolingo：キャラクターが喜ぶ | ルミが出ない | 劣る | 同上 | M2-7 | 中 |
| 数の読みやすさ | ― | 「覚えた 6 / 4 まだ」の「/」が「6 問中 4」のような分数に読める | 劣る | 同上 | M2-7 で文言を見直す（提案） | 低 |

### 10. 進捗

C-2 の「進捗」。参考は GitHub の草、Duolingo のプロフィール（[duolingo-tabs-2026](./screenshots/references/duolingo-tabs-2026.jpg) の右下から 2 つ目）、THM の週の目標（[tryhackme.md](./tryhackme.md)）。

| 1280×800（初めての人、全体） | 1280×800（学習中、全体） | 375×667（学習中） |
| --- | --- | --- |
| ![](./screenshots/m1-audit/progress-new-1280-full.jpg) | ![](./screenshots/m1-audit/progress-learning-1280-full.jpg) | ![](./screenshots/m1-audit/progress-learning-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| ★ 今週の予定と実績が一目で分かる | THM：週のミッション。Duolingo：連続のカレンダー | 週の目標（問題数か時間）の「1 / 5 問」と棒、直近 14 日の連続。学習する曜日の予定は無い | 劣る | [progress-learning-1280-full](./screenshots/m1-audit/progress-learning-1280-full.jpg) | M6-1・M6-3（O10） | 高 |
| ★ 4 機能のどこまで来たかが分かる | HTB：分野ごとの完了の割合 | 読解の累計と設問の種類別の正答率だけ。単語・文法・XP は無い | 劣る | 同上 | M6-4 | 高 |
| 記録が無い人にも次の行動を示す | ― | 「最初の 1 問を解いてみましょう」と 2 つのボタン | 同等 | [progress-new-1280-full](./screenshots/m1-audit/progress-new-1280-full.jpg)・[progress-new-375](./screenshots/m1-audit/progress-new-375.jpg) | ― | ― |
| 続けた日が積み上がって見える | GitHub の草 | 1 年のカレンダー（学習時間で 4 段階）と選んだ日の内訳（読解と単語帳） | 同等 | [progress-learning-1280-full](./screenshots/m1-audit/progress-learning-1280-full.jpg) | ― | ― |
| 押せる範囲 | ― | カレンダーのマスが 11px 四方で押せる。「1 年」「今月」が高さ 24px（C5） | 劣る | DOM の実測 | M6-3（完了条件に足す） | 高 |

### 11. 学習履歴

C-2 の「進捗」の一部として見た。

| 1280×800（学習中） | 375×667（初めての人） |
| --- | --- |
| ![](./screenshots/m1-audit/history-learning-1280.jpg) | ![](./screenshots/m1-audit/history-new-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| 記録が無い人にも次の行動を示す | ― | 「まだ提出した挑戦はありません」と「問題一覧」 | 同等 | [history-new-375](./screenshots/m1-audit/history-new-375.jpg)・[history-new-1280](./screenshots/m1-audit/history-new-1280.jpg) | ― | ― |
| 4 機能の記録が並ぶ | HTB：受講の履歴 | 読解の挑戦だけ（同じ日の単語帳は進捗の日の内訳にはあるが、履歴には無い） | 劣る | [history-learning-1280](./screenshots/m1-audit/history-learning-1280.jpg)・[history-learning-375](./screenshots/m1-audit/history-learning-375.jpg) | M6-5 | 中 |

### 12. 設定

C-2 に種類は無い。C-1 で見た。

| 1280×800（学習中） | 375×667 |
| --- | --- |
| ![](./screenshots/m1-audit/settings-learning-1280.jpg) | ![](./screenshots/m1-audit/settings-new-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| 主要ボタンが 1 つでファーストビューに入る（C1・C13） | ― | 「目標を保存」は張り付いた区画で押せるが、375px で週の目標の選択が区画の線で切れる | 劣る | [settings-new-375](./screenshots/m1-audit/settings-new-375.jpg) | #181 で直る見込み | 高 |
| 予定を立てられる | 3 サービスとも無い（[comparison.md の 7](./comparison.md#7-進捗の可視化とスケジュール)） | 週の目標（問題数か時間）と目標日。曜日の予定は無い | 劣る | [settings-learning-1280](./screenshots/m1-audit/settings-learning-1280.jpg) | M6-2（O10） | 中 |
| 押せる範囲 | ― | 週の目標のラジオが高さ 28px、「アカウントを削除」36px（C5） | 劣る | DOM の実測 | M6-2（完了条件に足す） | 高 |
| タイムゾーンを選びやすい | ― | 400 余りの名前の一覧から選ぶ（検索なし） | 劣る | [settings-new-1280](./screenshots/m1-audit/settings-new-1280.jpg) | M6-2 で一緒に見直す（提案） | 低 |
| プランが分かる | HTB・Duolingo：設定やメニューから | 無い | 劣る | ― | M5-5 | 低 |

### 13. エラーと 404

B4（空・読み込み中・エラーの 3 つの状態と次の行動）と C3 で見た。api を止めたときのホームと、無い問題の URL。

| 375×667（api を止めたホーム） | 375×667（無い問題の 404） |
| --- | --- |
| ![](./screenshots/m1-audit/error-home-375.jpg) | ![](./screenshots/m1-audit/notfound-375.jpg) |

| 観点 | 参考 | tech-english の今 | 判定 | 根拠 | 直る step | 優先度 |
| --- | --- | --- | --- | --- | --- | --- |
| エラーで次の行動を示す（B4） | ― | 「再読み込み」「ホームへ戻る」 | 同等 | [error-home-1280](./screenshots/m1-audit/error-home-1280.jpg) | ― | ― |
| アプリと同じ見た目 | ― | 白い地・赤い「500」・黒いボタン（Tailwind の既定のパレット）。404 はナビの中に白い地 | 劣る | [notfound-1280](./screenshots/m1-audit/notfound-1280.jpg) | 新しい step が要る（N5。D18 (3) の PR） | 中 |
| 再読み込みでデータを取り直す | ― | 「再読み込み」が取り直さない（D50 (2)。今回は押していない） | 劣る | D50 (2) | 同上 | 中 |
| 読み込み中の表示（B4・C10） | ― | `loading.tsx` がどの画面にも無い | 劣る | `apps/web/src/app` に `loading.tsx` が無い | M1-9 | 高 |

## C-1 の共通の項目

| # | 結果 | 根拠 | 直る step |
| --- | --- | --- | --- |
| C1 | ふりかえり（375px）の主要ボタンがファーストビューに入らない。ほかは入る | [9](#9-ふりかえり) | N2 |
| C5（横スクロール） | ホーム・一覧・開始確認・単語帳・進捗・学習履歴・設定の 7 画面 × 375・768・1280px で横スクロールなし | DOM の実測（`scrollWidth > innerWidth` が 21 通りとも false） | ― |
| C5（44px） | 44px 未満：一覧の札 26px、開始確認の戻るリンク 21px、解答の上部バー 28〜32px と段落の「訳」21×17px、結果の上のバー 34px、単語帳の 1 回分の上のバー 28〜32px、進捗のカレンダーのマス 11px と「1 年」「今月」24px、設定のラジオ 28px・日付と数値の入力欄 40px・タイムゾーンの選択 43px、全画面のロゴのリンク 23px（768px はアイコンだけで 12px） | DOM の実測。見た目を隠した「未挑戦のみ」のチェックボックス（1px。押すのは隣の文字）は除いた | N3・M4-2・M6-2・M6-3・D29 (1) |
| C7 | 一覧の札に Tab で移ると枠が出る（細い）。全画面の通しは確かめていない | [passages-focus-1280](./screenshots/m1-audit/passages-focus-1280.jpg)（Normal の札にフォーカス） | ― |
| C10 | 読み込み中の表示が無い | [13](#13-エラーと-404) | M1-9 |
| C13 | 開始確認・設定の 375px で張り付いた区画が文字を切る | [4](#4-開始確認)・[12](#12-設定) | #181 で直る見込み |
| B8 | 解答・単語帳の 1 回分・開始確認・設定にルミ・XP・広告は出ていない | 各画面のスクリーンショット | ― |

C2・C6・C8・C9・C11 はこの監査では確かめていない（[確かめていないこと](#確かめていないこと)）。

## 新しい step の案

統括からディレクタへ回す案。番号は仮（ディレクタが roadmap の ID を振る）。

### N1 おすすめの 1 問を未挑戦から選ぶ

> **ディレクタの判断（D62 (1)、2026-12-04）：この step は足さない。** `GET /api/passage/random` は未挑戦（提出済みが 0 件）の問題から先に選び、無いときだけ挑戦済みから選ぶ（api の `getRandomPassageId`）。監査で解いた問題に戻ったのは、公開中が 1 問で未挑戦が 0 問だったため。random の API は `unattempted_only` を受けない（クエリは `difficulty` と `tag` だけ）ので、付けても効かない。残る差は「全部に挑戦した後、黙って挑戦済みを出す」ことで、M0-5（公開中 30 問以上）で起きにくくなる。未挑戦が無いときの扱い（挑戦済みから選んだことを API が返し、web が文言を出す）は M4-1・M4-2 の完了条件に入れた

- 目的：ホームの主要ボタン（「最初の 1 問を解く」「もう 1 問解く」）、結果の「次の問題を解く」、一覧の「ランダムに 1 問解く」が、解いた問題を開かないようにする。今は 3 か所とも `/passages/random`（全部の公開中の問題からランダム）で、「次にやること」の行き先が前と同じ問題になりうる（公開中が 1 問の今は必ず同じ）
- 範囲：web。3 か所の行き先を未挑戦から選ぶ形にする（`/passages/random?unattempted_only=true`。今の `/passages/random` は絞り込みを受けられる）。未挑戦が 0 問のときの行き先（間違えた問題の解き直しか、一覧に「全部の問題に挑戦しました」）。M4-1 の「現在地のマスの条件に合う未挑戦の 1 問を返す API」ができたら、そちらに差し替える
- 完了条件：`alice` が 1 問解いた後、3 か所を 10 回ずつ開いて解いた問題が出ない。未挑戦が 0 問のときの画面（375px と 1280px）。結果の画面の「次の問題を解く」と、ホームの主要ボタンの文言が、行き先と食い違わない
- 依存：なし ／ 並行：✅（M2-5 は「続きから」を現在地のマスへ替えるので、その前に入れると M2-5 の比較表で「劣る」が残らない）
- 推奨：入れる。M4-1 を前倒しする案もあるが、M4-1 は M2-2 の条件に依存し並べ替えも持つので、つなぎを小さく先に入れる方が早い

### N2 ふりかえりの主要ボタンを張り付かせる

- 目的：375×667 のふりかえりで、主要ボタン（「もう 1 回」）が「まだの単語」の一覧の下に押し出されてファーストビューに入らない（C1）のを直す
- 範囲：web。ふりかえりのボタンの区画を #181 の `BottomActionBar` にする（640px 未満で張り付く）。辞書の長い意味で行が伸びても押せる
- 完了条件：「まだ」が 1 枚・10 枚（辞書の長い語を含む）の 2 つで、375×667 のファーストビューに主要ボタンがある。375×380 で Tab で移ったボタンが隠れない（C13）
- 依存：#181（M1-12a） ／ 並行：✅
- 推奨：入れる。M2-7 で主要ボタンが「ボードに戻る」に替わるまで待つと、M2-4・M2-5 の後になる。既存の画面が C1 の必須を満たしていないので、小さく先に直す

### N3 押せる範囲を 44px にそろえる（D29 (1) の範囲を広げる）

- 目的：C5 の 44px に届かない部品を、画面を作り直す step を待たずにそろえる
- 範囲：web。D29 (1) の PR（解答の上部バーのボタンと設問の番号を `IconButton` sm・`Button` sm に）に、次を足す：開始確認の「問題一覧に戻る」、結果の上のバーの 3 つのボタンと設問の開閉の行、単語帳の 1 回分の上のバー（「‹ 単語帳」・効果音）、段落の「訳」と読み上げのボタン、ナビのロゴのリンク。一覧の札（M4-2）・進捗のカレンダー（M6-3）・設定の入力欄とラジオ（M6-2）は、その step の完了条件に入れる
- 完了条件：上の部品の押せる範囲が 44px 四方以上（見た目は小さくてよく、押せる範囲を広げる）。DOM の実測の表を PR に載せる
- 依存：なし ／ 並行：✅（D28 (2) の `defineClassNames` の PR と同じ PR でよい）

### N4 単語の辞書の意味を短く整える

- 目的：調べた単語（用語集に無い語）のカードの裏とふりかえりで、英和辞書の全文（『』《》付き、10 義を超えるものもある）がそのまま出て、カードでは途中で「…」で切れるのを直す。Duolingo は文での意味を 1 つだけ出す
- 範囲：api か web（どちらで整えるかは設計で決める）。辞書の意味から記号を外し、最初の 2〜3 義だけを出す。全部の意味は開いて見られるようにする。用語集の語（「この文での意味」）は今のまま
- 完了条件：`gallery` などの辞書の語 5 つで、375px のカードの裏の意味が 3 行以内、ふりかえりの 1 語が 2 行以内。全部の意味を開ける
- 依存：なし ／ 並行：✅
- 推奨：M4（読解と単語の仕上げ）に足す。M4-3 の最初の束の語は束の側で意味を短く書くので、この step は調べた単語の分だけ

### N5 エラーと 404 の画面をトークンにする（D18 (3)）

> **ディレクタの判断（D62 (5)、2026-12-04）：D57 で作った M1-9a（エラーの表示）と同じもの（D18 (3)・D50 (2)・D55 (3)）なので、M1-9a に寄せた。** 下の完了条件の「無い問題の URL の 404」を M1-9a の完了条件に足した

- 目的：エラーと 404 の画面だけが Tailwind の既定のパレット（白い地）で、暗い地のアプリの中で浮くのを直す。D18 (3)・D50 (2) で決まっているが、roadmap に step ID が無く、進み具合を追えない
- 範囲：D18 (3) のとおり（`error.tsx`・`not-found.tsx` などの既定のパレットをトークンに置き換え、`@theme` で既定のパレットを止める）と、D50 (2)（「再読み込み」でデータを取り直す）
- 完了条件：api を止めたホームと無い問題の URL で、375px と 1280px のエラーと 404 がアプリと同じ地とボタンで出る。「再読み込み」で api を戻した後に画面が出る
- 依存：M1-2（マージ済み） ／ 並行：✅
- 推奨：roadmap に ID を振って載せる（M1-16 など）

## 既存の step に足してほしいこと

| step | 足すこと | 理由 |
| --- | --- | --- |
| M2-4 | （任意）開始確認に、解くと得られる XP の目安を出す | Duolingo は始める前に「+35 XP」を見せる。★ ではないので、M2-4 の量が増えるなら外してよい |
| M2-5 | 現在地のマスの吹き出しに、所要時間に加えて得られる XP を出す | Duolingo は吹き出しに「Lesson 1 of 6」と「START +35 XP」を出す（[duolingo-path-start](./screenshots/references/duolingo-path-start.jpg)）。始める前に得るものが分かる |
| M2-7 | 完了条件に「ふりかえりの『覚えた / まだ』の数を分数に読めない形にする」を足す | 「覚えた 6 / 4 まだ」が「6 分の 4」に読める |
| M3-11 | 完了条件に「375×667 の解答で、設問と 4 つの選択肢が設問のシートの中でスクロールせずに見える（見えないなら選択肢を詰める）」を足す | 今は A・B と C の一部だけで、Duolingo の 1 画面に入る作りに劣る（G5） |
| M4-2 | 完了条件に「難易度と技術タグの札の押せる範囲が 44px」「375px で題名が 2 行まで出る」を足す。開始確認に技術タグか概要を出すかも、一覧と合わせてデザイナが決める | C5。HTB・THM のカードは題名を 2 行まで出す |
| M6-2 | 完了条件に「週の予定の選択と入力欄の押せる範囲が 44px」を足す。タイムゾーンの選び方（400 余りの名前の一覧）も一緒に見直す | 今の週の目標のラジオが 28px、入力欄が 40px |
| M6-3 | 完了条件に「カレンダーのマスを押して日を選ぶ操作が、押せる範囲 44px か、キーボードと別の手段で同じことができる」を足す | 今のマスは 11px 四方で、押して日の内訳を出す |

## これから作る画面の参考の資料

M2-5（ボード ＝ Duolingo の学習パス）と M3-3・M3-4（文法の章の一覧と節 ＝ HTB Academy のモジュールの一覧とセクション）の比較表に使う参考を見た。12-03 の資料は文章だけで画面の画像が無く、Duolingo の学習パスは「ログインが要り確かめていない」部分が多かったので、公開ページから画像を足した（`screenshots/references/`）。

| 画面（step） | 参考 | 足した画像 | 出典 | 足りているか |
| --- | --- | --- | --- | --- |
| ボード（M2-5） | Duolingo の学習パス | [duolingo-path-start](./screenshots/references/duolingo-path-start.jpg)（現在地の吹き出しに「Lesson 1 of 6」「START +35 XP」、ユニットの帯とガイドブック、完了のノード）、[duolingo-path-review](./screenshots/references/duolingo-path-review.jpg)（完了したノードの吹き出し）、[duolingo-tabs-2026](./screenshots/references/duolingo-tabs-2026.jpg)（2026-01 のパスとタブ。✓ のノード・宝箱・キャラクター・「START」）、[duolingo-levels-in-path](./screenshots/references/duolingo-levels-in-path.jpg)・[duolingo-tree-to-path](./screenshots/references/duolingo-tree-to-path.jpg)（2022 の作り替え） | Duolingo の公式ブログ（`blog.duolingo.com` の `ways-to-practice-in-duolingo`・`core-tabs-redesign`・`new-duolingo-home-screen-design`） | 足りる。ただし **web 版のパス（1280px）と、ノードを終えたときの動き**は公開の画像が無い。1280px の比較は [duolingo.md](./duolingo.md) の「web は左のナビと右の列」（推測）で行い、動きは文の記述で比べる |
| ボード（M2-5）の 2 つ目 | TryHackMe のパス、HTB のダッシュボード | [thm-path-outline-1280](./screenshots/references/thm-path-outline-1280.jpg)（セクションごとのルームの並びと、灰色の「Topic Rewind Recap」）、[htb-academy-help-dashboard](./screenshots/references/htb-academy-help-dashboard.jpg)（パスの中のモジュールの進み） | `tryhackme.com/path/outline/presecurity`、HTB のヘルプ（Academy Modules & Paths） | 足りる。THM のダッシュボードはログインが要り無い |
| 文法の章の一覧（M3-3） | HTB Academy のモジュールの一覧 | [htb-academy-catalogue-1280](./screenshots/references/htb-academy-catalogue-1280.jpg)・[-375](./screenshots/references/htb-academy-catalogue-375.jpg)（カード：絵・名前・説明・難易度と分野の札・セクション数）、[htb-academy-help-module-header](./screenshots/references/htb-academy-help-module-header.jpg)（ログイン後のモジュールの見出し：難易度・Tier・目安の時間・節と演習の数） | `academy.hackthebox.com/catalogue`、HTB のヘルプ | 足りる。ログイン後の一覧（絞り込みと進み具合の帯）は画像が無く、[hack-the-box.md](./hack-the-box.md) の記述で比べる |
| 文法の章のトップ（M3-3） | HTB Academy のモジュールの紹介 | [htb-academy-module-1280](./screenshots/references/htb-academy-module-1280.jpg)（見出し・評価・「Start Module」）、[htb-academy-module-sections-1280](./screenshots/references/htb-academy-module-sections-1280.jpg)（「You will learn」と、節の目次の読む節 / 演習の印・PREVIEW） | `academy.hackthebox.com/course/preview/intro-to-academy` | 足りる |
| 文法の節（M3-4） | HTB Academy のセクション | [htb-academy-section-preview-1280](./screenshots/references/htb-academy-section-preview-1280.jpg)・[-375](./screenshots/references/htb-academy-section-preview-375.jpg)（ログインせずに読める最初の節。本文と右の節の目次）、[htb-academy-help-section-page](./screenshots/references/htb-academy-help-section-page.jpg)（ログイン後の節の画面とメモ）、[htb-academy-help-toc-in-progress](./screenshots/references/htb-academy-help-toc-in-progress.jpg)・[htb-academy-help-toc-completed](./screenshots/references/htb-academy-help-toc-completed.jpg)（目次の「In progress」と完了の ✓）、[htb-academy-help-question-hint](./screenshots/references/htb-academy-help-question-hint.jpg)（設問・解答欄・Hint） | 同上と HTB のヘルプ | 足りる |

測った値（M3-4 の「★ 本文が読みやすい」の比較に使える）：HTB Academy の PREVIEW の節の本文は 16px・行の高さ 24px（行間 1.5）、1280px で 1 行およそ 77 字（英文）、375px でおよそ 41 字。tech-english の M3-4 の目標（英文 68ch まで・行間 1.7 以上）はこれより詰めない。

使うときの注意：

- 参考の画像は、チームの中で比べるためだけに使う。Instagram・ランディング・公開の資料に載せない（他社の画面とキャラクターの著作物のため）
- HTB のヘルプの画像は 2025-11 の Academy 2.0 の試験公開の版で、今の画面と細部が違うことがある
- 結果・完了の参考（Duolingo のレッスンの完了・THM のルームの完了）は公開の画像が見つからなかった。M2-7 の比較は [duolingo.md の 6](./duolingo.md#6-フィードバックの演出) の記述で行う

## 確かめていないこと

| 項目 | 理由 |
| --- | --- |
| C2（押してから 100ms・二重送信）、C6（コントラスト）、C8（動きを減らす設定）、C9（効果音）、C11（Lighthouse） | 画面の比較を優先した。C6 は M1-2（#166）で表を作っている。C11 は M7-0 で測る |
| 768px の各画面 | ホームだけ撮った。押せる範囲と横スクロールは 768px でも実測した |
| ルミの動き（待機の揺れ）・単語カードをめくる動き | 静止画だけ。動きは M1-15・M2-5〜M2-7 の D4 の録画で確かめる |
| Free と Pro の出し分け | まだ画面に出ていない（M5） |
| 本番ビルド | dev サーバで見た。レイアウトは同じだが、速さは測っていない |
