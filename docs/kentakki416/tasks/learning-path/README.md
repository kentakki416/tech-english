# 学習パス（XP・ボード・ジャンプ・プランの土台・連続日数の救済）

ロードマップの M2「XP・学習パス・ジャンプ」の設計。読解の提出と単語帳の答えに XP を付け、ホームに学習パスのボード（ユニットとマスの並び）を置き、文法のマスを終えてホームに戻るとルミが次のマスへ跳び、終えたマスが灰色から黄緑に変わる。後のマイルストーン（M5 の上限・鍵・広告）が最初から使えるように、Free / Pro のプランの土台も入れる。統括の決定 D6 に従い、予定外に休んだ日に自動で効く連続日数の救済もこの時期に入れる。

**O16（2026-12-05）で、ボードは文法の章の 1 本道にした**（`relaunch/decisions.md` の D68〜D71）。1 ユニット = 文法の 1 章で、マスは本の順に読む節 → 解く節 → 章末テスト（ユニットの最後。報酬のマス）。読解は読みたい記事を自分で選び、単語は毎日の復習にして、どちらもボードのマスを埋めない。XP・連続日数・週の目標には今のまま数える（D69）。M2-2（#172）で作った読解と単語のマスと「準備運動」のユニットは M2-2r で外し（D70）、文法のユニットは M3-7a（パスを教材のカタログから組む）と M3-7b（文法の活動でマスを埋める）で入る（文法の解説書の設計書）。本番に出す前なので準備運動は消してよく、「公開したユニットとマスを消さない・差し込まない」決まりは公開の後から効かせる（D34 (1) を改めた）。

このドキュメントは **仕様（What）** と **設計（How）** を分けて記述する：

- **仕様**：ユーザーから見える挙動・ルール・データの意味
- **設計**：実装にあたっての技術的な選択と制約

## 関連 spec

