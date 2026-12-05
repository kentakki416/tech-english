# デザイン基盤（黄緑のテーマ・共通の部品・ナビ・ホームの器・ルミ）

ロードマップの M1「デザイン基盤と新しいナビ・ホームの器」のうち、M1-1（色のトークンの名前を役割の名前に変える。PR #161）と M1-4（web の vitest。PR #160）を除いた 8 つの step の設計。web のテーマを琥珀から黄緑に変え、画面ごとに書いていたボタンなどを部品にし、左のサイドバー（スマホは下のタブ）のナビ・進捗の URL・新しいホームの器・キャラクター「ルミ」の部品・読み込み中の表示をそろえる。終わると、M2（学習パスのボードとジャンプ）を載せる土台ができる。

学習パスのボード・XP の値・プラン・広告枠はこの機能に入れない（M2 以降）。ここで作るのは、それらを後から足す「場所」と「部品」まで。

このドキュメントは **仕様（What）** と **設計（How）** を分けて記述する：

- **仕様**：ユーザーから見える挙動・ルール・データの意味
- **設計**：実装にあたっての技術的な選択と制約

## 関連 spec

- [`../../relaunch/design/design-system.md`](../../relaunch/design/design-system.md) — **色・角丸・影・動きのトークンの値と、部品の見た目の正本**。この spec は値を写さず、ここを参照する
- [`../../relaunch/design/character.md`](../../relaunch/design/character.md) — ルミの造形・ポーズ・書き出しの仕様の正本
- [`../../relaunch/design/screens.md`](../../relaunch/design/screens.md) — ホーム・一覧・進捗の見た目の方針
- [`../../relaunch/design/learning-path-motion.md`](../../relaunch/design/learning-path-motion.md) — マスとジャンプ（M2 で使う。この spec ではトークンだけ入れる）
- [`../../relaunch/director/product-requirements.md`](../../relaunch/director/product-requirements.md) — サイトマップ・グローバルナビ・ホーム・キャラクターの要件の正本
- [`../../relaunch/director/roadmap.md`](../../relaunch/director/roadmap.md) — M1 の各 step の目的・範囲・完了条件の正本。この spec の step はここの ID（M1-N）に対応する
- [`../../relaunch/director/quality-gate.md`](../../relaunch/director/quality-gate.md) — PR をマージする基準（項目の番号 A1〜G9 をこの spec でも使う）
- [`../../relaunch/decisions.md`](../../relaunch/decisions.md) — D1（役割の名前）・D2（名前と色を別の PR）・D7（炎を使わない）・D8（主色と正誤の色）・D10（ルミは SVG が正本）・D13（M1-2 で直す 5 か所）・D14（`no-custom-classname` を error に）・Q2（ロボットの Lottie）
- [`../product-overview/README.md`](../product-overview/README.md) — 旧い配色（琥珀）と共通ヘッダーの記述は M0-1 で直す。**ナビの構造と部品の一覧はこの spec が新しい正本**
- [`../learning-record/README.md`](../learning-record/README.md) — マイページ（`/`）・学習履歴（`/history`）の中身の正本。この spec は URL だけを `/progress`・`/progress/history` に移す
- [`../reading-practice/README.md`](../reading-practice/README.md) — 問題一覧・開始確認・解答・結果。色と部品の置き換え、空の状態のルミ
- [`../vocabulary-cards/README.md`](../vocabulary-cards/README.md) — 単語帳のトップの空の状態のルミ、紙のカードの差し色
- **この spec が正本のもの**：web のグローバルナビの構造（項目・置き方・出さない画面・ルートグループ `(with-nav)`）、`components/ui/` の部品の一覧と props、ルミの素材の置き場所と部品、読み込み中の表示を置く画面、デザインシステムの表に無い追加のトークン（`on-select` など）

## 目次