- [`../../relaunch/director/roadmap.md`](../../relaunch/director/roadmap.md) — M2 の各 step の目的・範囲・完了条件の正本。この spec の step はここの ID（M2-N）に対応する。M2-9・M2-10 はこの spec で足す案（[未決 3](#未決事項)）
- [`../../relaunch/director/product-requirements.md`](../../relaunch/director/product-requirements.md) — 学習パス・ジャンプ・XP の付け方・キャラクター・無料 / 有料の境界の要件の正本
- [`../../relaunch/decisions.md`](../../relaunch/decisions.md) — D4（案 B と `learning_path_completions` テーブル、XP は毎回計算）・D6（連続日数の救済）・D7（炎・ランキング・ハート・通貨を入れない）・D9（マスが黄緑に変わるのは踏み切ったとき）・O12〜O14（D10 を改めた。報酬の箱は蛍籠）・O17（O12〜O14 の 3D を改めた。ルミと蛍籠は部品に分けた 2D の SVG を CSS と Web Animations で動かし、ジャンプは `idle` と `jump` の SVG の切り替えとつぶれと伸び）・D74（2D のルミの作り方）・D38（本番で Lottie を使わない）・D44（演出は実際のアプリの画面録画で確かめる）・D3（プランのテーブル）。オーナーの Q7・Q9 はこの spec では番号で参照するだけ
- [`../../relaunch/engineering/learning-path-design.md`](../../relaunch/engineering/learning-path-design.md) — 案 B の技術設計。この spec で変えたところは [資料の食い違いと採ったもの](#資料の食い違いと採ったもの)
- [`../../relaunch/design/learning-path-motion.md`](../../relaunch/design/learning-path-motion.md) — **マスの形・3 状態の見た目・並べ方・ジャンプの時間とイージング・音・動きを減らす設定の正本**。この spec は値を写さず、ここを参照する
- [`../../relaunch/design/character.md`](../../relaunch/design/character.md) — ルミのポーズと画面の対応の正本
- [`../../relaunch/design/screens.md`](../../relaunch/design/screens.md) — ホームの区画（パス・今日のパネル）の見た目
- [`../../relaunch/analysis/recommendations.md`](../../relaunch/analysis/recommendations.md) — マスの種類・状態・遷移、完了の後の画面の順、救済・週のミッション・節目の提言
- [`../../relaunch/ads/engineering-requirements.md`](../../relaunch/ads/engineering-requirements.md) — プランの持ち方（R1〜R6・R9）の要求。M2-3 はここを満たす
- [`../../relaunch/director/quality-gate.md`](../../relaunch/director/quality-gate.md) — PR をマージする基準（項目の番号 A1〜G9 をこの spec でも使う）
- [`../design-foundation/README.md`](../design-foundation/README.md) — M1 で作るナビ（`NavStatus`）・ホームの器（`TodayPanel`・`BoardPlaceholder`）・ルミの部品（`Lumi`）・共通の部品。M2 はこれらを前提にする
- [`../learning-record/README.md`](../learning-record/README.md) — 学習した日・連続学習日数・週の範囲（月曜始まり）の定義の正本。救済で連続日数の数え方を足す（[連続日数の救済](#連続日数の救済)）
- [`../reading-practice/README.md`](../reading-practice/README.md) — 提出・結果画面。結果画面に XP とパスの完了を足す
- [`../vocabulary-cards/README.md`](../vocabulary-cards/README.md) — 単語帳の 1 回分（最大 10 枚）とふりかえり。ふりかえりに XP とパスの完了を足す
- [`../user-behavior-events/README.md`](../user-behavior-events/README.md) — 行動イベントの仕組み。M2-8 で学習パスのイベントを足す
- [`../grammar/README.md`](../grammar/README.md) — 文法の解説書。節の完了・章末テスト・パスの文法のユニット（M3-7a・M3-7b）。O16 の後は、ボードのユニットとマスの並びは教材のカタログから組む
- **この spec が正本のもの**：`learning_path_completions` テーブル・`user_subscriptions` テーブル・`user_plan_changes` テーブル・`streak_rescues` テーブル、`@repo/domain` の XP の規則（`XP_RULES`）・学習パスの規則（`PATH_TILE_KINDS`・`resolvePathProgress`）・プラン（`PLANS`・`PLAN_LIMITS`・`resolvePlan`・`getEntitlements`）・救済（`STREAK_RESCUE_*`）、`GET /api/path`・`POST /api/path/celebrations`・`GET /api/user/plan`、学習の報酬のレスポンス（`rewards`）

## 目次

- [仕様](#仕様)
  - [この機能で変わること](#この機能で変わること)
  - [XP](#xp)
  - [学習パスの形](#学習パスの形)
  - [マスの種類と完了の条件](#マスの種類と完了の条件)
  - [マスの状態](#マスの状態)
  - [文法のユニット](#文法のユニット)
  - [ジャンプの演出](#ジャンプの演出)
  - [完了の画面](#完了の画面)
  - [連続日数の救済](#連続日数の救済)
  - [連続日数の節目](#連続日数の節目)
  - [プラン](#プラン)
  - [計測するイベント](#計測するイベント)
- [設計](#設計)
  - [step と ID の対応](#step-と-id-の対応)
  - [依存と並行](#依存と並行)
  - [2 名の分担と migration の順番](#2-名の分担と-migration-の順番)
  - [ぶつかりやすい場所と約束](#ぶつかりやすい場所と約束)
  - [学習を 1 つ終えたときの処理](#学習を-1-つ終えたときの処理)
  - [XP の持ち方](#xp-の持ち方)
  - [学習パスの定義の持ち方](#学習パスの定義の持ち方)
  - [マスを埋める規則](#マスを埋める規則)
  - [進捗の持ち方](#進捗の持ち方)
  - [現在地・取り残し・鍵の決め方](#現在地取り残し鍵の決め方)
  - [演出を見せたかの記録](#演出を見せたかの記録)
  - [報酬のレスポンス](#報酬のレスポンス)
  - [プランの土台](#プランの土台)
  - [救済の持ち方](#救済の持ち方)
  - [web の作り](#web-の作り)
  - [イベント](#イベント)
  - [テスト](#テスト)
  - [資料の食い違いと採ったもの](#資料の食い違いと採ったもの)
  - [M2 で作らないもの](#m2-で作らないもの)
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
| M2-1 | 見た目は変わらない。api が XP の累計と今週の XP、結果・単語帳の答えごとの得た XP と内訳を返すようになる |
| M2-2 | （マージ済み。O16 の前の形）見た目は変わらない。読解の提出と単語帳の答えで、準備運動のユニットの現在地のマスが埋まる |
| M2-2r | 見た目は変わらない。読解の提出と単語帳の答えではマスが埋まらなくなり、準備運動のユニットが無くなる。`GET /api/path` は文法のユニットが入る M3-7a まで空 |
| M2-3 | 見た目は変わらない。開発者がコマンドでユーザーを Pro にでき、api がプランと今日の残りの数を返す |
| M2-4 | ナビに XP の累計が出る。結果画面と単語帳のふりかえりに「+XP」と内訳が出る |
| M2-5 | ホームのボードの場所に文法の章の学習パスが出る。現在地にルミが立ち、「続きから」が現在地の文法のマス（節のページ）を開く。挑戦中の読解はボードの上に知らせる |
| M2-6 | 文法のマスを終えてホームに戻ると、ルミが跳び、終えたマスが黄緑になる。ユニット（章）を終えると報酬のマスの蛍籠が開く |
| M2-7 | 読解の結果画面とふりかえりを完了の区画にする（ルミの反応・見出し・一言、その日の最初の学習なら「連続 N 日目」、出る順の動き。D80 (4)）。マスの進みと「ボードに戻る」は出さない（文法の完了の画面〈M3-5・M3-6〉が出す） |
| M2-8 | 見た目は変わらない。マスの完了・ユニットの完了・演出を見たことが行動イベントとして記録される（マスが埋まるのは M3-7b の後） |
| M2-9 | 学習しなかった日があっても、救済が残っていれば連続日数が切れない。連続 7 日ごとに救済が 1 つ増える（最大 2 つ） |
| M2-10 | ナビ・ホームに救済の残りが出る。救済が効いた翌日にホームで知らせる。連続 7・30・100・365 日の日は結果・ふりかえりで大きめに祝う |

### XP

学んだ量と質のごほうび。下がらない（ソースの削除で元の記録が消えたときだけ減る。[XP の持ち方](#xp-の持ち方)）。順位は付けない（D7）。レベルは入れない（要件の「判断の記録」#13）。

| 活動 | XP | M2 で付くか |
| --- | --- | --- |
| 読解の問題を提出（初めての問題） | 10 + 正解した設問 1 つにつき 5 | 付く |
| 読解の問題を提出（解いたことのある問題） | 5 + 正解した設問 1 つにつき 2 | 付く |
| 単語帳で 1 枚答える | 1 | 付く |
| ユニットを完了 | 20 | 付く |
| 文法の節を完了 | 5 + 確認問題の正解 1 つにつき 2 | M3-2 |
| 文法の章末テストを完了 | 10 + 正解 1 つにつき 2 | M3-2 |

- 値は要件の初期値。`@repo/domain` の 1 か所の定数（`XP_RULES`）に置き、公開の前に直す
- 「初めての問題」は、その問題で最初に提出した挑戦。途中でやめた・期限が切れた挑戦は数えない
- アシスト（和訳・単語の意味・読み上げ）を使っても減らさない。制限時間を超えても減らさない
- 単語帳で「今日の分ではないカード」に届いた答え（保存されない答え）には付かない
- **出す場所**：ナビの外に累計（藤色。[screens.md](../../relaunch/design/screens.md#全画面に共通すること)）、結果画面と単語帳のふりかえりに得た XP と内訳。今週の XP と推移は M6-4 で進捗に出す
- 解答中・単語帳のカードをめくっている間は「+XP」を出さない（B8）。ナビの累計は B8 の対象外とする（design-foundation の未決 8 の推奨どおり）

### 学習パスの形

- **パスはユニットの並び、ユニットはマスの並び。** 縦に続く 1 本の道で、マスは左右に少しずつずれて並ぶ（見た目は [learning-path-motion.md](../../relaunch/design/learning-path-motion.md)）
- **パスは文法の 1 本道**（O16・D68）。1 ユニット = 文法の 1 章。マスは本の順に、読む節 → 解く節 → 章末テスト（ユニットの最後。報酬のマス）。基礎編は 1 章 5 マス・約 50 分（1 週間に 1 ユニットの見当）。読解と単語のマスは無い
- ユニットの見出しの帯に「ユニット 1」、章の名前、進み具合のバー、「文法ガイド」（章のトップへ。M3-3 と M2-5 の後の方）
- 現在地のマスにルミが立つ。完了したマスは黄緑、まだのマスは灰色
- 各マスに種類のアイコン（読む節は開いた本、解く節は鉛筆、章末テストは星）と、押すと出る名前・所要時間（「受動態の基本（約 9 分）」）
- 完了したマスを押すと同じ節・章末テストをもう一度開ける（復習）
- まだのマスを押すと「前のマスを終えると開きます」を小さく出す（中は開かない）。棚（`/grammar`）からは順番に関係なく読め、確認問題も解ける（O3）
- ホームの主要ボタン「続きから」は、現在地のマスを開く。見える章のマスを全部終えたとき、見える章が無いときは「読みたい記事を選ぶ」（`/passages`。D71 (1)）
- 全員が同じ並び（教材の本の順）を進む

### マスの種類と完了の条件

| 種類 | マスが指すもの | 完了の条件 | 所要時間の目安 |
| --- | --- | --- | --- |
| 文法の節（読む節・解く節） | 決まった 1 つの節 | 現在地のときに、その節を完了する（確認問題に全部答え、1 回目に間違えた問題をもう 1 回解いてから「この節を完了する」。文法の解説書の設計書の「節の完了」） | 節の `minutes` |
| 文法の章末テスト | 決まった 1 つの章 | 現在地のときに、章末テストに全部答えて採点する（正誤は問わない） | テストの `minutes` |

- 1 回の活動が条件を満たして埋めるマスは 1 つだけ。その後に、棚で先に終えていた節・章末テストのマスを続けて埋めることはある（[マスを埋める規則](#マスを埋める規則)）
- **読解の提出と単語帳の答えはマスを埋めない**（D69 (4)）。確認問題の答えもマスを埋めない
- 過去の記録ではマスを埋めない。M3-7b を入れた後の節の完了・章末テストの採点だけが数える（要件の「判断の記録」#14。既存のユーザーにもジャンプを体験してもらう）。XP の累計には過去の記録も入る

### マスの状態

見た目は [learning-path-motion.md の「マスの 3 状態」](../../relaunch/design/learning-path-motion.md#マスの-3-状態)。分析の提言の 7 状態のうち、M2 で出すのは 3 つ。

| 状態 | 意味 | 押したとき | 基礎編（M3）で出るか |
| --- | --- | --- | --- |
| 完了 `completed` | 終えた | 中身をもう一度（復習）。状態は変わらない | 出る |
| 現在地 `current` | 次にやるマス | 中身を開く | 出る |
| 未到達 `upcoming` | まだ順番が来ていない | 「前のマスを終えると開きます」 | 出る |
| 鍵 `locked` | Pro だけのマス（Free の人） | Pro の案内と「飛ばして先へ」（M5-4） | 出ない（基礎編は Free。中級編の確認問題・章末テストで出る） |
| 取り残し `stranded` | パスの定義の変更で、現在地より前に差し込まれたまだのマス | 中身を開く（文法のマスは現在地のときだけ埋めるので、開いて終えても埋まらない） | 出ない（公開した章の節を足さない。D70） |

```mermaid
stateDiagram-v2
  state "未到達" as Upcoming
  state "現在地" as Current
  state "完了" as Done
  state "鍵" as Locked
  state "取り残し" as Stranded
  [*] --> Upcoming
  Upcoming --> Current: 前のマスが完了
  Upcoming --> Locked: 順番が来たが Pro のマス（Free の人。M5-4）
  Locked --> Current: Pro に切り替えた
  Current --> Done: 完了の条件を満たした
  [*] --> Stranded: 定義の変更で現在地より前に差し込まれた
  Stranded --> Done: 中身を終えた
  Done --> Done: もう一度解いても変わらない
```

- 途中（始めたが終えていない）・完了（満点）は出さない（[M2 で作らないもの](#m2-で作らないもの)）。読解の挑戦中は、ボードの上の知らせで示す（M2-5。D71 (1)）
- 鍵のマスを「飛ばして先へ」で進んでも、そのマスは完了にせず鍵のまま残す（分析の提言。M5-4 で作る）

### 文法のユニット

M2 の「準備運動」のユニット（読解と単語の 5 マス）は O16 で無くした（M2-2r。D70）。ボードのユニットは、教材のカタログの本の順で、公開した章（ローカルは下書きも）を先頭から続く分だけ並べる（M3-7a）。

| 順 | マス | 例（ユニット 6 受動態） | 所要時間 |
| --- | --- | --- | --- |
| 1 | 文法の節（読む） | 6-1 受動態の基本 | 節の `minutes` |
| 2 | 文法の節（読む） | 6-2 時制と助動詞の受動態 | 同上 |
| 3 | 文法の節（読む） | 6-3 by と決まった言い回し | 同上 |
| 4 | 文法の節（解く） | 6-4 練習 | 同上 |
| 5 | 文法の章末テスト（ユニットの最後。報酬のマスで、閉じた蛍籠が置いてある） | 第 6 章 章末テスト | テストの `minutes` |

- 新しいユーザーは 1 章の 1 つめの節から始まる。見える章を全部終えた人には「すべての章を終えました」と出し、主要ボタンは「読みたい記事を選ぶ」にする（全部完了の状態）
- 見える章が無い（本番で文法の章を 1 つも公開していない）ときは、ボードの場所に「文法の章を準備しています」と出し、主要ボタンは「読みたい記事を選ぶ」にする
- 公開の後は、公開した章の節を足す・消す・並べ替えない（終えた人のユニットの完了と XP が変わるため。M3-7a のテストで止める）。章は本の順に公開する

### ジャンプの演出

| 項目 | 要件 |
| --- | --- |
| いつ | マスを完了した後、**ホームに戻ったとき** に 1 回だけ。完了の画面では「+XP」とルミの反応だけを出す |
| 動き | [learning-path-motion.md の「ジャンプの動き」](../../relaunch/design/learning-path-motion.md#ジャンプの動き)。ルミが踏み切った瞬間に終えたマスが黄緑になる（D9）。約 1 秒 |
| 何マスも進んだとき | 1 マスずつ順に跳ぶ。3 マスを超える分は、最後の 1 マスだけ跳び、それより前はまとめて色を変える（長さと C8 の関係は [未決 13](#未決事項)） |
| ユニットの完了 | 最後のマス（報酬のマス）を終えたら、跳んだ着地から蛍籠が開き（1.2 秒の書き出したコマ送り）、籠からホタル（CSS の光の粒）が出て、ルミが喜び、見出しの帯のバーが 100% になり ✓。パスの最後のマスでは、ルミはその場で跳び、籠の横で見上げてから喜ぶ。2 秒以内（[learning-path-motion.md の「ユニットを終えたとき」](../../relaunch/design/learning-path-motion.md#ユニットを終えたとき)） |
| 音 | 点灯と着地の 2 つ。効果音のオン / オフに従う |
| 止め方 | 演出の途中で画面を押す・キーを押すと最後の状態まで飛ぶ。`prefers-reduced-motion` では跳ばず、色だけ変える |
| 一度だけ | 同じ完了で 2 回演出しない。別のブラウザ・端末でも出ない（サーバーで覚える） |
| 読み上げ | 演出の後に「『受動態の基本』を完了しました。次は『時制と助動詞の受動態』です」 |

演出の途中で画面を離れたら「見せた」と記録しない（次にホームを開いたときにもう一度演出する）。

### 完了の画面

分析の提言の「結果 → 得た XP → 連続日数（その日の最初の 1 回だけ）→ ボードに戻ってジャンプ」の順にする。ボードに戻る流れは、マスを埋める文法の完了の画面だけにある（O16。D69 (5)）。

4 つの画面とも、上に同じ形の**完了の区画**（[relaunch/design/completion-screen.md](../../relaunch/design/completion-screen.md)。D80 (4)）を置く。並びはルミの反応 → 見出し → 一言 → 得たもの 3 つの札 → XP の内訳 1 行 → 連続日数（その日の最初だけ）→（文法だけ）マスの進みと「次は」→ 主要ボタン。1.5 秒以内に出終わり、押せば最後の状態まで飛ぶ。動くのは提出・完了の直後だけ（D80 (7)）。札と骨組みは M2-4、ルミ・見出し・一言・連続日数・動き（`CompletionHero`）は M2-7 が作る。

| 画面 | 足すもの | 主要ボタン |
| --- | --- | --- |
| 読解の結果（`/attempts/[id]/result`） | 札（正解・得た XP・時間）と内訳（M2-4）、ルミの反応・見出し・一言（M2-7）、その日の最初の提出なら「連続 N 日目」（M2-7）、点が低いときは「間違えた N 問の解説を見る」（M2-7）、節目と救済（M2-10） | 今のまま（「次の問題を解く」。M4-2 で「次の記事を選ぶ」にする） |
| 単語帳のふりかえり | 札（覚えた・まだ・得た XP）と内訳（M2-4）、ルミの反応・見出し・一言（覚えた割合で 3 つ。M2-7）、連続日数・今日の残りの枚数（M2-7）、節目と救済（M2-10） | 「もう 1 回」。今日の残りが 0 枚なら「ホームへ」（D80 (11)） |
| 文法の節の完了の区画（M3-5） | 札（1 回目の正解・得た XP・時間）、ルミの反応、連続日数、「マスを 1 つ進めました」（パスのマスが埋まったとき）、「次は」 | マスが埋まったら「ボードに戻る」、埋まらなかったら「次の節へ」 |
| 文法の章末テストの結果（M3-6） | 札（正解・得た XP・時間）、ルミの反応、連続日数、マスの進み（ユニットを終えたら「ユニットを完了しました」。合格の印がまだなら「6 章のマスをすべて終えました」。D80 (5)） | マスが埋まったら「ボードに戻る」 |

ルミの反応（[character.md](../../relaunch/design/character.md#画面と場面の対応)）：

| 正答 | ポーズ | 見出し | 一言 |
| --- | --- | --- | --- |
| 全問正解 | `celebrate`（2 回跳ねて光の粒。短い 1 音） | 全問正解 | 根拠まで正しく読めています |
| 半分以上 | `cheer`（1 回跳ねる） | よく読めました | 間違えた 1 問の根拠を確かめておきましょう |
| 半分未満 | `oops` からうなずいて `encourage`（励ます） | おつかれさまでした | 根拠の文を見直すと、次はもっと読めます |
| 単語帳・全部覚えた | `celebrate`（短い 1 音） | 全部覚えていました | この調子で、明日の分も続けましょう |
| 単語帳・半分以上 | `cheer` | 今日の単語を進めました | まだの 2 語は、明日もう一度出ます |
| 単語帳・半分未満 | `oops` からうなずいて `encourage` | おつかれさまでした | まだの 9 語は、明日もう一度出ます |

- 責める言葉（「不正解」「WRONG」）を使わない
- ルミは解答中・カードをめくっている間には出さない（B8）
- 「マスを進めました」と「ボードに戻る」の部品（`PathProgressNote`・`BOARD_HREF`）は M3-5 が作る。完了の区画（`CompletionHero`）・ルミの反応（`LumiReaction`）・連続日数の行（`StreakNote`）は M2-7、札（`CompletionStats`）は M2-4 が作り、M3-5・M3-6 も使う

### 連続日数の救済

統括の決定 D6。学習しなかった日があっても、救済が残っていれば連続日数を切らない。

| 規則 | 内容 |
| --- | --- |
| 持てる数 | 最大 2 つ |
| 増える | 連続日数が 7 の倍数（7・14・21 …）に達した日に 1 つ（2 つ持っていれば増えない）（[未決 2](#未決事項)） |
| 効く | 学習しなかった日（今日より前）が、救済の残りの数以内なら、その日を「お休み」にして連続を切らない。自動で効き、選ばせない |
| 効かない | 学習しなかった日が続いて、残りの数より多いとき。そのときは切れ、救済は減らさない |
| 日数の数え方 | お休みの日は連続を切らないが、連続日数には足さない（12 日続けて 1 日お休み、翌日学ぶと 13 日） |
| 今日 | 今日まだ学んでいなくても切れない（今と同じ） |
| カレンダー | お休みにした日は学習時間 0 のまま、救済の印を付ける（M2-10。進捗のカレンダーの印は M6-3 で） |
| 予定の休む日 | 予定（M6）で決めた休む日は救済を使わずに切らない。M6-1 で足す |

- 救済が効いた翌日（または効いた日の後に初めて開いた日）に、ホームで「昨日はお休みとして連続日数を守りました（救済 残り 1）」と 1 回だけ知らせる（M2-10）
- 救済の印は藤色（XP と同じく黄緑と分ける）。炎は使わない（D7）。文言の「救済」はディレクタが直してよい

### 連続日数の節目

| 節目 | 出す場所 | 大きさ |
| --- | --- | --- |
| 連続 7・30・100・365 日に達した日の最初の学習 | 結果画面・単語帳のふりかえり（M2-10） | 大：画面に重ねる、ルミの `proud`（動く SVG）、光の粒、2 秒以内、押せば閉じる |
| ユニットの完了 | ホームのボード（M2-6） | 大：蛍籠が開き、ホタル（光の粒）とルミの `celebrate` |

- 普段の完了（毎回）は小さく、1 日 1 回の連続日数は中くらい、節目だけ大きく（分析の提言の原則 6）
- `prefers-reduced-motion` では光の粒を出さず、蛍籠は開いた形の静止画、ルミは表情と文だけにする
- 節目をバッジとして残すかは後で（P2）

### プラン

M2 ではユーザーに見えない土台だけを作る。出し分け（上限・鍵・広告）は M5。

| 規則 | 内容 |
| --- | --- |
| プラン | Free と Pro の 2 つ。行が無いユーザーは Free（D3） |
| 切り替え | 当面は決済をつながず、開発者がコマンドで切り替える。期限つきの Pro もできる |
| 履歴 | プランの変更は必ず履歴に残す |
| 判定 | 「何ができるか」と上限の数は `@repo/domain` の 1 か所で決め、api が web に返す。web は自分で判定しない |
| 上限の値 | O7（推奨どおり）と D48 (2)：新しい問題 1 日 2 問・単語帳 200 枚・単語の復習 1 日 20 枚 |
| 全員 Pro の期間 | オーナーの Q9 で決まる。期間を env で渡せるようにだけしておく |
| 開発用のユーザー | alice は Free、bob は Pro（seed） |

### 計測するイベント

| イベント | いつ | 値 |
| --- | --- | --- |
| `path_tile_completed` | マスが埋まった | `tile_key`、`tile_kind`、`unit_key`、`activity`（`grammar_section_completion` / `grammar_test_submission` / `auto`。`auto` は棚で先に終えていて続けて埋めたマス） |
| `path_unit_completed` | ユニットの最後のマスが埋まった | `unit_key` |
| `path_celebration_viewed` | マスの演出を見た（演出を見たことを api が受けた） | `tile_key` |
| `streak_rescue_earned` | 救済が増えた（M2-9） | `streak`（その日の連続日数） |
| `streak_rescue_used` | 救済が効いた（M2-9） | `rescued_date` |

---

## 設計

### step と ID の対応

step のファイル名の番号は、ロードマップの `M2-N` の `N` にそろえる（design-foundation と同じ）。

| ID | step | 題 | 列 |
| --- | --- | --- | --- |
| M2-1 | [step1-api-xp](./tasks/step1-api-xp.md) | XP の記録と集計（学習を 1 つ終えたときの処理と報酬のレスポンス） | api |
| M2-2 | [step2-api-learning-path](./tasks/step2-api-learning-path.md) | 学習パスの定義と進み具合（マージ済み。O16 の前の形） | api / DB |
| M2-2r | [step2r-api-path-remove-reading-vocabulary](./tasks/step2r-api-path-remove-reading-vocabulary.md) | 学習パスから読解と単語のマスを外す（D70） | api / DB |
| M2-3 | [step3-api-plan-foundation](./tasks/step3-api-plan-foundation.md) | プランの土台 | api / DB |
| M2-4 | [step4-web-xp-display](./tasks/step4-web-xp-display.md) | XP の表示 | web |
| M2-5 | [step5-web-path-board](./tasks/step5-web-path-board.md) | ホームのボード | web |
| M2-6 | [step6-web-jump-motion](./tasks/step6-web-jump-motion.md) | ジャンプの演出 | web |
| M2-7 | [step7-web-result-path-progress](./tasks/step7-web-result-path-progress.md) | 結果・ふりかえりにルミの反応と連続日数を出す | web |
| M2-8 | [step8-api-path-events](./tasks/step8-api-path-events.md) | 学習の行動イベント | api |
| M2-9 | [step9-api-streak-rescue](./tasks/step9-api-streak-rescue.md) | 連続日数の救済（**ロードマップに足す案**） | api / DB |
| M2-10 | [step10-web-streak-rescue-milestones](./tasks/step10-web-streak-rescue-milestones.md) | 救済と節目の表示（**ロードマップに足す案**） | web |
| M2-11 | [step11-web-firefly-cage-2d](./tasks/step11-web-firefly-cage-2d.md) | 蛍籠（報酬の箱）を 2D で作る | web（`FireflyCage.tsx`・`globals.css`） |

### 依存と並行

```mermaid
flowchart LR
    subgraph M1["M1（前提）"]
        m15["M1-5 ナビ"]
        m17["M1-7 ホームの器"]
        m18["M1-8 ルミ"]
    end
    subgraph api["api / DB の列"]
        m21["M2-1 XP"]
        m22["M2-2 パス<br/>migration"]
        m23["M2-3 プラン<br/>migration"]
        m29["M2-9 救済<br/>migration"]
        m28["M2-8 イベント"]
    end
    subgraph web["web の列"]
        m24["M2-4 XP の表示"]
        m25["M2-5 ボード"]
        m26["M2-6 ジャンプ"]
        m27["M2-7 結果"]
        m210["M2-10 救済と節目"]
    end

    m21 --> m22 --> m29
    m22 --> m28
    m22 -. migration の順 .-> m23 -. migration の順 .-> m29
    m21 --> m24
    m15 --> m24
    m22 --> m22r["M2-2r 読解と単語のマスを外す<br/>migration"]
    m22r --> m37a["M3-7a パスを章から組む"]
    m37a --> m25
    m34["M3-4 節のページ"] --> m25
    m17 --> m25
    m18 --> m25
    m25 --> m26
    m24 --> m27
    m29 --> m210
    m26 --> m210
    m27 --> m210
```

| ID | 依存 | 並行 | 担当の案 |
| --- | --- | --- | --- |
| M2-1 | この設計書 | ✅ M1 の web の step・M2-3。migration が無いので、ほかの migration の PR と同時に開いてよい | B |
| M2-2 | M2-1（`learning-activity-service` と報酬のレスポンス） | ✅ web の列。△ migration（M2-3・M2-9・M3-2・M6-1 の PR と同時に開かない） | B |
| M2-3 | この設計書 | ✅ M2-1・web の列。△ migration（M2-2 のマージの後に PR を開く） | B（3 人目がいれば 3 人目） |
| M2-4 | M2-1、M1-5 | ✅ M2-5 | A |
| M2-2r | M2-2 | △ migration（M3-2 などと同時に開かない） | B（エンジニア L） |
| M2-5 | M2-2r・M3-7a（着手）、M3-4（マージ）、M1-7、M1-8、M2-11 | ✅ M2-4 | A |
| M2-6 | M2-5 | ✅ M2-7（触るファイルが重ならない） | A |
| M2-7 | M2-4、M1-12b（#192） | ✅ M2-6 | A |
| M2-8 | M3-7b（マスを埋める活動が無いうちはイベントが出ない） | ✅ すべて（migration なし） | B |
| M2-9 | M2-2（`recordLearningActivity`） | △ migration（M2-3 のマージの後） | B |
| M2-10 | M2-9、M2-6（光の粒の部品）、M2-7（連続日数の行）、M1-15（動く SVG のルミ） | ✅ M3 の web の step | A |

- O16 の後の順（D71）：ボード（M2-5）は文法の api（M3-9・M3-7a）と節のページ（M3-4）の後。M2-7 はボードに依らない。担当の順はロードマップの「担当の列」と引き継ぎが正
- M2-3 は M2-1・M2-2 に依存しない（プランはパスの鍵に使うが、鍵を描くのは M5-4）。M2-2 の規則は「鍵のユニットのキーの集合」を引数で受け、M2 では空の集合を渡す

### 2 名の分担と migration の順番

ロードマップの担当の列のとおり、A（web）と B（api / DB）に分ける。レビューは列をまたぐ（A の PR は B が、B の PR は A がレビューする）。

| 波 | A（web） | B（api / DB） | 同時に開く PR の migration |
| --- | --- | --- | --- |
| 1 | （M1-5・M1-7・M1-8・M1-9） | M2-1 | なし |
| 2 | （M1 の残り） | M2-2 | M2-2 だけ |
| 3 | M2-4 | M2-3（M2-2 のマージの後に PR） | M2-3 だけ |
| 4 | M2-5 | M2-9（M2-3 のマージの後に PR） | M2-9 だけ |
| 5 | M2-6 と M2-7（どちらから出してもよい） | M2-8 → M3-1 | なし |
| 6 | M2-10 | （M3 の列へ） | ― |

- **migration を作る PR（M2-2・M2-3・M2-9）を同時に 2 つ開かない**（ロードマップの約束・リスク W2）。後からマージする方は main を取り込み、自分の migration を消して `pnpm --filter api db:generate --name=...` で作り直す
- M3-2・M6-1 も migration を作るので、M2-9 のマージより前にこれらの PR を開かない（M3-1 は migration が無いので並べてよい）
- テストの DB は worktree ごとに分ける（D12）。api のテストは接続先の DB を全部 TRUNCATE する

### ぶつかりやすい場所と約束

ロードマップの「ぶつかりやすい場所と約束」に、この機能の分を足す。

| 場所 | ぶつかる step | 約束 |
| --- | --- | --- |
| `apps/api/src/service/attempt-service.ts`・`vocabulary-service.ts` | M2-2・M2-2r・（後で M2-9・M5-1・M5-3） | M2-2 が足した `recordLearningActivity` の呼び出しは M2-2r で外した（D79 (1)）。M2-9 が救済の処理の呼び出しを提出と答えのトランザクションの中に 1 行ずつ足す |
| `apps/api/src/service/learning-activity-service.ts` | M2-1・M2-2・M2-2r・M3-7b・M2-8・M2-9 | M2-1 が作る。B が順番に足す |
| `packages/schema/src/api-schema/learning-activity.ts`（`rewards`） | M2-1・M2-2・M2-9 | 項目を足すだけ。`attempt.ts`・`vocabulary.ts` は M2-1 が `rewards` を 1 行足した後は触らない |
| `apps/api/src/index.ts`（DI） | M2-1・M2-2・M2-3・M2-8・M2-9 | B が順番に進める |
| `apps/api/test/repository/user-delete-cascade.test.ts`・`test/controller/user-owned-data.ts` | M2-2・M2-3・M2-9 | 新しいテーブルを期待の一覧に足す。migration の順と同じ順にマージされる |
| `apps/web/src/components/features/attempt/ResultScreen.tsx`・`vocabulary/SessionReview.tsx` | M2-4・M2-7・M2-10 | A が M2-4 → M2-7 → M2-10 の順に足す |
| `NavStatus`・`StreakIndicator`（M1-5） | M2-4・M2-10・M5-5 | 構造は M1-5 のまま。M2-4 は XP、M2-10 は救済の数を足すだけ |
| `PathBoard.tsx`・`features/path/` | M2-5・M2-6 | M2-5 が作り、M2-6 は演出の部品と `jump-sequence.ts` を足す |
| `apps/web/src/app/globals.css` | M2-5 | 学習パスのトークン（`ring-pulse`・`tile-light`・`bob`・`rounded-tile`・`ease-back`・`ease-travel` など）は M1-2 で入っている。M2-5 が無いものだけ（ユニットの帯・吹き出し・ルミの影・マスの影の色と影）を足す。M2-6 はジャンプを Web Animations API で動かすので `globals.css` を触らない |
| `packages/domain/src/index.ts`・`packages/schema` の barrel | 全部の api の step | ファイル名の順。ぶつかったら並べ直すだけ |

### 学習を 1 つ終えたときの処理

ロードマップの「M2-1 で『学習を 1 つ終えた』ときの処理を 1 か所にまとめ、後の step はそこに足す」を、api の `src/service/learning-activity-service.ts` にする。書く処理と読む処理を分ける。

| 関数 | いつ呼ぶか | 中身 | 足す step |
| --- | --- | --- | --- |
| `recordGrammarPathActivity(activity, repo, deps)` | 節の完了・章末テストの採点の **トランザクションの中** | 現在地のマスを埋め、棚で先に終えていたマスを続けて埋める（文法の活動だけ） | M3-7b が作る。M2-8 がパスのイベントを足す |
| 救済の処理（M2-9） | 読解の提出・単語帳の答え・文法の活動（確認問題の答え・節の完了・章末テストの採点）の **トランザクションの中** | 救済を使う・増やす | M2-9 が 3 つのトランザクションに共通の 1 つの処理として足す（D79 (3)） |
| `getLearningActivityRewards(userId, activity, repo, deps)` | 結果の取得（`GET /api/attempt/:id` の提出済み）と、答え・節の完了・章末テストの採点のレスポンス | 得た XP と内訳・連続日数。`path.completedTiles` は空の配列 | M2-1 が作る。M2-9 が救済と節目を足す |
| `getGrammarPathActivityRewards(userId, activity, repo, deps)` | 節の完了・章末テストの採点のレスポンス | `getLearningActivityRewards` に、この活動で埋まったマスとユニットの完了の XP を足す | M3-7b が作る |

```mermaid
flowchart TB
    submit["submitAttempt（attempt-service）"] -->|tx の中| rescue["救済を使う・増やす（M2-9）"]
    review["reviewVocabularyCard（vocabulary-service）"] -->|tx の中| rescue
    grammar["completeGrammarSection・章末テストの採点（M3-2・M3-10）"] -->|tx の中| path["recordGrammarPathActivity<br/>パスのマスを埋める（M3-7b）"]
    grammar -->|tx の中| rescue
    path --> events["パスのイベント（M2-8。成功の後）"]
    detail["getAttempt（提出済み）"] --> rewards["getLearningActivityRewards"]
    review --> rewards
    rewards --> xp["XP と内訳（M2-1）"]
    rewards --> streak["連続日数・その日の最初か（M2-1）<br/>救済・節目（M2-9）"]
    grammar --> grewards["getGrammarPathActivityRewards（M3-7b）"]
    grewards --> rewards
    grewards --> tile["この活動で埋まったマス・ユニットの完了の XP"]
```

- `LearningActivity` 型は `{ attemptId, kind: "reading_submission" }` か `{ clientReviewId, kind: "vocabulary_review" }`。単語帳の答えは `client_review_id` で `vocabulary_reviews` テーブルの行を引く（今の `saveReview` は行の ID を返さず、保存されない答えもあるため）。M3-2 で文法の活動を足す
- **読解の提出と単語帳の答えはパスのマスを埋めない**（O16・D69 (4)）。M2-2 が作った `recordLearningActivity` は、M2-2r で呼び出しごと外した（D79 (1)。何もしない関数を残さない）。読解・単語・確認問題の答えの配線にはパスの Repository を渡さない（D79 (2)）
- トランザクションの中で書く処理（`recordGrammarPathActivity`・救済）は Result を返さない。業務のエラーが無く、失敗は throw してトランザクションを巻き戻す（`transactionRunner.run` は err を返しても巻き戻さない）
- **書く処理を活動と同じトランザクションに入れる**。パスの完了は活動のときにしか記録しない（[マスを埋める規則](#マスを埋める規則)）ので、節の完了だけ成功してマスの記録が落ちると、そのマスは次の文法の活動まで埋まらない
- **報酬は保存しない。読むたびに記録から求める**。提出が二重に届いたとき（今の `submitAttempt` は 2 回目に保存済みの結果を返す）や、結果画面を開き直したときにも同じ報酬を返すため
- web の提出は submit のレスポンスを捨てて結果画面へ移り、`GET /api/attempt/:id` を取り直す。報酬は `submittedAttemptSchema`（submit と GET で共有）に足すので、mobile が使う submit のレスポンスにも同じ値が載る（項目を足すだけ）

### XP の持ち方

**保存しない。活動の記録から毎回数える**（D4。ロードマップの M2-1 の「XP の記録のテーブル」とは食い違う。[未決 1](#未決事項)）。

| 元 | 数えるもの |
| --- | --- |
| `reading_attempts` テーブル（`status = 'submitted'`） | 初めての提出の数とその正解の合計、解き直しの提出の数とその正解の合計。「初めて」は `(user_id, passage_id)` で `(submitted_at, id)` が一番早いもの（`ROW_NUMBER()`。索引 `reading_attempts_user_id_passage_id_idx`） |
| `vocabulary_reviews` テーブル | 行の数 |
| `learning_path_completions` テーブル + パスのユニット（M3-7a の後は教材のカタログから組む） | 全部のマスが埋まったユニットの数（M2-2。O16 の後は文法のユニットだけ） |

- SQL は数だけを返し、重みを掛けるのは `@repo/domain` の `calculateXpTotal(counts)`。重みを SQL に書かない（`XP_RULES` の 1 か所で変わるように）
- 今週の XP は、今週（`getWeekRange(today)`。月曜始まり）の `study_date` の活動だけを同じように数える。「初めて」の判定は全期間で行ってから今週に絞る。ユニットの完了は最後のマスの `completed_at` をユーザーのタイムゾーンの日付にして今週か見る
- 重みを変えると過去の XP も変わる。公開の前に決め、公開の後は変えない（リスク D2）。ソースの削除で挑戦が消えると XP も減る（学習時間も同じく減るので食い違わない。リスク D1）
- XP のためだけの索引は足さない。`summarizeTotals` と同じく 1 ユーザー分を数えるだけ（実装のときに実行計画を PR に載せる）
- `GET /api/user/stats` に `xp: { this_week, total }` を足す。`getUserStats` は admin のユーザーの詳細（`getAdminUser`）も使うので、admin のレスポンスにも `xp` が載る。足すのは `learningRecordRepository` のメソッドだけなので、admin の Repository の型と DI は変わらない

### 学習パスの定義の持ち方

**パスの定義はテーブルにしない。O16 の後は、ボードのユニットとマスを教材のカタログ（`@repo/grammar-content`。本の順）から組む**（D70。M3-7a）。admin でマスを並べる画面は作らない。

| 名前 | 置き場所 | 中身 |
| --- | --- | --- |
| `PATH_TILE_KINDS` | `packages/domain/src/const/learning-path.ts` | `["grammar_section", "grammar_test"]`（M2-2r で読解と単語を外す）。DB の CHECK と `z.enum` の元 |
| `PATH_TILE_STATES` | 同上 | `["completed", "current", "locked", "stranded", "upcoming"]`。`locked`・`stranded` は基礎編では返さないが、後で enum を変えないように最初から入れる |
| `PathUnitDefinition` / `PathTileDefinition` | `packages/domain/src/types/learning-path.ts` | ユニット：`key`（章のキー）・`chapterKey`・`title`・`description`・`tiles`。マス：`key`・`kind`・`title`・`minutes`・`sectionKey` と節の種類（読む / 解く）または `chapterKey`。ユニットの求めるプラン（`requiredPlan`）は M5-4 で足す |
| ユニットを組む関数 | api の `src/lib/learning-path.ts`（M3-7a） | カタログの公開した章（ローカルは下書きも）を本の順で先頭から続く分だけ、節の順 + 章末テストのマスにする |

- M2-2 の `LEARNING_PATH_UNITS`（準備運動）と `VOCABULARY_TILE_REVIEW_COUNT` は M2-2r で消す。M3-7 の設計にあった `GRAMMAR_PATH_UNITS`（章ごとのマスの並び）は作らない（読解・単語のマスを挟まなくなったので、カタログの節の並びを 2 か所に書かない。D70）

**マスのキーの約束**：

- 節のマスのキーは教材の節のキー（`passive-voice.basics`）、章末テストのマスは `{章のキー}.test`、ユニットのキーは章のキー（grammar の README の「キーは一度公開したら変えない」）
- **公開した章の節を足さない・消さない・並べ替えない**（公開の後。D70）。埋まったマスの記録はキーで引き、ユニットの完了の XP はユニットから毎回数えるので、公開した章に節を差し込むと、終えた人のユニットが終わっていないことになり XP が下がる（「XP は下がらない」に反する）。名前・説明・所要時間の変更はよい。M3-7a のテストで、公開した章の節のキーの並びを固定する（公開する章が出たら期待値に足す）。もし組んだユニットに無いキーの記録があっても、表示で無視する（消さない）
- 本番に出す前は決まりを効かせない（M2-2r で準備運動を消したのと同じ。D34 (1) を改めた）

### マスを埋める規則

**文法の活動のとき（節の完了・章末テストの採点のトランザクションの中）に、現在地のマスの条件を見て埋める**（M3-7b）。規則は `@repo/domain` の純粋関数にし、DB・タイムゾーンに触らないので境界を mock なしでテストできる。読解の提出・単語帳の答え・確認問題の答えではボードを動かさない（O16・D69 (4)）。

| 関数 | 入力 | 出力 |
| --- | --- | --- |
| `resolvePathProgress({ units, completions, lockedUnitKeys })` | ユニット・埋まったマス・鍵のユニット | 各マスの状態、現在地のマス、現在地が始まった時刻、全部完了か（M2-2 のまま） |
| `shouldCompleteTile({ activity, tile })` | 現在地のマスと活動の事実 | 埋まるか（真偽）。文法の 2 つの事実だけ（M2-2r で読解と単語の分岐を消し、M3-7b で文法を足す） |
| `shouldAutoCompleteGrammarTile`（M3-7b） | 現在地に来たマスと、その節・章末テストを先に終えているか | 活動なしで続けて埋めるか（真偽） |
| `findUnitCompletedByTile({ progress, tileKey })` / `listCompletedUnits({ progress })` | 進み具合 | そのマスで終わったユニット / 終わったユニットの一覧（ユニットの完了の XP。M2-2 のまま） |

活動の事実（`PathActivityFacts`。M3-7b）：

| 活動 | 事実 | 埋まる条件 |
| --- | --- | --- |
| 節の完了 | `kind: "grammar_section_completion"`、`sectionKey` | 現在地がその節のマス |
| 章末テストの採点 | `kind: "grammar_test_submission"`、`chapterKey` | 現在地がその章の章末テストのマス |

- **1 つの活動で、活動が条件を満たして埋めるマスは 1 つ**。`grammar_activity_id` に一意の索引を張り、同じ活動で 2 つ目を埋めようとしたら索引で止める（続けて埋めるマスは活動を持たない）
- **棚で先に終えていた節・章末テストのマス**：現在地に来たマスの節（章末テスト）をもう終えていれば、文法の活動のときに、活動の前にも後にも同じ時刻で続けて埋める（`activity = auto`）。未到達のうちに埋めると現在地が先へ飛び、間のマスが取り残しになるので、現在地のときだけ埋める。マスの数を上限に止める
- **鍵のマス**：Free の人の鍵のユニットのマスは現在地にしない（飛ばす。M5-4 で鍵を出す）。基礎編の間は `lockedUnitKeys` に空の集合を渡す
- **過去の記録では埋めない**：活動のときにしか判定しないので、M3-7b を入れる前の節の完了はマスを埋めない（要件 #14）。ただし棚で先に終えた節として、そのマスが現在地に来た後の文法の活動で埋まる
- M2-2 の「単語のマスの今日の分が 0 枚なら自動で埋める」（D34 (2)・D39 (1)）は、単語のマスが無くなったので無い（M2-2r で消す）

### 進捗の持ち方

**埋まったマスだけを `learning_path_completions` テーブルに 1 マス 1 行で記録する**（D4）。

- 一意の索引 `(user_id, tile_key)`：同じマスが 2 回埋まらない（同じ完了で 2 回演出待ちにならない）
- M2-2r で `reading_attempt_id` カラム・`vocabulary_review_id` カラムとその一意の索引・`learning_path_completions_activity_check` を外し、`tile_kind` カラムが `reading`・`vocabulary` の行を消す（D70）。`tile_kind` の CHECK は文法の 2 つにする
- 文法の活動の参照は `grammar_activity_id` カラム（M3-2 の migration）。外部キーは張らない（活動の行が消えてもマスは埋まったまま残す。キャラクターを後ろに戻さない）。続けて埋めたマスは NULL
- `user_id` カラムは users へ CASCADE（アカウントの削除で消える）。`USER_OWNED_TABLES` と cascade のテストの期待に入っている
- 1 ユーザーのマスは多くて数百行なので、`GET /api/path` は全行を読む

### 現在地・取り残し・鍵の決め方

- **現在地** = 定義の順で、埋まったマスのうち一番後ろのマスの次の、鍵でないマス。埋まったマスが無ければ最初の鍵でないマス。最後のマスまで埋まっていれば無し（全部完了）
- **取り残し** = 現在地より前で、まだ埋まっていないマス（定義の変更で差し込まれたもの）。現在地はそこへ引き戻さない（リスク D4）
- **未到達** = 現在地より後のマス
- 鍵の判定は M5-4 で `getEntitlements(plan)` とユニットの `requiredPlan` から `lockedUnitKeys` を作って渡す。web は判定しない（R5）

### 演出を見せたかの記録

- `learning_path_completions` テーブルの `celebrated_at` カラム。NULL のマスが「演出待ち」
- `GET /api/path` は演出待ちのキーを埋まった順（`completed_at`, `id`）に返す
- web は演出が最後まで終わったら（飛ばしたときも）`POST /api/path/celebrations` で演出したキーを送る。api は `celebrated_at IS NULL` の行だけに今の時刻を入れる（2 回届いても 1 回分。E4）。知らないキー・埋まっていないキーは無視して 204
- web は Server Action（`acknowledgePathCelebrationsAction`）から送る。mutation なので Server Action にする（F5）
- `GET /api/path` は書き込まない。primary から読む（提出の直後にホームへ戻ったとき、replica の遅れで埋まったマスが見えないのを避けるため）

### 報酬のレスポンス

結果と答えに足す `rewards`（`packages/schema/src/api-schema/learning-activity.ts` の `learningActivityRewardsSchema`）。

```ts
rewards: {
  path: { completed_tiles: [{ is_unit_completed, key, title, unit_title }] },
  streak: { current, is_first_of_day },
  xp: { breakdown: [{ amount, count, kind }], earned },
}
```

| 項目 | 足す step | 意味 |
| --- | --- | --- |
| `xp.earned` / `xp.breakdown` | M2-1 | この活動で得た XP と内訳。`kind` は `XP_BREAKDOWN_KINDS`（`reading_first_submission` / `reading_repeat_submission` / `reading_correct_answers` / `vocabulary_review` / `unit_completed`）。`count` は正解の数・枚数（それ以外は 1） |
| `streak.current` | M2-1 | 今の連続日数 |
| `streak.is_first_of_day` | M2-1 | この活動がその日（ユーザーのタイムゾーンの今日）の最初の学習か。今日の活動でなければ false |
| `path.completed_tiles` | M2-2（O16 の後は M3-7b） | この活動で埋まったマスを、マスの順に並べた配列（D34 (3)）。文法の活動が条件を満たして埋めたマスと、その前後に続けて埋めた棚で先に終えていたマス（同じ `completed_at`）。ユニットを終えたマスは `is_unit_completed` が true（同じユニットで複数あれば最後のマスだけ）で、XP の内訳に終えたユニットごとの `unit_completed` が入る。**読解の提出と単語帳の答えでは常に空**（項目は消さない。D69 (6)・B7） |
| `streak.rescued_dates` / `streak.earned_rescue` / `streak.milestone` | M2-9 | この活動で救済が効いた日、救済が増えたか、節目の日数（7・30・100・365 のどれか、無ければ null） |

- 単語帳の答えで保存されなかった答え（今日の分でないカード）は `xp.earned = 0`、`is_first_of_day = false`
- 同じ `client_review_id` が 2 回届いたときは、1 回目と同じ報酬を返す（記録から求めるので）

### プランの土台

[広告チームの要求](../../relaunch/ads/engineering-requirements.md) の R1〜R6・R9 と、[プランと広告の土台](../../relaunch/engineering/plans-and-ads-foundation.md) の plan-1 のうち、上限の強制（M5-1）と `forbiddenError` の `details`（M5-1）を除いたもの。

| 置き場所 | 名前 | 中身 |
| --- | --- | --- |
| `packages/domain/src/const/plan.ts` | `PLANS` / `PLAN_SOURCES` / `PLAN_LIMITS` | `["free", "pro"]` / `["manual", "stripe"]` / Free の上限（O7・D48 (2)） |
| `packages/domain/src/rules/plan.ts` | `resolvePlan` / `getEntitlements` / `isPlanAtLeast` / `isSamePlanPeriod` | 行・現在時刻・全員 Pro の期間 → プラン。プラン → できること。プランが求めるプラン以上か。プランと期限が同じか（同じなら履歴を足さない。D48） |
| `packages/db` | `user_subscriptions` テーブル・`user_plan_changes` テーブル、`user:set-plan` のコマンド、seed の bob を Pro | |
| api | `UserSubscriptionRepository`・`plan-service.ts`・`GET /api/user/plan` | プラン・期限・できること・今日の新しい問題の使った数と上限 |
| api の env | `PLAN_PROMO_PRO_UNTIL`（任意） | 全員 Pro の期間の終わり（Q9） |

- プランを access token に入れない。毎回 `user_subscriptions` テーブルを読む（1 ユーザー 1 行の索引）
- 「今日の新しい問題」の数え方は広告チームの要求の [上限の数え方](../../relaunch/ads/engineering-requirements.md#上限の数え方)（`started_at` カラムをユーザーのタイムゾーンの今日の範囲で数え、その問題に今日より前の挑戦が無いものだけ）。M2-3 は数えて返すだけで、止めるのは M5-1
- admin のユーザーの詳細にプランを出すのは M5-5 の範囲（ロードマップの M2-3 の範囲に無い）
- この機能に入れる理由と、M5 の設計書（`plans-and-ads`）との関係は [未決 10](#未決事項)

### 救済の持ち方

**救済は 1 つ 1 行で `streak_rescues` テーブルに持ち、増やす・使うを活動のとき（`recordLearningActivity`）に記録する。読むときは記録から連続日数を求めるだけで、書き込まない。**

```mermaid
flowchart TB
    act["活動（提出・答え）のトランザクションの中"] --> gap{"今日より前に<br/>学ばなかった日が続いているか"}
    gap -- "はい（n 日）" --> enough{"n ≤ 残りの救済"}
    enough -- はい --> use["その n 日に used_on を入れる<br/>（古い救済から）"]
    enough -- いいえ --> broken["切れる（救済は減らさない）"]
    gap -- いいえ --> earn
    use --> earn{"連続日数が 7 の倍数か<br/>（同じ日は一意の索引で 1 つまで）"}
    broken --> earn
    earn -- "はい、かつ残り < 2" --> insert["earned_on = 今日の行を足す"]
    earn -- いいえ --> done["終わり"]
    insert --> done
```

| 関数（`@repo/domain`） | 中身 |
| --- | --- |
| `calculateStreak(studyDates, today, rescuedDates = [])` | 今の関数に 3 つめの引数を足す（省略すれば今と同じ）。救済の日は連続をつなぐが日数に数えない |
| `planStreakRescue({ availableCount, rescuedDates, studyDates, today })` | 今日の直前の「学ばなかった日」の列を返し、残りで足りるか（足りれば使う日の一覧） |
| `shouldEarnStreakRescue({ availableCount, current })` | 救済を増やすか（同じ日に 2 回呼ばれても、一意の索引で 1 つしか増えない） |
| `listAvailableRescues(rescues, today)` | 使える救済（`earned_on` が今日より前で未使用） |
| `calculateStreakWithRescues({ rescues, studyDates, today })` / `findRescuedDatesBefore` | 読むときの連続日数（見込みの救済の日を含む）と、救済の日の一覧 |
| `findStreakMilestone(current)` | 節目の日数か（7・30・100・365） |

- **読むとき（`GET /api/user/stats`）**：まだ記録していない「今日の直前の学ばなかった日」も、残りで足りれば救済の日として数える（`planStreakRescue` で求めるだけで書かない）。朝に開いて連続日数が 0 に見え、学ぶと戻る、を避けるため。学んだときに同じ日を記録する
- 一意の索引 `(user_id, earned_on)` で同じ日に 2 つ増えない。`(user_id, used_on)`（`used_on` が NULL でない行）で同じ日に 2 つ使わない（E4）
- 救済の日を学習した日（`findStudyDates`）には足さない。カレンダーの学習時間は 0 のまま
- 予定の休む日（M6-1）は、救済とは別に「切らない日」として `calculateStreak` に渡す（M6-1 で足す）

### web の作り

```mermaid
flowchart TD
    home["(with-nav)/(home)/page.tsx（Server）<br/>getUserStats・pathApi.get・getUser を並べて取得"]
    today["TodayPanel（Server。M1-7）<br/>今日の記録だけ（主要ボタンは置かない）"]
    notice["ResumeAttemptNotice<br/>挑戦中の読解の知らせ（副のボタン）"]
    board["PathBoard（Client）<br/>並べ方・現在地へのスクロール・演出の順番"]
    unit["PathUnitHeader"]
    tile["PathTile<br/>完了・現在地はリンク、未到達はボタン"]
    lumi["PathLumi<br/>動く SVG のルミ（M1-15）と<br/>ジャンプの idle と jump の切り替え（M2-6）"]
    confetti["PathRewardCage・FireflyCage<br/>報酬のマスの蛍籠（M2-5）と<br/>開くコマ送り・光の粒（M2-6）"]
    action["(home)/actions.ts<br/>acknowledgePathCelebrationsAction"]
    api[("api<br/>GET /api/path<br/>POST /api/path/celebrations")]

    home --> today
    home --> notice
    home --> board
    board --> unit & tile & lumi
    board --> confetti
    board -- 演出の後 --> action --> api
    home --> api
```

| 置き場所 | 中身 | step |
| --- | --- | --- |
| `features/path/path.api.ts` | `server-only`。`pathApi.get` / `pathApi.acknowledgeCelebrations` | M2-5 / M2-6 |
| `features/path/path-layout.ts` | マスの横のずれ（`-30 / +40 / +68 / +10 / -70 / -104px` の繰り返し、幅で縮める、ユニットごとに反転）と点線の弧の座標。純関数 | M2-5 |
| `features/path/path-labels.ts` | 読み上げのラベル（「ユニット 1 マス 3 読解 現在地」）・マスの行き先の URL。純関数 | M2-5 |
| `features/path/jump-sequence.ts` | 演出待ちのキーから、跳ぶマス・色だけ変えるマス・ユニットの完了の順を決める。純関数 | M2-6 |
| `features/xp/xp-labels.ts` | 内訳の `kind` の日本語の名前（「初めての問題」「正解 3 問」）。純関数 | M2-4 |
| `features/learning-reward/completion-stats.ts` | 札の数の書き方（数・XP・時間）と読解の時間の札の補足。純関数 | M2-4 |
| `features/learning-reward/completion-reaction.ts` | 正答の割合からルミの動き（`celebrate`・`cheer`・`encourage`）と見出し・一言、連続日数・「間違えた N 問」・今日の残りの文。純関数 | M2-7 |
| `components/features/learning-reward/` | `CompletionStats`・`use-count-up`（M2-4）、`CompletionHero`・`LumiReaction`・`StreakNote`（M2-7）、`PathProgressNote`（マスの進み。M3-5） | M2-4 / M2-7 / M3-5 |
| `components/features/path/` | `PathBoard`・`PathUnitHeader`・`PathTile`・`PathTileIcon`・`PathConnectors`・`PathLumi`・`PathRewardCage`・`FireflyCage`・`PathBoardUnavailable`（M2-5）、`jump-animation.ts`・`use-jump-celebration.ts`・`LightBurst`・`FireflyCage` の開く動き（M2-6） | M2-5 / M2-6 |
| `libs/prefers-reduced-motion.ts` | `usePrefersReducedMotion`・`readPrefersReducedMotion`（数が増える動き・ジャンプ・蛍籠・光の粒で共通） | M2-4（M2-6・M2-10 が使う） |
| `components/features/path/LightBurst.tsx` | CSS の光の粒（ホタル）。reduced motion では出さない（M2-10 の節目でも使う） | M2-6 |
| `libs/sound-effects.ts` | `playTileLight`・`playLanding` を足す。音声ファイルは持たず Web Audio で合成する（今の選択肢の音と同じ） | M2-6 |

- 取得は Server Component（`apps/web/CLAUDE.md`）。マスの状態・現在地・鍵は api が決めた値を描くだけにする（R5・F6）。web は `@repo/api-schema` 以外の package を import できない
- **ボードは Client Component**。画面の幅に合わせた並べ方、現在地へのスクロール（上から 40% あたり）、演出の順番の制御が要る
- ジャンプの移動と弧は Web Animations API（`transform`・`opacity` だけ）。ルミは `idle` と `jump` の動く SVG を重ね、同じ時計の Web Animations で踏み切り（160ms）と着地（680ms）に切り替え、つぶれと伸びを足元を支点に付ける。羽ばたきは `jump` の SVG の中の CSS（O17。`learning-path-motion.md` の「2D での作り方」）
- アプリで Three.js（WebGL）と Lottie を使わない（O12・D38）。紙吹雪は蛍籠と CSS の光の粒に替えた（O13）ので、dotLottie の部品・WASM の配信は作らない
- 夜（ユーザーのタイムゾーンで 18 時以降）で今日まだ学んでいなければ、現在地のルミを `sleepy` にする（要件のホーム、character.md）

### イベント

- `@repo/events` の `EVENT_NAMES` に `path_celebration_viewed`・`path_tile_completed`・`path_unit_completed`（M2-8）、`streak_rescue_earned`・`streak_rescue_used`（M2-9）を足す。api から送るだけなので、web の `createEventRequestSchema` の `z.enum` には足さない
- `recordLearningActivity` はトランザクションの中でイベントを作って戻り値（`events`）に入れ、呼び出し側（`submitAttempt`・`reviewVocabularyCard`）が **トランザクションが成功した後に** `eventTracker.trackAll` で送る（巻き戻った提出のイベントを送らない）。演出を見たイベントは `acknowledgePathCelebrations` が実際に更新した行ごとに送る。送出は fire-and-forget（待たない）
- イベントの値は文字列か数値だけ。ClickHouse の events テーブルは `event_name` が文字列なので、イベント名を足しても ClickHouse の migration は要らない

### テスト

| step | テスト |
| --- | --- |
| M2-1 | domain の XP の規則の全分岐（初めて・解き直し・正解 0・単語・ユニット）、`getLearningActivityRewards` のユニット、`getUserStats` の XP、Repository の数え方（実 DB。初めての判定・今週の境目）、提出を 2 回送っても XP が 1 回分（E4） |
| M2-2 | domain の `resolvePathProgress`・`shouldCompleteTile`・`shouldAutoCompleteTile` の全分岐（条件に合う・合わない・鍵・最後のマス・定義を変えたときの取り残し・消したキー）、キーの一意、`recordLearningActivity` のユニット、`GET /api/path`・`POST /api/path/celebrations` のインテグレーション、同じ提出・同じ答え・同じ演出を 2 回送るテスト（E4） |
| M2-2r | 読解の提出・単語帳の答えで `learning_path_completions` テーブルに行が増えない、報酬の `path.completed_tiles` が空、ユニットが無いときの `GET /api/path`（`units: []`・`is_completed: false`）、migration（空の DB と準備運動の行がある DB）、読解と単語の XP が変わらない（D70） |
| M2-3 | `resolvePlan`（期限切れ・期限なし・全員 Pro の期間・行が無い）・`getEntitlements`、今日の新しい問題の数え方（タイムゾーンの日付の境目・解いたことのある問題・再開）、`GET /api/user/plan`、コマンド |
| M2-4 | `xp-labels.ts`、`completion-stats.ts`、数が増える動きの値の計算 |
| M2-5 | `path-layout.ts`（幅・反転・ユニットの区切り）、`path-labels.ts`（読む節・解く節・章末テスト）、状態と主要ボタンの決め方（見える章が無い・全部完了・読み込めない）、挑戦中の知らせの文 |
| M2-6 | `jump-sequence.ts`（1 マス・3 マス・4 マス以上・ユニットの完了・演出待ちが無い） |
| M2-7 | `completion-reaction.ts`（全問正解・半分・半分未満・0 問、単語帳の覚えた割合）、ふりかえりの連続日数のまとめ、`CompletionHero`（動かさない・押して飛ばす・音） |
| M2-8 | `FakeEventTracker` で、1 マス進めたときにイベントが 1 回ずつ、失敗したトランザクションでは送らない |
| M2-9 | domain の救済の規則（1 日・2 日・3 日の空き、残り 0・1・2、7 の倍数、日付の境目）、`recordLearningActivity` の救済、stats の連続日数、同じ日に 2 回使わない（E4） |
| M2-10 | 救済の表示の文言、節目の判定の表示 |

### 資料の食い違いと、この設計で採ったもの

| 項目 | 食い違い | 採ったもの |
| --- | --- | --- |
| XP を保存するか | ロードマップの M2-1 は「XP の記録のテーブル。活動ごとに 1 行」と「付け直しのスクリプト」。D4 と技術設計は「保存せず毎回計算」 | D4（統括の決定で、ロードマップより後）。[未決 1](#未決事項) |
| マスを埋める時機 | 技術設計は「`GET /api/path` を読んだときに過去の活動から埋める」。ロードマップの M2-2 は「読解の提出・単語帳の 1 回の完了で現在地のマスを判定」 | ロードマップ（活動のとき）。読んだときに埋めると、M2 を入れる前の過去の活動でマスが埋まり、要件 #14（過去の記録で埋めない）に反する。結果画面に「マスを進めました」を出すのにも、提出のときに決まっている方がよい |
| 単語のマスの条件 | 技術設計は「5 枚以上」。要件は「1 回分（10 枚まで）を最後まで」。api は 1 回分の終わりを知らない（session の ID が無い） | 「10 枚答える、または今日の分を全部答える」（1 回分の終わりと同じ）。O16 で単語のマスは無くなった（[未決 4](#未決事項)） |
| 読解の XP の重み | 技術設計は「提出 10 + 正解 1 問 2」。要件は「初めて 10 + 正解 5、解き直し 5 + 正解 2」 | 要件 |
| レベル | 技術設計は `calculateLevel`。要件は「最初は入れない」 | 要件（入れない） |
| `reading_attempt_id` の外部キー | 技術設計は `ON DELETE SET NULL` | 外部キーを張らない（既存の cascade のテストのため。[進捗の持ち方](#進捗の持ち方)） |
| パスの置き場所 | 技術設計は `/path` を新しく作り、マイページに小さく出す。要件・ロードマップはホーム（`/`）の中心 | ロードマップ（ホームのボード。M1-7 の器に置く） |
| 連続日数の救済 | 要件の「採らないもの」は「最初は入れない」。D6 は「学習パスと同じ時期に入れる」 | D6（統括の決定）。[未決 2・3](#未決事項) |
| 連続日数の印・XP の色 | 要件は「炎などの印」 | D7・screens.md（明かりの点、XP は藤色） |
| ジャンプのキャラクターの動き | 技術設計は「体の動きは dotLottie」 | O17（2D の SVG の切り替えと Web Animations。O14 の 3D のスプライトシートを改めた。dotLottie は使わない） |
| 帯と吹き出しの英語 | learning-path-motion.md・screens.md は「UNIT 1」「START」 | 品質ゲートの B5（英語の表示名を増やさない）に合わせて「ユニット 1」「スタート」。書体（Rubik）は変えない |
| 効果音 | learning-path-motion.md は「短い音声ファイルにする」 | 今の web は音声ファイルを持たず Web Audio で合成している。点灯・着地の音も合成にする（mobile の WAV は mobile の番で書き出す） |
| ボードに何を並べるか（O16） | 要件・D4 は「文法の章を背骨にし、読解と単語は条件で満たすマス」。M2-2（#172）は読解と単語だけの準備運動のユニットで作った。O16 は「読解は自分で選び、文法は 1 つずつ順に」 | O16（D68〜D71）。ボードは文法の 1 本道で、読解と単語のマスは無い。準備運動は M2-2r で消し、文法のユニットは M3-7a・M3-7b。D34 (1)「準備運動は消さない」は改めた（本番に出す前なので） |

### M2 で作らないもの

| もの | いつ |
| --- | --- |
| 文法の節・章末テストのマス（パスを文法の章から組む・文法の活動でマスを埋める） | M3-7a・M3-7b |
| 章末テストの完了の条件（技術設計は正答 70%、要件は正誤を問わない） | M3-2 で決める |
| 鍵のマス・「飛ばして先へ」・Pro の案内 | M5-4 |
| マスの「途中」「満点」の状態、ふりかえりのマス、飛び級 | 公開の後（P1・P2） |
| 週のミッション | M6（予定から作るので。[未決 3](#未決事項)） |
| 予定の休む日で連続を切らない | M6-1 |
| 今週の XP と推移の表示、パスの見通し | M6-4 |
| 上限の強制・`forbiddenError` の `details`・上限の案内 | M5-1・M5-2 |
| admin のユーザーの詳細のプランの表示 | M5-5 |
| mobile の XP・パス・救済の表示 | mobile の作業を始めるとき（api は項目を足すだけ） |
| ClickHouse の CDC に新しいテーブルを足す | 分析が要るようになったとき（リスク D6） |

---

## 必要な画面

| 画面 | 変わること | step |
| --- | --- | --- |
| ナビ（`NavStatus`） | XP の累計（M2-4）、救済の残り（M2-10） | M2-4・M2-10 |
| ホーム `/` | ボードの場所に文法の章の学習パス、主要ボタンが現在地の文法のマスへ、挑戦中の読解の知らせ、読解の一覧への副の入口（M2-5）。ジャンプの演出（M2-6）。今日のパネルに救済の残りと救済が効いた知らせ（M2-10） | M2-5・M2-6・M2-10 |
| 読解の結果 `/attempts/[id]/result` | +XP と内訳（M2-4）、ルミ・連続日数（M2-7）、節目と救済（M2-10） | M2-4・M2-7・M2-10 |
| 単語帳のふりかえり `/vocabulary/session` の最後 | 同上 | M2-4・M2-7・M2-10 |

## 必要な API

| メソッド | パス | 説明 | step |
| --- | --- | --- | --- |
| GET | `/api/user/stats` | `xp: { this_week, total }` を足す（M2-1）。`streak.rescues_available`・`streak.recent_days[].is_rescued` を足す（M2-9） | M2-1・M2-9 |
| GET | `/api/attempt/:id` | 提出済みのとき `rewards` を足す（`submittedAttemptSchema`）。`rewards.path.completed_tiles` は常に空（M2-2r） | M2-1・M2-9 |
| POST | `/api/attempt/:id/submit` | 同上（レスポンスは同じスキーマ） | M2-1 |
| POST | `/api/vocabulary/review` | `rewards` を足す（M2-1）。`rewards.path.completed_tiles` は常に空（M2-2r） | M2-1 |
| GET | `/api/path` | ボードの全体（ユニット・マス・状態・現在地・演出待ち）。M2-2r の後は文法のユニットが入るまで空、M3-7a でユニットに `chapter_key`、節のマスの `target` に `section_type` | M2-2・M2-2r・M3-7a |
| POST | `/api/path/celebrations` | 演出を見せたマスを記録する。body `{ tile_keys: string[] }`（1〜50）。204 | M2-2 |
| GET | `/api/user/plan` | プラン・期限・できること・今日の新しい問題の使った数と上限 | M2-3 |

リクエスト・レスポンスの形は各 step に書く（[報酬のレスポンス](#報酬のレスポンス) の `rewards` はこの README が正本）。

## 必要な DB 設計

```mermaid
erDiagram
    users ||--o{ reading_attempts : "挑戦（既存）"
    users ||--o{ vocabulary_reviews : "単語帳の答え（既存）"
    users ||--o{ learning_path_completions : "埋まったマス（M2-2）"
    users ||--o| user_subscriptions : "今のプラン。行が無ければ Free（M2-3）"
    users ||--o{ user_plan_changes : "プランの変更の履歴（M2-3）"
    users ||--o{ streak_rescues : "救済（M2-9）"
    grammar_activities |o..o{ learning_path_completions : "文法のマスを埋めた活動（外部キーなし。M3-2）"

    learning_path_completions {
        serial id PK
        integer user_id FK "users、CASCADE"
        text tile_key "一意（user_id, tile_key）"
        text tile_kind "PATH_TILE_KINDS（文法の 2 つ）"
        integer grammar_activity_id "NULL 可。一意。外部キーなし（M3-2）"
        timestamp completed_at "活動の時刻"
        timestamp celebrated_at "NULL 可。演出を見せた時刻"
        timestamp created_at
        timestamp updated_at
    }
    user_subscriptions {
        serial id PK
        integer user_id FK "一意。users、CASCADE"
        text plan "PLANS"
        text source "PLAN_SOURCES"
        timestamp starts_at
        timestamp ends_at "NULL は期限なし"
        text note "NULL 可"
        timestamp created_at
        timestamp updated_at
    }
    user_plan_changes {
        serial id PK
        integer user_id FK "users、CASCADE"
        text from_plan "PLANS"
        text to_plan "PLANS"
        text source "PLAN_SOURCES"
        text reason "NULL 可"
        timestamp ends_at "変えた後の期限。NULL は期限なし（D48）"
        timestamp changed_at
        timestamp created_at
        timestamp updated_at
    }
    streak_rescues {
        serial id PK
        integer user_id FK "users、CASCADE"
        date earned_on "一意（user_id, earned_on）"
        date used_on "NULL 可。一意（user_id, used_on）"
        timestamp created_at
        timestamp updated_at
    }
```

| テーブル | step | 制約と索引 |
| --- | --- | --- |
| `learning_path_completions` | M2-2・M2-2r・M3-2 | `learning_path_completions_user_id_tile_key_key`（一意）、`learning_path_completions_tile_kind_check`（`PATH_TILE_KINDS`。M2-2r で文法の 2 つ）。M2-2r で `reading_attempt_id`・`vocabulary_review_id` のカラムと一意の索引・`learning_path_completions_activity_check` を外す。`grammar_activity_id` の一意の索引（`grammar_activity_id IS NOT NULL`）は M3-2 |
| `user_subscriptions` | M2-3 | `user_subscriptions_user_id_key`（一意）、`user_subscriptions_plan_check`（`PLANS`）、`user_subscriptions_source_check`（`PLAN_SOURCES`）、`user_subscriptions_period_check`（`ends_at IS NULL OR ends_at > starts_at`） |
| `user_plan_changes` | M2-3 | `user_plan_changes_user_id_changed_at_idx`、`user_plan_changes_from_plan_check`・`to_plan_check`・`source_check`、`user_plan_changes_ends_at_check`（`to_plan <> 'free' OR ends_at IS NULL`） |
| `streak_rescues` | M2-9 | `streak_rescues_user_id_earned_on_key`（一意）、`streak_rescues_user_id_used_on_key`（一意、`used_on IS NOT NULL`）、`streak_rescues_used_on_check`（`used_on IS NULL OR used_on > earned_on`） |

- どれも新しいテーブルで、既存のテーブルにカラムを足さない（E5 の NOT NULL の移し替えは無い）。M2-2r の migration は、`tile_kind` カラムが `reading`・`vocabulary` の行を消してから CHECK を狭める
- 各テーブルの Drizzle の定義と migration は各 step に書く

## フロー図

文法の節を終えてホームに戻り、ジャンプを見るまで（M2・M3-7b の後）。読解の提出と単語帳の答えは、この流れのマスの記録と「ボードに戻る」を通らない（O16）。

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant H as ホーム（Server / PathBoard）
    participant S as 節のページ（M3-4・M3-5）
    participant W as web のサーバー
    participant API as api
    participant DB as Postgres

    U->>H: / を開く
    H->>API: GET /api/path・GET /api/user/stats
    API->>DB: 埋まったマス（primary）
    API-->>H: 現在地 = passive-voice.basics、演出待ちなし
    U->>H: 続きから
    H->>S: /grammar/passive-voice/basics
    U->>S: 確認問題に答え、「この節を完了する」
    S->>W: 節の完了（Server Action）
    W->>API: POST /api/grammar-progress/sections/passive-voice.basics/complete
    API->>DB: BEGIN・節の完了・活動の記録
    API->>API: recordGrammarPathActivity（現在地が同じ節のマス → 埋まる）
    API->>DB: learning_path_completions に INSERT（grammar_activity_id 付き）・救済の記録・COMMIT
    API->>API: getGrammarPathActivityRewards（XP・連続日数・埋まったマス）
    API-->>S: 完了の結果 + rewards
    S-->>U: +XP の内訳・「マスを 1 つ進めました」・ルミ・連続 N 日目
    U->>S: ボードに戻る
    S->>H: / を開く
    H->>API: GET /api/path
    API-->>H: 演出待ち = [passive-voice.basics]、現在地 = passive-voice.tenses-and-modals
    H-->>U: ルミが跳び、終えたマスが黄緑に
    H->>W: acknowledgePathCelebrationsAction（演出の後）
    W->>API: POST /api/path/celebrations
    API->>DB: celebrated_at を入れる
```

## 未決事項

判断が要るのに、資料から一意に決まらないこと。推奨で設計してあるので、推奨と違う決定になったら該当の step を直す。オーナーにしか決められないこと（上限の値と価格は Q7、全員 Pro の期間は Q9、紙吹雪のライセンスは Q2）は decisions.md の番号で参照する。

| # | 問い | 推奨 | 決める人 | 影響する step |
| --- | --- | --- | --- | --- |
| 1 | XP を保存するか。ロードマップの M2-1 は「XP の記録のテーブル（活動ごとに 1 行）」と「付け直しのスクリプト」、D4 は「既存の記録から毎回計算」 | **D4 のとおり保存しない**。M2-1 は migration を作らない（M2 で migration を作る PR が M2-2・M2-3・M2-9 の 3 つで済み、同時に開けない PR が減る）。付け直しのスクリプトは要らない（過去の記録が自動で入る）。ロードマップの完了条件は「提出を 2 回送っても XP が 1 回分だけ増える」「alice の累計が手計算と一致する」を API の値で確かめるに読み替える。保存すると決めたら、`xp_events` テーブル（活動ごとに 1 行、`(activity_kind, activity_id)` で一意）を M2-1 で作り、`recordLearningActivity` で書く | 統括・ディレクタ（ロードマップを直す） | M2-1 |
| 2 | 救済をどうやって増やすか。D6 は「最大 2 つ・自動で効く」だけを決め、分析の提言は「週のミッションを達成すると 1 つ」。週のミッションは予定（M6）から作るので M2 には無い | **連続 7 日ごとに 1 つ**。目標や予定に依らず、M6 で予定に置き換わっても変えなくてよい。代わりの案は「週の目標（`user_goals` テーブル）を達成した週に 1 つ」だが、目標を決めていない人は増えず、週の目標は Q10 で予定に置き換わる見込み。週のミッション（M6）ができたら、達成でも増えるようにするかを M6 で決める | ディレクタ | M2-9 |
| 3 | 救済と節目の表示をロードマップのどこに入れるか。週のミッションと節目のお祝いを M2 に入れるか | 救済を **M2-9（api / DB）と M2-10（web）としてロードマップに足す**。連続日数の節目（7・30・100・365 日）のお祝いは M2-10 に入れる（作る量が小さく、M2-6 の光の粒の部品を使い回せる）。ユニットの完了のお祝いは M2-6（ロードマップどおり）。**週のミッションは M6 に step を足す**（予定から作るので M6-1 の後。救済を増やす条件にするかも M6 で決める） | ディレクタ（ロードマップを直す） | M2-9・M2-10・M6 |
| 4 | 単語のマスの完了の条件 | **O16 で単語のマスが無くなったので論点が無い**（D68。M2-2 では「10 枚答える、または今日の分を全部答える」にしていた） | ― | M2-2r |
| 5 | 準備運動のユニットの中身と数 | **O16 で準備運動を無くしたので論点が無い**（D70。M2-2 では読解と単語の 5 マスにしていた） | ― | M2-2r |
| 6 | 文法のユニットを足すとき、準備運動のマスをどこに置くか | **O16 で準備運動を無くしたので論点が無い**（D70。D34 (1) の「準備運動を残す」は改めた。本番に出す前なので消してよく、「公開したユニットとマスを消さない・差し込まない」決まりは公開の後から効かせる） | ― | M2-2r・M3-7a |
| 7 | ユニットの完了の紙吹雪の素材 | **決まった（O13・D38）**。紙吹雪は使わず、報酬のマスの蛍籠が開き（M2-11 で 2D の SVG の部品を CSS で開く。O17）、籠から CSS の光の粒（ホタル）が出る。`celebration.lottie` は使わない | ― | M2-6・M2-10・M2-11 |
| 8 | ルミの足りないポーズ | **決まった（O17。O12 を改めた）**。デザイナが部品に分けた 11 ポーズの SVG（`look-up-left`・`look-up-right` を含む）を M1-14 で置き、どの大きさも同じ SVG を使う（48px の境目は無い） | ― | M1-14・M2-6・M2-7・M2-10 |
| 9 | 品質ゲートの B8 の「XP を出さない画面」に、ナビの XP の累計が入るか（design-foundation の未決 8） | 入らない（B8 の XP は「+XP」の表示のこと）。M2-4 の前に B8 の文を直す | ディレクタ | M2-4 |
| 10 | M2-3（プランの土台）をこの機能に入れるか。ロードマップの M0-3 は `plans-and-ads` を別の機能の設計書にする想定 | **この機能に入れる**（ロードマップの M2 の step なので、M2 の依存・migration の順を 1 か所で見られる）。M5 の `plans-and-ads` の設計書を作るときは、プランのテーブルと domain の正本としてこの spec の step3 にリンクする | ディレクタ | M2-3・M5 |
| 11 | パスのマスを進めたときの XP の上乗せ。分析の提言は「パスのマスを完了したら小さな上乗せ（例 +5）で、棚からより得にする」 | **入れない**（要件の XP の表のまま。ユニットの完了の 20 だけ）。O16 で読解はボードの外で自分で選ぶので、棚とパスの差を付けない（D69 (1)） | ディレクタ | M2-1・M3-7b |
| 12 | 夜のルミ（`sleepy`）を出す時刻 | ユーザーのタイムゾーンで 18 時以降、今日まだ学んでいないとき（character.md の「夕方以降」） | デザイナ | M2-5 |
| 13 | 2〜3 マスまとめて進んだときの演出の長さ。learning-path-motion.md は「3 マスまでは 1 マスずつ跳ぶ」で約 3 秒になり、品質ゲートの C8・ロードマップの M2-6 の完了条件「1.5 秒以内」を超える | **2 マス以上まとめて進んだら、前のマスはまとめて 200ms で色を変え、最後の 1 マスだけ跳ぶ**（いつも 1.5 秒以内に収まり、C8 を満たす）。step6 は今は motion の仕様どおり（`MAX_SEQUENTIAL_JUMPS = 3`）に書いてあり、推奨に決まったら定数を 1 にするだけでよい。motion の仕様を残すなら、C8 を「1 マスの跳びが 1.5 秒以内」と読む旨を品質ゲートに書く | ディレクタ・デザイナ | M2-6 |
| 14 | スマホ（375px）で現在地へスクロールしたとき、主要ボタンが画面の外に出る（C1） | **決まった（D55 (1)・D64 (1)）**。主要ボタンを現在地のマスの隣の「次の 1 マス」のカードに入れ、スクロールでカードも画面に入れる | ― | M2-5 |
| 15 | 挑戦中の読解の知らせ・見える章が無いとき・全部の章を終えたときの見た目と文言、読解の一覧への副の入口の場所（O16） | 主要ボタンはカードの文法の次のマスの 1 つにし、挑戦中は副のボタンの知らせにする（D71 (1)）。見た目・文言・置き場所はデザイナが M0-6 で決める | デザイナ | M2-5 |

## 実装ステップ

| step | 内容 |
| --- | --- |
| [step1-api-xp](./tasks/step1-api-xp.md)（M2-1） | domain の `XP_RULES`・`calculateReadingAttemptXp` ほか、XP の元の数の集計、`GET /api/user/stats` の `xp`、`learning-activity-service.ts` の `getLearningActivityRewards`、結果と答えの `rewards` |
| [step2-api-learning-path](./tasks/step2-api-learning-path.md)（M2-2。マージ済み、O16 の前の形） | domain のパスの定義と規則、`learning_path_completions` テーブル、`recordLearningActivity`（提出・答えのトランザクションの中）、`GET /api/path`・`POST /api/path/celebrations`、`rewards.path` とユニットの完了の XP |
| [step2r-api-path-remove-reading-vocabulary](./tasks/step2r-api-path-remove-reading-vocabulary.md)（M2-2r） | 読解と単語のマスと準備運動を外す（domain・migration・api。空のパスは `is_completed: false`。D70） |
| [step3-api-plan-foundation](./tasks/step3-api-plan-foundation.md)（M2-3） | domain の `PLANS`・`resolvePlan`・`getEntitlements`、`user_subscriptions`・`user_plan_changes` テーブル、`GET /api/user/plan`、`user:set-plan`、seed |
| [step4-web-xp-display](./tasks/step4-web-xp-display.md)（M2-4） | ナビの XP、結果画面とふりかえりの +XP と内訳 |
| [step5-web-path-board](./tasks/step5-web-path-board.md)（M2-5） | ホームのボード（文法の章のユニットの帯・マス・点線・現在地のルミ）、主要ボタンを現在地のマスの隣の「次の 1 マス」のカードに（D55 (1)）、挑戦中の読解の知らせ、見える章が無いとき、読解への副の入口（D71 (1)） |
| [step6-web-jump-motion](./tasks/step6-web-jump-motion.md)（M2-6） | ジャンプ（2D の SVG の切り替えと Web Animations）・点灯・着地・ユニットの完了（蛍籠と光の粒）、効果音、演出を見たことの記録 |
| [step7-web-result-path-progress](./tasks/step7-web-result-path-progress.md)（M2-7） | 読解の結果とふりかえりのルミの反応と連続 N 日目、ふりかえりの「覚えた」「まだ」の形（マスの進みと「ボードに戻る」は M3-5） |
| [step8-api-path-events](./tasks/step8-api-path-events.md)（M2-8） | `path_tile_completed`・`path_unit_completed`・`path_celebration_viewed` |
| [step9-api-streak-rescue](./tasks/step9-api-streak-rescue.md)（M2-9） | `streak_rescues` テーブル、救済の規則、`recordLearningActivity` での使う・増やす、stats の連続日数、`rewards.streak` の救済と節目、イベント |
| [step10-web-streak-rescue-milestones](./tasks/step10-web-streak-rescue-milestones.md)（M2-10） | ナビ・ホームの救済の残りと知らせ、結果・ふりかえりの節目のお祝い |
| [step11-web-firefly-cage-2d](./tasks/step11-web-firefly-cage-2d.md)（M2-11） | デザイナの蛍籠の SVG をページに直接置く `FireflyCage.tsx`（`id` は `useId` を頭に付ける）と、`globals.css` の開く動き（`state` が `opening` で 1.2 秒）、見本のページ `/mock/firefly-cage` |

各 step の PR は [品質ゲート](../../relaunch/director/quality-gate.md) の PR 本文のテンプレートで出す。本文の最初に step の ID（`M2-1` など）を書く（A1）。