- [仕様](#仕様)
  - [この機能で変わること](#この機能で変わること)
  - [色（黄緑のテーマ）](#色黄緑のテーマ)
  - [共通の部品](#共通の部品)
  - [グローバルナビ](#グローバルナビ)
  - [URL の変更](#url-の変更)
  - [ホームの器](#ホームの器)
  - [ルミの出し方](#ルミの出し方)
  - [読み込み中の表示](#読み込み中の表示)
  - [メモの画面を外す](#メモの画面を外す)
- [設計](#設計)
  - [step と ID の対応](#step-と-id-の対応)
  - [依存と並行](#依存と並行)
  - [2 名の分担と触るファイル](#2-名の分担と触るファイル)
  - [M1-2 と M1-3 の分け方](#m1-2-と-m1-3-の分け方)
  - [デザインシステムの表に足すトークン](#デザインシステムの表に足すトークン)
  - [部品の作り](#部品の作り)
  - [ナビの構造](#ナビの構造)
  - [URL の移し方](#url-の移し方)
  - [ホームのデータ](#ホームのデータ)
  - [ルミの素材と部品](#ルミの素材と部品)
  - [loading.tsx の置き方](#loadingtsx-の置き方)
  - [テスト](#テスト)
  - [資料の食い違いと、この設計で採ったもの](#資料の食い違いとこの設計で採ったもの)
  - [M1 で作らないもの](#m1-で作らないもの)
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
| M1-2 | 差し色が琥珀から黄緑になる。面の色が少し紫寄りの藍になる。選んだ選択肢は藤色、残り時間が少ないときは琥珀、難易度の棒は難易度ごとの色になる。正解は青緑、不正解は朱 |
| M1-3 | ボタンが「下に厚みのあるキー」の見た目にそろう（押すと沈む）。見た目以外の挙動は変わらない |
| M1-5 | 上のヘッダーが、PC は左のサイドバー、スマホは下のタブになる。項目はホーム・読解・単語・進捗。設定とログアウトはアバターのメニューに移る。連続学習日数がナビにいつも出る |
| M1-6 | マイページの中身が `/progress`、学習履歴が `/progress/history` でも開ける。`/history` は `/progress/history` に移る |
| M1-7 | `/` が「次にやること」を示すホームになる（今日のメニューと「続きから」のボタン、ボードの場所） |
| M1-8 | 単語帳が空のとき・問題が 0 件のとき・ホームのボードの場所に、ホタルのキャラクター「ルミ」が出る |
| M1-9 | ホーム・読解の一覧・開始確認・結果・単語帳・進捗を開くとき、待つ間に画面の骨組みが出る |
| M1-9a | ナビのある画面で取得に失敗したとき、ナビを残したままエラーが出て、「再読み込み」でデータを取り直す（D57） |
| M1-10 | テンプレートの「メモ」の画面（`/memos`）が無くなる |

### 色（黄緑のテーマ）

値は [design-system.md の「色のトークン」](../../relaunch/design/design-system.md#色のトークン) が正本。ここでは役割だけを書く。

| 役割 | 色 | 使う所 | 使わない所 |
| --- | --- | --- | --- |
| 主色 `primary` | 黄緑 | 主要ボタン、進捗（バー・カレンダーの段階・灯ったマス）、キーボードのフォーカスの輪、蛍光ペンの印（根拠のハイライト・単語の印） | 正誤、選んだ状態、難易度、帯・見出しの地 |
| 選んだ状態 `select` | 藤色 | 提出前に選んだ選択肢、回答済みの設問の印 | 主要ボタン |
| 正解 `correct` / 不正解 `wrong` | 青緑 / 朱 | 結果の正誤。必ず ✓ / ✕ と文字を添える | 進捗 |
| 注意 `warning` | 琥珀 | 残り時間が制限時間の 20% 以下のタイマー | 主要ボタン |
| 難易度 `level-*` | Easy 空色・Normal 琥珀・Hard 朱 | 難易度の棒と札。棒の本数とラベルも出す | ― |

- 結果の正誤のマス（`ScoreSquares`）は、正解を塗り、不正解を朱の枠だけにする（色に加えて形でも分ける）
- 入力欄の枠は今より濃い灰色（`line-control`）にし、フォーカスすると明るい黄緑（`focus`）の枠と淡い光になる
- 単語帳の紙のカードの差し色は濃い黄緑（`ink-primary`）、単語の印は黄緑の蛍光ペン（`marker`）にする
- 背景の「読書灯」は、黄緑の淡い光と、藍・藤色のにじみに変わる
- admin の問題の確認画面のプレビューも同じ色に変える（ユーザーの画面と同じ見た目で確かめるため）

### 共通の部品

`components/ui/` に置き、以後の画面はここから使う。見た目は [design-system.md の「部品の見た目」](../../relaunch/design/design-system.md#部品の見た目)。

| 部品 | 種類・大きさ | 状態 |
| --- | --- | --- |
| ボタン（`Button` / `ButtonLink`） | 主要・副・控えめ・危険 × sm / md / lg、幅いっぱい | 通常・ホバー・押下（厚みの分だけ沈む）・フォーカス・無効 |
| アイコンのボタン（`IconButton`） | 控えめ・主要 × sm / md | 同上。読み上げのラベル（`aria-label`）が必須 |
| チップ（`Chip`） | 1 種類 | 選んでいない・選んだ・フォーカス・無効 |
| セグメント（`SegmentedControl`） | 1 種類（2〜4 個から 1 つを選ぶ） | 選んだ項目・フォーカス |
| パネル（`Panel`） | 1 種類 | ― |
| 難易度の札（`DifficultyBadge`） | Easy / Normal / Hard | 色・棒の本数・ラベルの 3 つで示す |
| 進み具合のバー（`ProgressBar`） | sm / md / lg | 値 0〜100% |

- 押せる物は 375px で 44px 四方以上を押せる（見た目が小さい sm は、透明な広がりで押せる範囲を 44px にする）
- 部品の一覧の画面 `/mock/ui`（開発のときだけ開ける）で、各部品の種類と状態を並べて見られる
- M1-3 では既存の画面の主要ボタン・副ボタン・危険のボタンを部品に置き換える。チップ・セグメント・難易度の札・バーは部品を作るだけで、既存の画面の置き換えは画面を作り直す step（M4-2 など）で行う

### グローバルナビ

項目・置き方は [product-requirements.md の「グローバルナビ」](../../relaunch/director/product-requirements.md#グローバルナビ) が正本。M1 の時点の項目は次の 4 つ（文法は M3-3 で 4 番目に足す）。

| 順 | ラベル | 行き先 | 今いる印を付ける URL |
| --- | --- | --- | --- |
| 1 | ホーム | `/` | `/` だけ |
| 2 | 読解 | `/passages` | `/passages` と `/passages/**` |
| 3 | 単語 | `/vocabulary` | `/vocabulary` と `/vocabulary/**` |
| 4 | 進捗 | `/progress` | `/progress` と `/progress/**` |

| 幅 | 置き方 |
| --- | --- |
| 1024px 以上 | 左に幅 240px のサイドバー（ロゴ・アイコンとラベル・下に連続学習日数とアバター） |
| 640〜1023px | 左に幅 72px のサイドバー（アイコンだけ。項目の名前はツールチップと読み上げのラベル） |
| 640px 未満 | 上に細いバー（ロゴ・連続学習日数・アバター）、下に固定のタブ（アイコンとラベル） |

- **今いる項目**：サイドバーは `raised` の地と左 3px の黄緑の線、下のタブはアイコンとラベルを `fg` にし上に 3px の黄緑の線。色だけでなく `aria-current="page"` で読み上げる
- **アバターのメニュー**：アバターを押すと「設定」「ログアウト」が出る（プランは M5-5 で足す）。`Enter` / `Space` で開き、`↑` `↓` で移り、`Esc` で閉じてアバターにフォーカスを戻す。開いている間は `Tab` でメニューの外に出ない。メニューの外を押すと閉じる
- **連続学習日数**：黄緑の明かりの点と日数（「12 日」）。今日学習していれば点が灯り、まだなら暗い。読み上げは「連続学習 12 日。今日は学習済み」。炎は使わない（D7）
- **XP**：M1 では出さない。M2-4 で連続学習日数の横に足す
- **ナビを出さない画面**：解答（`/attempts/[id]`）、結果（`/attempts/[id]/result`。今と同じ専用の上部バー）、単語帳の 1 回分（`/vocabulary/session`）、ログイン、アカウント削除の完了、`/mock`
- 「履歴」と「設定」はナビから外す。履歴は進捗の画面の「すべて見る」から、設定はアバターのメニューから開く
- ナビのラベルは「問題」から「読解」に、「単語帳」から「単語」に、「マイページ」から「ホーム」と「進捗」に変わる

### URL の変更

| URL | M1-6 の後 | M1-7 の後 |
| --- | --- | --- |
| `/` | 今のマイページ（`/progress` と同じ中身） | 新しいホーム |
| `/progress` | 今のマイページ | 同左 |
| `/progress/history` | 今の学習履歴 | 同左 |
| `/history` | `/progress/history` へ恒久的に移る（308。クエリはそのまま） | 同左 |

- `/` は M1-7 でホームになるので、`/` から `/progress` へのリダイレクトは作らない（恒久的なリダイレクトはブラウザが覚えてしまい、M1-7 の後もホームが開けなくなるため）
- M1-6 から M1-7 までの間は、ナビの「ホーム」と「進捗」が同じ中身を出す。M1-7 で解消する

### ホームの器

ボード（M2-5）より前に、「次にやること」を 1 つに決める入口を作る。新しい API は作らず、今ある API の組み合わせで出す。区画の見た目は [screens.md の「ホーム」](../../relaunch/design/screens.md#ホーム学習パス)。

| 区画 | 中身 |
| --- | --- |
| 今日のパネル（PC は右列、スマホはボードの場所の上） | 主要ボタンと補足、連続学習日数、週の目標の進み、今日の単語の復習の枚数、再開できる読解の挑戦（あれば） |
| ボードの場所（中央） | ルミ（待機）と「ここに学習パスのボードが出ます」。M2-5 でボードに置き換える |

3 つの状態と、挑戦中の問題があるときで、見出しと主要ボタンを変える。主要ボタンは 1 つだけで、375px と 1280px のファーストビューに入る（C1）。

| 状態 | 条件 | 見出し | 主要ボタン（行き先） |
| --- | --- | --- | --- |
| 初めての人 | 提出した挑戦が 0 件 | 最初の 1 問から始めましょう | 最初の 1 問を解く（`/passages/random`） |
| 学習中の人 | 上と下のどちらでもない | 今日の 1 問を解きましょう | 続きから（`/passages/random`）。補足「おすすめの 1 問を開きます」 |
| 今日の分を終えた人 | 今日学習した（連続学習日数の今日が学習済み）かつ今日の単語の復習が 0 枚 | 今日の分は終わりました | もう 1 問解く（`/passages/random`） |
| 挑戦中の問題がある人 | 期限のある挑戦中の問題がある（上の 3 つより先に見る。D46） | 挑戦中の問題を仕上げましょう | 挑戦を続ける（`/attempts/{id}`）。補足「「{題}」の続きに戻ります」（D52 (2)） |

- 週の目標が無い人には、「週の目標」の行に「まだありません」と「目標を決める」（`/settings`）を出す
- 「今日の単語の復習」の行は、1 枚以上なら「{N} 枚」と「復習する」（`/vocabulary`）、0 枚なら「ありません」
- 挑戦中の問題があれば、主要ボタン「挑戦を続ける」の下の文に問題の題を出す（パネルに「挑戦中の問題」の行は置かない。D53 (1)）。2 つ以上あれば先に期限が切れるもの（期限が切れていない中で一番先に始めたもの。D52 (1)）。挑戦中の挑戦を返す API は M2-5a で作る（D53 (2)）
- 補足のリンク（目標を決める・復習する）は副ボタンか文字のリンクにし、主要ボタンの色を使わない
- 「今日の分を終えた」は M6 で「予定した 1 日の分数」に置き換える（M1 にはまだ予定が無いため）

### ルミの出し方

キャラクターの要件は [product-requirements.md の「キャラクター」](../../relaunch/director/product-requirements.md#キャラクター)、ポーズの決まりは [character.md](../../relaunch/design/character.md)。M1 で出すのは次の 4 か所。

| 画面 | 場面 | ポーズ | 大きさ |
| --- | --- | --- | --- |
| 単語帳のトップ | まだ単語が無い | `read`（本を読む） | 120px |
| 問題一覧 | 公開中の問題が無い | `read` | 120px |
| 問題一覧 | 絞り込みの結果が 0 件 | `think`（考える） | 120px |
| ホーム | ボードの場所 | `idle`（待つ） | 96px |

- 文字で意味が伝わる場所に置くので、ルミは飾り（読み上げない）。ルミだけで何かを伝えない
- `prefers-reduced-motion` のときは動かさない（待機の上下の揺れを止める）
- ファーストビューの表示を遅らせない（1 枚 3KB 以下の SVG を遅れて読み込む）
- 出さない画面は要件のとおり（解答中・単語帳の 1 回分・設定・アカウント削除・開始確認など。B8）

### 読み込み中の表示

API を待つ間、画面と同じ形の骨組み（灰色の箱）を出し、読み込み後にレイアウトがずれない（CLS 0.1 以下）ようにする。

| 画面 | URL |
| --- | --- |
| ホーム | `/` |
| 読解の一覧 | `/passages` |
| 開始確認 | `/passages/[id]`（`/passages/random` も同じ骨組み） |
| 結果 | `/attempts/[id]/result` |
| 単語帳のトップ | `/vocabulary` |
| 進捗 | `/progress`（`/progress/history` は一覧の骨組み） |

- ナビは待つ間も出したままにする（骨組みは本文の場所だけ）
- 骨組みは読み上げで「読み込んでいます」と伝える。`prefers-reduced-motion` では明滅させない

### メモの画面を外す

テンプレートの名残の「メモ」（`/memos` 以下）を web から消す。`/memos` を開くと 404 になる（ログインしていなければ、ログインの後に 404）。api・DB・mobile のメモは M7-2 で消す。

---

## 設計

### step と ID の対応

step のファイル名の番号は、ロードマップの `M1-N` の `N` にそろえる（PR の本文の step の ID〈A1〉と設計書を 1 対 1 で引けるようにするため）。M1-1 と M1-4 は設計書なしで進めた例外（B0）なので、step1 と step4 は無い。

| ID | step | 題 |
| --- | --- | --- |
| M1-2 | [step2-web-yellow-green-palette](./tasks/step2-web-yellow-green-palette.md) | 黄緑のパレットに差し替える |
| M1-3 | [step3-web-ui-parts](./tasks/step3-web-ui-parts.md) | 共通の UI 部品を作る |
| M1-5 | [step5-web-global-nav](./tasks/step5-web-global-nav.md) | グローバルナビを置き換える |
| M1-6 | [step6-web-progress-route](./tasks/step6-web-progress-route.md) | マイページを進捗へ移す |
| M1-7 | [step7-web-home-shell](./tasks/step7-web-home-shell.md) | 新しいホームの器 |
| M1-8 | [step8-web-lumi-character](./tasks/step8-web-lumi-character.md) | キャラクターの部品 |
| M1-9 | [step9-web-loading-skeletons](./tasks/step9-web-loading-skeletons.md) | 読み込み中の表示 |
| M1-9d | [step9d-web-loading-wait](./tasks/step9d-web-loading-wait.md) | 読み込み中にルミと明かりの点を出す |
| M1-10 | [step10-web-remove-memos](./tasks/step10-web-remove-memos.md) | テンプレートのメモの画面を web から外す |
| M1-13 | [step13-package-character-3d-export](./tasks/step13-package-character-3d-export.md) | 3D のルミの書き出しの仕組み（`packages/character-3d`）。**閉じた**（O17・D67。#184 はマージしない。記録として残す） |
| M1-14 | [step14-web-lumi-svg-parts](./tasks/step14-web-lumi-svg-parts.md) | ルミの SVG を部品に分け、動く版を作る（O17） |
| M1-15 | [step15-web-lumi-motion-svg](./tasks/step15-web-lumi-motion-svg.md) | `Lumi.tsx` を動く SVG に差し替える（O17） |
| M1-16 | [step16-web-design-gallery](./tasks/step16-web-design-gallery.md) | ルミと演出の見本を見るデザインのページ（一時的。公開の前に外す） |

### 依存と並行

```mermaid
flowchart LR
    m11["M1-1 名前の置き換え<br/>マージ済み"]
    m14["M1-4 web のテスト<br/>マージ済み"]
    m12["M1-2 黄緑"]
    m13["M1-3 共通の部品"]
    m16["M1-6 進捗へ移す"]
    m110["M1-10 メモを外す"]
    m15["M1-5 ナビ"]
    m18["M1-8 ルミ"]
    m17["M1-7 ホームの器"]
    m19["M1-9 読み込み中"]

    m11 --> m12
    m11 --> m16
    m12 -. 最初のコミットから branch を切る .-> m13
    m12 -->|マージの順| m13
    m14 --> m13
    m13 --> m15
    m16 --> m15
    m13 --> m18
    m15 --> m17
    m16 --> m17
    m18 -->|ルミをボードの場所に置く| m17
    m17 --> m19
```

| ID | 依存 | 並行 | 担当の案 |
| --- | --- | --- | --- |
| M1-2 | M1-1、デザインシステムの値（[未決 1](#未決事項)） | ✅ M1-3（作業は同時、マージは M1-2 が先）・M1-6・M1-10 | B |
| M1-3 | M1-2 の最初のコミット（トークン）。マージは M1-2 の後 | ✅ M1-2・M1-6・M1-10 | A |
| M1-6 | M1-1（ロードマップの「M1-5 の後」を外す。[未決 2](#未決事項)） | ✅ M1-2・M1-3・M1-10。❌ M1-5 より先にマージ | B |
| M1-10 | なし | ✅ すべて | B |
| M1-5 | M1-3、M1-6 | ✅ M1-8。ほかの web の PR がページのファイルを触っていない時に出す | A |
| M1-8 | M1-2、M1-3、ルミの `read` / `think` の SVG（[未決 4](#未決事項)） | ✅ M1-5 | B |
| M1-7 | M1-5、M1-6、M1-8（間に合わなければ「後から入れる方が足す」） | ✅ M1-8 | A |
| M1-9 | M1-5、M1-6、M1-7（ホームの骨組みはホームの形が決まってから）、M1-12a（開始確認の骨組みは #181 の後の `BottomActionBar` の形に合わせる） | ✅ M2 の api の step・M2-5a | A |

- ロードマップの「M1-6 は M1-5 の後」は、ナビの「進捗」が `/progress` を指したときに 404 にならないための順と読める。M1-6 を先に入れれば同じ問題は起きず、M1-6 を M1-2・M1-3 と並べて進められる
- M1-8 は M1-3 の後にする。M1-8 が触る `VocabularySummaryPanel.tsx`・`PassageList.tsx` は M1-3 もボタンの置き換えで触るため
- M1-9 は M1-7 の後にする。ホームの骨組みはホームのレイアウトと同じ形でないと、読み込み後にずれる（CLS）

### 2 名の分担と触るファイル

担当を「A：画面の基盤（部品・ナビ・ホーム）」「B：テーマと周辺（色・URL・メモ・ルミ）」に分ける。B は M1-8 の後に api の列（M2-1 から）へ移る。レビューは列をまたいで行う（A の PR は B が、B の PR は A がレビューする）。worktree・ポート・DB の分け方は [parallel-dev-and-local-setup.md](../../relaunch/engineering/parallel-dev-and-local-setup.md#dev-サーバのポートと-db-の分け方)。

| 波 | A | B | 同時に開く PR が触るファイルの重なり |
| --- | --- | --- | --- |
| 1 | M1-3 | M1-2 → M1-10 → M1-6（M1-2 のレビュー待ちの間に） | M1-2 と M1-3 は [M1-2 と M1-3 の分け方](#m1-2-と-m1-3-の分け方) で重ならない。M1-10 はメモのファイルと `proxy.ts`・`package.json` だけ。M1-6 は `app/page.tsx`・`app/history/`・`next.config.ts`・`RecentAttempts.tsx`・`AppHeader.tsx`・`app/settings/actions.ts` だけで、M1-2・M1-3 と重ならない |
| 2 | M1-5 | M1-8 | M1-5 はページのファイルを `(with-nav)` に移す。M1-8 はページではなく部品（`VocabularySummaryPanel.tsx`・`PassageList.tsx`・`components/ui/Lumi.tsx`）と `public/` だけを触る |
| 3 | M1-7 | （api の列へ） | ― |
| 4 | M1-9 | （api の列へ） | ― |

ロードマップの「ぶつかりやすい場所と約束」に、この機能の分を足す。

| 場所 | ぶつかる step | 約束 |
| --- | --- | --- |
| `apps/web/src/app/globals.css`・`layout.tsx` | M1-2・M1-3 | M1-2 だけが触る。M1-3 が使うトークンは M1-2 の最初のコミットで入れる |
| `components/ui/` の新しいファイル | M1-3・M1-8 | M1-3 が部品を作る。M1-8 は `Lumi.tsx` を足すだけ |
| `apps/web/src/app/**/page.tsx` の場所 | M1-5・M1-6・M1-7・M1-9 | M1-5 がナビのあるページを `app/(with-nav)/` に移す。M1-5 の PR を出す日は、ほかにページのファイルを触る PR を開かない。後の step は `(with-nav)` の下に足す |
| ホームのボードの場所 | M1-7・M1-8 | 後からマージする方がルミを置く（M1-8 が先なら M1-7 が置き、M1-7 が先なら M1-8 が置く） |
| `NavStatus`（ナビの連続学習日数の横） | M1-5・M2-4・M5-5 | 構造は M1-5 が作った。M2-4 は XP を足し、1024px 以上で連続学習日数と XP をロゴの下に移す（D37 (1)・D59。アバターは左下に残す）。M5-5 はメニューの「プラン」を足すだけ |

### M1-2 と M1-3 の分け方

M1-3 の部品は、M1-2 で入る新しいトークン（`primary-deep`・`overlay`・`line-control`・`on-wrong`・`level-*`・`rounded-control`・`shadow-card`・`font-display` など）で書く。Tailwind v4 は定義の無い色のクラスを黙って捨て、D14 の後は `tailwindcss/no-custom-classname` が error になるので、トークンが無い branch では部品を書けない。そこで次のようにする。

```mermaid
gitGraph
    commit id: "main（M1-1・M1-4 の後）"
    branch feat/web-yellow-green-palette
    commit id: "M1-2 c1：globals.css・layout.tsx・重なる 6 ファイル"
    branch feat/web-ui-parts
    commit id: "M1-3：部品と /mock/ui"
    checkout feat/web-yellow-green-palette
    commit id: "M1-2：残りの画面・mock・admin"
    checkout feat/web-ui-parts
    commit id: "M1-3：既存の画面のボタンを置き換える"
    checkout main
    merge feat/web-yellow-green-palette
    checkout feat/web-ui-parts
    merge main
    checkout main
    merge feat/web-ui-parts
```

1. M1-2 の担当は、着手したら最初のコミット（c1）で次をまとめて push する（半日以内）：`globals.css`・`layout.tsx`、および M1-3 も触る 6 ファイル（`GoalForm.tsx`・`DeleteAccountForm.tsx`・`SessionReview.tsx`・`VocabularySummaryPanel.tsx`・`SolvingScreen.tsx`・`ResultScreen.tsx`）の M1-2 の分
2. M1-3 の担当は c1 から branch を切る。PR は M1-2 のマージの後に出す（それまでは M1-2 の branch を base にした draft にしてよい）
3. M1-2 のマージの後、M1-3 は main を取り込む。M1-2 が c1 の後で重なる 6 ファイルを直していなければ conflict は起きない。直したときは、その行の M1-2 の分を残して M1-3 のボタンの置き換えを当て直す

| ファイル | M1-2 | M1-3 |
| --- | --- | --- |
| `app/globals.css`・`app/layout.tsx` | すべて | 触らない |
| `components/ui/` の新しいファイル・`app/mock/ui/` | 触らない | すべて |
| `components/ui/ScoreSquares.tsx`・`Wordmark.tsx`・`SubmitButton.tsx` | 前の 2 つ（正誤の形・光） | `SubmitButton.tsx` だけ（部品の見た目に） |
| 重なる 6 ファイル | 色のクラス（入力欄の枠・光・タイマーの棒・正誤の記号）。c1 に入れる | ボタンの要素の置き換えだけ |
| `QuestionPanel.tsx`・`TimerReadout.tsx`・`DifficultyMeter.tsx`・`PassageReader.tsx`・`TimezoneSelect.tsx`・`StudyCalendar.tsx`・`StreakPanel.tsx`・`PronunciationButtons.tsx`・`SentenceText.tsx` | すべて | 触らない |
| ボタンだけがある画面（`PrimaryActions.tsx`・`StartAttemptForm.tsx`・`QuestionSheet.tsx`・`ExpiredDialog.tsx`・`SubmitConfirmDialog.tsx`・`PauseOverlay.tsx`・`HistoryList.tsx`・`FlashCard.tsx`・`VocabularySession.tsx`・`PassageList.tsx`・`ReadAloudBar.tsx`・`app/passages/page.tsx`・`app/attempts/[id]/page.tsx`・`app/settings/page.tsx`・`app/settings/delete-account/done/page.tsx`） | 触らない | ボタンの置き換え |
| `app/mock/**`（部品の一覧の外） | 直書きの RGB の 7 ファイル | 触らない（モックのボタンは置き換えない） |
| `apps/admin/**` | プレビューの 4 ファイル | 触らない |

### デザインシステムの表に足すトークン

[design-system.md の「@theme に貼る CSS」](../../relaunch/design/design-system.md#theme-に貼る-css) をそのまま `globals.css` に貼り、次を足す。どれも、品質ゲートの C3（差分に `#` の色の直書きを入れない）を守るために、試作で直書きしていた色に名前を付けるもの。足したトークンは、デザイナに design-system.md の表へ写してもらう。

| トークン | 値 | 使う所 | 出どころ |
| --- | --- | --- | --- |
| `--color-on-select` | `#15163a` | 選んだ選択肢の記号（A〜D）の文字 | 試作の `.choice.is-selected .key`、design-system の `text-[#15163a]` |
| `--color-on-correct` | `#062a24` | 結果の正解の記号の文字 | 試作の `.choice.is-correct .key` |
| `--color-on-wrong` | `#2a0b08` | 危険のボタンの文字、結果の不正解の記号の文字 | 試作の `.btn-danger` |
| `--shadow-glow-primary-sm` | `0 0 10px color-mix(in srgb, var(--color-primary) 60%, transparent)` | 灯った小さなマス（カレンダーの今日・連続日数・単語帳のふりかえり）、ロゴ、ナビの明かりの点 | 今の直書きの光（`0_0_8px`〜`0_0_12px`、55〜70%）をまとめる |
| `--shadow-glow-primary-md` | `0 0 18px color-mix(in srgb, var(--color-primary) 80%, transparent)` | ロゴのホバー | 今の直書き（`0_0_18px`、80%） |

- design-system の `--shadow-glow-primary` と、`highlight-glow`・`highlight-glow-inset` のキーフレームの `rgb(203 233 84 / x)` は、`color-mix(in srgb, var(--color-primary) x%, transparent)` で書く。次に主色を変えるときに `--color-primary` の 1 か所で済むようにするため（M1-1 で RGB の直書きが取り残された反省）
- 光の不透明度は初期値。黄緑は琥珀より明るく見える（背景の光をデザイナが 18% から 9% に下げた）ので、画面で見て強すぎれば下げ、PR に値を書く

直書きの RGB の置き換え（ロードマップの完了条件の grep の対象）。

| ファイル（本番 / `app/mock/` の同名） | 今 | 置き換え後 |
| --- | --- | --- |
| `components/ui/Wordmark.tsx` / `mock/_components/Wordmark.tsx` | `shadow-[0_0_12px_rgb(243_178_76/0.55)]`・`group-hover:shadow-[0_0_18px_rgb(243_178_76/0.8)]` | `shadow-glow-primary-sm`・`group-hover:shadow-glow-primary-md` |
| `learning-record/StudyCalendar.tsx` / `mock/_components/StudyCalendar.tsx` | `shadow-[0_0_10px_rgb(243_178_76/0.7)]` | `shadow-glow-primary-sm` |
| `learning-record/StreakPanel.tsx` / `mock/home/page.tsx` | `shadow-[0_0_10px_rgb(243_178_76/0.6)]` | `shadow-glow-primary-sm` |
| `vocabulary/SessionReview.tsx` / `mock/_components/VocabularySessionParts.tsx` | `shadow-[0_0_8px_rgb(243_178_76/0.6)]` | `shadow-glow-primary-sm` |
| `vocabulary/VocabularySummaryPanel.tsx` / `mock/vocabulary/page.tsx` | 主要ボタンの `shadow-[0_0_24px_-6px_rgb(243_178_76/0.7)]` | 消す（ボタンは光らせず、M1-3 の厚みで押せる物に見せる。デザインシステムの「影を使うのは 3 つだけ」） |
| `vocabulary/PronunciationButtons.tsx` / `mock/_components/PronunciationButtons.tsx` | `shadow-[inset_0_0_0_1px_rgb(148_96_15/0.35)]` | `inset-ring inset-ring-ink-primary/35` |
| `vocabulary/SentenceText.tsx` / `mock/_components/PaperCard.tsx` | `bg-[linear-gradient(transparent_52%,rgb(243_178_76/0.55)_52%)]` | `bg-[linear-gradient(transparent_12%,var(--color-marker)_12%,var(--color-marker)_92%,transparent_92%)]`（デザインシステムの蛍光ペンの形） |
| `app/globals.css` | `--color-primary-wash` の値・キーフレームの 4 か所 | デザインシステムの値と `color-mix` |

admin のプレビュー（`apps/admin/src/components/features/passage/PassagePreview.tsx`・`PassageReview.tsx` と `apps/admin/src/app/(dashboard)/mock/passages/[id]/` の同名の 2 ファイル）は、web のトークンを読めないので直書きのまま値を変える。ユーザーの画面と同じ見た目で確かめるのが目的なので、`#f3b24c` だけでなく、web の面と文字の値を写した直書きもそろえる。

| 今の値（web の旧トークン） | 新しい値 |
| --- | --- |
| `#f3b24c`（`primary`） | `#cbe954` |
| `#12161f`（`canvas`） | `#111221` |
| `#181d28`（`surface`） | `#191a2a` |
| `#29303f`（`line`） | `#2d2f3f` |
| `#3a4356`（`line-strong`） | `#44465b` |
| `#647086`（`fg-faint`） | `#8b8da3` |
| `#949db1`（`fg-muted`） | `#adb0c3` |
| `#dde2ea`（`fg`） | `#e8e9f2` |
| `#f08c8c`（`wrong`） | `#f17264` |
| `#90c6f0`（`code-fn`） | 変えない |

### 部品の作り

- **ボタンの厚み（lip）は CSS 変数 2 つ（`--lip` と `--lip-color`）で作る**。大きさで厚み（3 / 4 / 5px）が、種類で色が変わるので、`shadow-[0_var(--lip)_0_var(--lip-color)]`・`mb-(--lip)`・`active:translate-y-(--lip)` の 1 組で全部の組み合わせを書ける。デザインシステムの `shadow-lip-primary`（4px 固定）を大きさごとに増やす案は、トークンが 6 つになるので採らない
- **同じ CSS の性質を 2 つのクラスで決めない**。Tailwind は後に書いたクラスではなく CSS の中の順で勝つので、例えば無効の地 `bg-raised` と主要の地 `bg-primary` を両方付けると結果が読めない。クラスは `buildButtonClassName` の 1 か所で、種類・大きさ・無効から重ならない組を選ぶ
- **無効は `disabled:` の変種ではなく、描くときに決める**。`<a>` には `:disabled` が効かないので、無効のリンクは `<Button disabled>` にする。送信中（`SubmitButton` の pending）は「使えない」ではなく「待っている」なので、種類の色のまま地を薄くせず、送信中の文言・`cursor-wait`・`aria-busy`・押しても沈まないことで示す（文字のコントラストを保つため。D28）
- **押せる範囲**：見た目が 44px より小さい sm（ボタン 34px・アイコンのボタン 32px・チップ 32px）は、`before:` の透明な広がりで押せる範囲を 44px にする（C5）。sm は PC の詰まったバー（解答・結果の上部バー）だけに使う
- **フォーカス**：新しい部品は design-system のとおり `outline-2 outline-offset-3 outline-focus`。既存の `focus-visible:ring-focus/60` は置き換えた要素からだけ消える
- **部品は Server Component でも使える**ようにする。`Button`・`ButtonLink`・`Panel`・`DifficultyBadge`・`ProgressBar`・`IconButton` は `"use client"` を付けない（イベントは呼び出し側の Client Component から渡す）。状態を持つ `Chip` と `SegmentedControl` も状態は呼び出し側が持ち、部品は `aria-pressed` と `onClick` だけを持つ
- **難易度の札は値の集合を知らない**：`level`（1〜3）と `label` を受ける。読解の難易度（Easy / Normal / Hard）と文法の難易度（基礎 / 中級、M3-3）の両方で使うため
- 部品の一覧 `/mock/ui` は、ホバーとフォーカスを静的に並べるために部品へ「見本用の状態」の props を足すことはしない（本番の部品に見本の都合が入るため）。一覧には種類・大きさ・無効を並べ、ホバーとフォーカスは画面で触って確かめ、そのスクリーンショットを PR に載せる

### ナビの構造

```mermaid
flowchart TB
    root["app/layout.tsx<br/>フォント・背景"]
    group["app/(with-nav)/layout.tsx<br/>AppShell"]
    focus["ナビの無いページ<br/>attempts/** ・ vocabulary/session ・ sign-in ・ settings/delete-account/done ・ mock"]
    pages["ナビのあるページ<br/>/ ・ passages/** ・ vocabulary ・ progress/** ・ settings ・ settings/delete-account"]
    shell["AppShell（Server Component）"]
    side["SideNav<br/>640px 以上"]
    top["TopBar<br/>640px 未満"]
    tabs["BottomTabs<br/>640px 未満"]
    links["NavLinks（Client）<br/>usePathname で今いる項目"]
    status["NavStatus（async）<br/>Suspense の中で取得"]
    streak["StreakIndicator"]
    avatar["AvatarMenu（Client）"]

    root --> group --> pages
    root --> focus
    group --> shell
    shell --> side & top & tabs
    side --> links
    tabs --> links
    side --> status
    top --> status
    status --> streak & avatar
```

- **ナビはルートグループ `app/(with-nav)/` のレイアウトに置く**。ナビのあるページをグループに移し、無いページは今の場所に残す。レイアウトはページを移っても描き直されないので、ナビが消えたりずれたりせず、`loading.tsx` の骨組みもナビの内側（本文の場所）だけに出せる。今のように各ページが `<AppHeader>` を描く形は、ページを足すたびに入れ忘れが起き、`loading.tsx` の間はナビが消えるので採らない
- URL は変わらない（ルートグループの名前は URL に出ない）。`/vocabulary`（グループの中）と `/vocabulary/session`（外）のように、同じ区切りの下でナビの有無が分かれる所は、2 つの木に分けて置く。2 つの木から同じ URL ができないことはビルドで確かめる
- **`AppShell` は待たずに描く**。連続学習日数とアバター（`NavStatus`）だけを `Suspense` の中で取得し、取得の間は同じ大きさの空の場所を出す。レイアウトが API を待つと、グループの外から入ったときに画面全体が待たされ、M1-9 の骨組みも出ないため
- **`NavStatus` は取得に失敗してもナビを落とさない**（今の `AppHeader` と同じ。アバターの代わりに頭文字、連続学習日数は出さない）。ただしセッション切れのリダイレクトは `unstable_rethrow` で投げ直す
- 連続学習日数は `GET /api/user/stats` の `streak` から出す。ページも同じ API を呼ぶ（ホーム・進捗）ので、`getUserStats` を React の `cache` で包み、1 回のリクエストで 1 回の取得にする。ナビのためだけの軽い API は作らない（M1 は新しい API を作らない）
- 今いる項目は Client Component（`NavLinks`）が `usePathname()` で決める。レイアウトはページを移っても描き直されないので、サーバーで決めると古い印が残るため。判定は純関数 `isNavItemActive` にしてテストする
- ログアウトの Server Action（`logoutAction`）は、設定の画面とアバターのメニューの 2 か所で使うので `features/auth/auth.actions.ts` に移す（`apps/web/CLAUDE.md` の「複数ページで同一の action」）
- グループ `(with-nav)` の `error.tsx` は M1-9a（decisions.md の D57）で置き、ナビを残したままエラーを本文の場所に出す。M1-5〜M1-9 では root のものを使う

### URL の移し方

- `app/page.tsx` を `app/progress/page.tsx` に `git mv` し、`app/page.tsx` は `export { default } from "./progress/page"` の 1 行にする。中身を 2 か所に書かないため。M1-7 でこの 1 行を消し、ホームを置く
- `app/history/page.tsx` を `app/progress/history/page.tsx` に `git mv` する
- `/history` のリダイレクトは `next.config.ts` の `redirects()`（`permanent: true` = 308）で行う。proxy より前に効くので、ログインしていなくても `/progress/history` に移ってからログインに案内される
- `revalidatePath("/")` を呼んでいる所（設定の保存）に `revalidatePath("/progress")` を足す

### ホームのデータ

| 区画 | 使う API | 値 |
| --- | --- | --- |
| 状態の判定・連続学習日数・週の目標 | `GET /api/user/stats` | `totals.attempt_count`、`streak.current`、`streak.recent_days` の最後（今日）の `has_studied`、`goal.weekly_progress` / `weekly_target` / `weekly_metric` |
| 今日の単語の復習 | `GET /api/vocabulary/summary` | `due_count` |
| 再開できる挑戦 | `GET /api/passage?limit=50` | `passages[].my_status.in_progress_attempt_id`（期限内の挑戦だけ。期限が切れたら null）が null でないもののうち、id が一番小さいもの（先に期限が切れる挑戦。期限は始めてから 24 時間で、id は始めた順の連番。D52 (1)。挑戦を始めるときは同じ問題の挑戦中しか確かめないので、問題ごとに 1 つずつ持てる） |

- 再開できる挑戦を返す API は無いので、問題一覧の 1 ページ目（最大の 50 件）から探す。公開中の問題が 50 件を超えると古い問題の挑戦が、非公開に戻された問題の挑戦はいつも、出ない（一覧は公開中の問題だけを返す。[未決 5](#未決事項)）。そのために web の `PassageListQuery` に `limit` を足す
- 単語帳と問題一覧の取得に失敗しても、その行を出さないだけでホームは出す（今の単語帳のトップの「1 回分」と同じ）。`stats` の取得の失敗はページのエラーにする
- 状態の判定（`determineHomeState`）・主要ボタンの決定（`resolveHomePrimaryAction`）・再開できる挑戦の検索（`findResumableAttempt`）は `features/home/home-state.ts` の純関数にしてテストする（E6）

### ルミの素材と部品

| 項目 | 決めたこと |
| --- | --- |
| 置き場所 | `apps/web/public/characters/lumi/`（[character.md の「書き出しの仕様」](../../relaunch/design/character.md#書き出しの仕様)）。dotLottie は `apps/web/public/characters/lumi/motion/`（M2-6 から） |
| M1 で置くファイル | `lumi-idle.svg`（試作をそのまま）・`lumi-read.svg`・`lumi-think.svg`（デザイナが描く。[未決 4](#未決事項)）。`lumi-jump.svg` は M2-6、`lumi-sleepy.svg` はホームの夜の表示（M2-5 以降）で使うときに置く |
| 試作からの直し | `<title id="title">` の `id` を `lumi-{ポーズ}-title` にする（同じページに 2 体置いたときに `id` が重ならないように。character.md の「識別子」の決まり） |
| 部品 | `components/ui/Lumi.tsx`。`pose`・`size`・`alt`（既定は空）・`isFloating`（待機の上下の揺れ）。`next/image` の `unoptimized` で SVG をそのまま、遅れて読み込む。M1-15（O17）で `isFloating` を無くし、`isAnimated` と `<picture>` で動く版と静止画を出し分ける形に替わる |
| 動き | （M1-8 の時点。M1-15 で `animate-bob` を消し、動く版の SVG の中の CSS で動かす。O17）部品の外側に `motion-safe:animate-bob` を付けるだけ。しっぽの明滅は SVG を `<img>` で読むと外から止められないので M1 ではやらない |
| 消すもの | `apps/web/public/kenttaki-bot.lottie`（使っていないロボット）。Q2 は未回答なので「推奨で着手」とし、PR の本文に書く |
| 使わないもの | `apps/web/public/celebration.lottie`（ライセンスを確かめていない）。消さずに残す。`@lottiefiles/dotlottie-react` も M2-6 で使うので残す |

- dotLottie を再生する仕組み（遅れて読み込む・reduced motion で静止画・読み込めないときは静止画）は、M1 で使う動きが無いので作らない。紙吹雪を出す M2-6 で作る（[未決 3](#未決事項)）
- ルミの SVG は自作（D10）なので、出典の表示は要らない

### loading.tsx の置き方

| 画面 | 置く場所 |
| --- | --- |
| ホーム | `app/(with-nav)/(home)/loading.tsx`（M1-7 がホームを `(home)` の中に置く） |
| 読解の一覧 | `app/(with-nav)/passages/(list)/loading.tsx`（一覧の `page.tsx` も `(list)` に入れる） |
| 開始確認 | `app/(with-nav)/passages/[id]/loading.tsx` と `app/(with-nav)/passages/random/loading.tsx`（同じ骨組み） |
| 結果 | `app/attempts/[id]/result/loading.tsx` |
| 単語帳のトップ | `app/(with-nav)/vocabulary/loading.tsx` |
| 進捗 | `app/(with-nav)/progress/(overview)/loading.tsx`（進捗の `page.tsx` も `(overview)` に入れる）と `app/(with-nav)/progress/history/loading.tsx` |

- `loading.tsx` は、その場所の下の全部のページの読み込みにも使われ、子のページが自分の `loading.tsx` を持っていても親の骨組みが先に出ることがある（本番のビルドで `/passages/119` を直接開くと、`passages/loading.tsx` の一覧の骨組みが 350〜570ms 出た）。そのため、骨組みはそのページだけを入れたルートグループに置く。ホームは `(home)`、読解の一覧は `passages/(list)`、進捗は `progress/(overview)`。グループは URL に出ないので、URL・リンク・`revalidatePath` は変わらない。`/passages/random`（「続きから」の行き先。選んでいる間も開始確認の形を出す）と `/progress/history` にはそれぞれの骨組みを置くので、ロードマップの 6 画面に 2 つ足す
- 骨組みの部品は `components/ui/Skeleton.tsx`。ページと同じ外枠（`main` の幅・余白・列）を使い、箱の高さをページの要素にそろえる
- 2 秒遅らせて確かめるため、web の `env.ts` に `DEV_API_DELAY_MS`（既定 0）を足し、`apiClient` が API を呼ぶ前に待つ。`NODE_ENV` が `development` のときだけ効く。サーバー側の取得はブラウザの開発ツールの通信の制限では遅らせられないため

### テスト

M1-4 で入った vitest（`apps/web/test/**/*.test.ts(x)`）で、表示のための計算を純関数にしてテストする（E6）。

| step | テストする関数・部品 |
| --- | --- |
| M1-3 | `buildButtonClassName`（種類・大きさ・無効の組）、`convertProgressToPercent`（範囲の外を丸める）、`Button` / `ButtonLink` の要素（既定の `type`、無効、リンク） |
| M1-5 | `isNavItemActive`（ホームの完全一致、読解の前方一致、`/passages-foo` のような区切りでない一致）、`moveMenuFocusIndex`（上下・端で回る・Home / End） |
| M1-7 | `determineHomeState`（3 状態と境目）、`resolveHomePrimaryAction`、`findResumableAttempt`、`buildPassageSearchParams` の `limit` |
| M1-9 | `resolveDevApiDelayMs`（development 以外は 0） |

M1-2・M1-6・M1-10 は表示の計算を足さないので、テストは足さず画面で確かめる。M1-8 は `Lumi` の部品のテスト（代替テキスト・飾りのときに読み上げから外れること・ポーズと SVG の対応・SVG の `id` と大きさ・reduced motion）を足す。

### 資料の食い違いと、この設計で採ったもの

| 項目 | 食い違い | 採ったもの |
| --- | --- | --- |
| ナビの置き方 | screens.md・試作は PC も上のヘッダー。product-requirements とロードマップは左のサイドバー | ロードマップ（M1-5 の範囲）を正とし、左のサイドバー。見た目はデザインシステムの部品で作る（[未決 6](#未決事項)） |
| ナビのラベル | screens.md は「学ぶ / 問題 / 単語帳 / 文法 / 進捗」。product-requirements・ロードマップは「ホーム・読解・単語（・文法）・進捗」 | ロードマップ |
| 連続学習日数の印 | screens.md はルミの顔（24px）。品質ゲートの B8 は設定・開始確認にキャラクターを出さない。顔の SVG（`lumi-face-*`）はまだ無い | 黄緑の明かりの点（CSS）と日数（[未決 7](#未決事項)） |
| 入力欄のフォーカス | design-system は「枠が `primary`、外に `primary-wash`」。D13 は「`focus` の系統」 | D13（統括の決定）。枠 `focus`、外に `focus` の 15% |
| `<mark>` の枠 | #161 は `ring-focus` で入った | D13 のとおり `ring-primary` |
| ルミの形式 | product-requirements は「動き dotLottie・静止画 WebP」。D10・character.md は SVG が正本 | D10（統括の決定） |
| 試作の主要ボタン | 試作は厚みに加えて下に黄緑の光を落とす。design-system は厚みだけ | design-system（正本） |

### M1 で作らないもの

| もの | いつ |
| --- | --- |
| ボード・マス・ジャンプ | M2-5・M2-6 |
| ナビの XP の値 | M2-4 |
| アバターのメニューの「プラン」 | M5-5 |
| ナビの「文法」 | M3-3 |
| ホームの広告枠 `home_aside` | M5-6 |
| ホームの「今日の目安の輪」（予定の分数） | M6-3 |
| ルミの dotLottie の再生、`lumi-jump`・`lumi-sleepy` の配置 | M2-5・M2-6 |
| 既存のチップ・セグメント・難易度の表示・バーの部品への置き換え | 画面を作り直す step（M4-2 の一覧など） |
| mobile の色（`apps/mobile/src/const/design-theme.ts` の値） | mobile の作業を始めるとき |

---

## 必要な画面

| 画面 | 変わること | step |
| --- | --- | --- |
| すべての web の画面 | 黄緑のテーマ、ボタンの見た目 | M1-2・M1-3 |
| `/mock/ui`（新規・開発のときだけ） | 部品の一覧 | M1-3 |
| ナビのあるページ（ホーム・読解の一覧・開始確認・単語帳のトップ・進捗・学習履歴・設定・アカウント削除） | サイドバー / 下のタブ、アバターのメニュー、連続学習日数 | M1-5 |
| `/progress`・`/progress/history`（新規） | 今のマイページ・学習履歴 | M1-6 |
| `/`（ホーム） | 今日のパネルとボードの場所 | M1-7 |
| 単語帳のトップ・問題一覧の空の状態 | ルミ | M1-8 |
| 6 画面の読み込み中 | 骨組み | M1-9 |
| `/memos` 以下 | 無くなる（404） | M1-10 |
| admin の問題の確認（`/passages/[id]`） | プレビューの色 | M1-2 |

## 必要な API

新しい API は作らない。web から呼ぶ既存の API。

| メソッド | パス | 使う所 |
| --- | --- | --- |
| GET | `/api/user` | ナビのアバター（M1-5） |
| GET | `/api/user/stats` | ナビの連続学習日数（M1-5）、ホーム（M1-7）、進捗（今のまま） |
| GET | `/api/vocabulary/summary` | ホームの今日の単語の復習（M1-7） |
| GET | `/api/passage?limit=50` | ホームの再開できる挑戦（M1-7） |
| POST | `/api/auth/logout` | アバターのメニューのログアウト（M1-5。今の設定の画面と同じ Server Action） |

## 必要な DB 設計

なし。

## フロー図

ホームを開いてから「続きから」で問題を解き、ホームへ戻るまで（M1-7 の後）。

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant L as (with-nav)/layout<br/>AppShell
    participant H as ホーム<br/>(home)/page
    participant W as web のサーバー
    participant API as Express API

    U->>L: / を開く
    L-->>U: ナビ（連続学習日数とアバターは Suspense の空の場所）
    L->>W: NavStatus
    H-->>U: 骨組み（(home)/loading.tsx）
    par ページの取得
        H->>W: getUserStats / getSummary / getList(limit=50)
        W->>API: GET /api/user/stats ほか
        API-->>W: 統計・単語帳の数・問題一覧
        W-->>U: 今日のパネル（状態で見出しと主要ボタンを変える）とボードの場所（ルミ）
    and ナビの取得
        W->>API: GET /api/user・GET /api/user/stats（cache で 1 回）
        W-->>U: 連続学習日数とアバター
    end
    U->>H: 主要ボタン（続きから）
    H->>U: /passages/random → 開始確認（骨組みの後に表示）
    U->>U: 解答・提出（ナビは出ない）
    U->>L: 結果からナビのある画面へ戻る
    L-->>U: ナビの連続学習日数が新しい値になる（グループの外から入るのでレイアウトを取り直す）
```

## 未決事項

判断が要るのに、資料から一意に決まらないこと。推奨で設計してあるので、推奨と違う決定になったら該当の step を直す。

| # | 問い | 推奨 | 決める人 | 影響する step |
| --- | --- | --- | --- | --- |
| 1 | M0-2 の完了条件「オーナーがモックを承認」を待たずに M1-2 に着手してよいか。`design-mock` skill の web のモックは作られておらず、デザイナの試作（`prototypes/index.html`）と design-system.md の値だけがある | 着手してよい。値は D8 で決まっており、design-system.md にコントラスト比の表もある。オーナーには M1-2 の PR の before / after で見てもらう | ディレクタ（必要ならオーナー） | M1-2 |
| 2 | M1-6 の依存を「M1-5 の後」から外し、M1-5 より先に入れてよいか | 外す。M1-6 を先に入れれば、M1-5 のナビの「進捗」が最初から `/progress` を指せる。逆の順だと M1-5 の間「進捗」が 404 になるか、仮に `/` を指すことになる | ディレクタ（ロードマップを直す） | M1-5・M1-6 |
| 3 | ロードマップの M1-8 の範囲「dotLottie か静止画を出す部品」の dotLottie の部分を M1 で作るか | M1 では作らず、SVG の静止画（と CSS の揺れ）だけにする。D10 でルミの正本は SVG になり、M1 で使う dotLottie が無い（ロボットは消し、紙吹雪はライセンス未確認）。dotLottie の再生は紙吹雪を出す M2-6 で、遅れて読み込む・reduced motion で静止画・失敗で静止画を作る | ディレクタ | M1-8・M2-6 |
| 4 | ルミの `read`（本を読む）と `think`（考える）の SVG を誰がいつ描くか。試作は `idle`・`jump`・`sleepy` だけ | デザイナが M1-8 の着手までに `lumi-read.svg`・`lumi-think.svg` を試作と同じ作り（240 四方・足の裏 y=208・`id` の頭に `lumi-{ポーズ}-`・gzip 後 3KB 以下）で描く。間に合わなければ M1-8 は 3 か所とも `idle` で出し、届いたらポーズの名前を変えるだけの PR を出す | デザイナ | M1-8 |
| 5 | ホームの「再開できる挑戦」を、問題一覧の 1 ページ目（50 件）から探してよいか。挑戦中の挑戦を返す API が無い | M1-7 は一覧の 50 件から探す（公開中の問題は今 1 件で、完成の目安は 30 問）。公開中が 50 件に近づく前に、api の列で `GET /api/user/stats` に挑戦中の挑戦を足す（項目を足すだけなので mobile は壊れない） | ディレクタ | M1-7・api の列 |
| 6 | サイドバーのナビの見た目のデザインが無い（試作は上のヘッダー） | 要件の置き方（左のサイドバー・アイコンだけの幅・下のタブ）で、デザインシステムの部品と色で作り、デザイナが M1-5 の PR のスクリーンショットで確かめる | デザイナ・ディレクタ | M1-5 |
| 7 | ナビの連続学習日数の印を、ルミの顔ではなく明かりの点にしてよいか | 明かりの点にする。顔の SVG がまだ無く、ナビは設定・開始確認にも出るので、キャラクターを出さない画面（B8）に顔が出てしまう | デザイナ・ディレクタ | M1-5 |
| 8 | 品質ゲートの B8 の「XP を出さない画面」に、ナビの XP の累計も入るか。ナビは設定・開始確認にも出る | B8 の XP は「+XP」の表示（得た XP の内訳や増える動き）のことで、ナビの累計は入らないと読む。M2-4 の設計の前に B8 の文を直す | ディレクタ | M2-4（M1-5 は XP を出さないので影響なし） |
| 9 | ホームの「今日の分を終えた人」の定義と、3 状態の見出し・主要ボタンの文言 | [ホームの器](#ホームの器) の表のとおり（今日学習した かつ 今日の単語の復習が 0 枚。予定が入る M6 で置き換える） | ディレクタ | M1-7 |
| 10 | ロゴを変えるか。ロードマップの M1-2 に「ロゴ（`Wordmark.tsx`）」があり、M0-2 の範囲にもロゴがあるが、デザイナの資料にロゴの案が無い | M1-2 は今のロゴ（灯ったマス）の色と光をトークンに替えるだけにする。新しいロゴの案が出たら別の PR | デザイナ | M1-2 |
| 11 | mobile の `design-theme.ts` の「web の globals.css の @theme と同じ値」のコメントを M1-2 で直すか。ロードマップは「mobile は手を入れない」 | 直す（コメントの 1 行だけ）。M1-2 の後は事実でなくなり、次に mobile を触る人が値を信じるため。値は変えない | ディレクタ | M1-2 |
| 12 | 使っていない `kenttaki-bot.lottie` を消すか（decisions.md の Q2。未回答） | 消す（推奨で着手）。M1-8 の PR の本文に「Q2 の推奨で消した。オーナーが使うと決めたら git から戻す」と書く | オーナー | M1-8 |

## 実装ステップ

| step | 内容 |
| --- | --- |
| [step2-web-yellow-green-palette](./tasks/step2-web-yellow-green-palette.md)（M1-2） | `globals.css` をデザインシステムの `@theme` にし、足すトークンを入れる。Rubik。選んだ状態・注意・難易度・正誤の形・`<mark>`・入力欄のフォーカスの手直し。直書きの RGB と admin のプレビューの値 |
| [step3-web-ui-parts](./tasks/step3-web-ui-parts.md)（M1-3） | `Button` / `ButtonLink` / `IconButton` / `Chip` / `SegmentedControl` / `Panel` / `DifficultyBadge` / `ProgressBar`、`/mock/ui`、既存の画面の主要・副・危険のボタンの置き換え |
| [step5-web-global-nav](./tasks/step5-web-global-nav.md)（M1-5） | ルートグループ `(with-nav)`、`AppShell`・`SideNav`・`TopBar`・`BottomTabs`・`NavLinks`・`NavStatus`・`StreakIndicator`・`AvatarMenu`、`logoutAction` の移動、`AppHeader` の削除 |
| [step6-web-progress-route](./tasks/step6-web-progress-route.md)（M1-6） | `/progress`・`/progress/history`、`/history` の 308、リンクと `revalidatePath` |
| [step7-web-home-shell](./tasks/step7-web-home-shell.md)（M1-7） | `(home)/page.tsx`、今日のパネル・ボードの場所、状態の判定の純関数、`PassageListQuery` の `limit` |
| [step8-web-lumi-character](./tasks/step8-web-lumi-character.md)（M1-8） | `public/characters/lumi/`、`Lumi.tsx`、空の状態 2 か所とホームのボードの場所、`kenttaki-bot.lottie` の削除 |
| [step9-web-loading-skeletons](./tasks/step9-web-loading-skeletons.md)（M1-9） | `Skeleton.tsx`、8 つの `loading.tsx`、`DEV_API_DELAY_MS` |
| [step9d-web-loading-wait](./tasks/step9d-web-loading-wait.md)（M1-9d） | ルミの `fly` のポーズ、`LoadingWait`・`LoadingWaitAnnouncer`・`LightDots`、8 つの `loading.tsx` に重ねる待ちの表示、単語帳の 1 回分の骨組み、送信中の `Button` の明かりの点、見本のページ `/mock/loading-wait` |
| [step10-web-remove-memos](./tasks/step10-web-remove-memos.md)（M1-10） | `/memos` の画面・部品・API の呼び出し・Route Handler、`proxy.ts` の公開パス、`zustand` |
| [step13-package-character-3d-export](./tasks/step13-package-character-3d-export.md)（M1-13。**閉じた**、O17） | `packages/character-3d`（3D のモデル・ポーズの値・ジャンプの 15 コマの表・SwiftShader で WebP に書き出すスクリプト・見本のページ）、`idle`・`jump`・`cheer` の静止画とジャンプのシートとコマの表を `apps/web/public/characters/lumi/` に書き出す |
| [step14-web-lumi-svg-parts](./tasks/step14-web-lumi-svg-parts.md)（M1-14） | デザイナの 11 ポーズの静止画（部品に分けた SVG）、静止画から動く版を作る `apps/web/scripts/` のスクリプトと作り直し忘れのテスト、`lumi-poses.ts`（`LUMI_POSES`）、見本のページ `/mock/lumi` |
| [step15-web-lumi-motion-svg](./tasks/step15-web-lumi-motion-svg.md)（M1-15） | `Lumi.tsx` の `isAnimated` と `<picture>`（動きを減らす設定では静止画）、`isFloating` と `animate-bob` を消す、`Lumi.test.tsx` の出し分け |
| [step16-web-design-gallery](./tasks/step16-web-design-gallery.md)（M1-16） | `/design`（ルミの全部のポーズの動く版と静止画、演出の部品の一覧 `EFFECT_SAMPLES`）、サイドメニューの「デザイン」、出す条件の `SHOW_DESIGN_MENU` |

各 step の PR は [品質ゲート](../../relaunch/director/quality-gate.md) の PR 本文のテンプレートで出す。本文の最初に step の ID（`M1-2` など）を書く（A1）。
