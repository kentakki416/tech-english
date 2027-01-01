# デザインシステム（黄緑）

テーマカラーを琥珀（amber）から黄緑に変えるための、色・書体・尺度・部品の仕様と、`apps/web/src/app/globals.css` の `@theme` にそのまま貼れる CSS。試作は [`prototypes/index.html`](prototypes/index.html)（スクリーンショットは [`prototypes/screenshots/`](prototypes/screenshots/)）。

## 目次

- [決めたこと](#決めたこと)
- [主色の値と理由](#主色の値と理由)
- [HTB との距離の取り方](#htb-との距離の取り方)
- [色のトークン](#色のトークン)
- [コントラスト比](#コントラスト比)
- [正解の緑と主色の黄緑を紛れさせない](#正解の緑と主色の黄緑を紛れさせない)
- [難易度・ヒートマップ・紙のカード](#難易度ヒートマップ紙のカード)
- [書体](#書体)
- [角丸・影・間隔・動きの尺度](#角丸影間隔動きの尺度)
- [部品の見た目](#部品の見た目)
- [アイコン](#アイコン)
- [@theme に貼る CSS](#theme-に貼る-css)
- [今の amber の置き換え](#今の-amber-の置き換え)

## 決めたこと

| 項目 | 決めたこと |
|---|---|
| 主色 | 黄緑 `#cbe954`（oklch 0.885 0.175 120）。ホタルの光と蛍光ペンの色。HTB の `#9FEF00` から離すため、ネオンのライムより黄色寄り・低彩度にした |
| 面 | 青みのグレーを、少し紫に寄せた「夜の藍」に変える（hue 266 → 280）。HTB / THM の紺（hue 258〜265）と離す |
| 2 番目の色 | 藤色 `#9ca1f8`。キャラクター「ルミ」の体の色で、UI では「選択中」に使う |
| 黄緑を使う場所 | 主ボタン、進捗（バー・完了したマス・ヒートマップ）、フォーカス、蛍光ペンの印。正誤には使わない |
| 正誤 | 正解は青緑 `#5addc7`、不正解は朱 `#f17264`。必ずアイコンと文字を添える |
| 立体感 | 押せる物（ボタン・選択肢・パスのマス）にだけ下側の厚み（lip）を付ける。面の階層は明るさで作り、影に頼らない |
| 選んだ物の形 | 値を選ぶ部品（4 択の選択肢・曜日と分の札）は、選んだ物を沈めたままにする。タブの仲間（ナビのタブ・分割ボタン）は、今の物を暗い面のキーキャップで立て、ほかを平らな文字にする。同じキーキャップが画面によって「今の物」と「今でない物」の両方を表さないようにするため |
| アイコン | 24 の格子・線 2・角の丸み 2 の線画。ナビの 5 つは名前なしでも形だけで見分けられるようにする（[アイコン](#アイコン)） |
| 名前 | `amber` を役割名 `primary` に変える。色の名前ではなく役割の名前にして、次に色を変えるときに名前を変えなくて済むようにする |

```mermaid
flowchart LR
  subgraph roles["役割"]
    P[primary 黄緑]
    S[select 藤色]
    C[correct 青緑]
    W[wrong 朱]
    N[warning 琥珀]
  end
  P --> P1[主ボタン]
  P --> P2[進捗バー・完了したマス・ヒートマップ]
  P --> P3[フォーカスの輪・蛍光ペンの印]
  S --> S1[選んだ選択肢]
  S --> S2[ルミの体・XP]
  C --> C1[正解の表示]
  W --> W1[不正解・エラー]
  N --> N1[時間切れが近い・難易度 Normal]
```

## 主色の値と理由

**`#cbe954`（oklch(0.885 0.175 120)）** にする。

1. **キャラクターと物語がつながる**。推すキャラクターはホタルの「ルミ」（[character.md](character.md)）。ホタルの光は黄緑で、「蛍雪の功」は苦学して学ぶことのたとえ。学習パスのマスが灰色から黄緑に変わるのを「ルミが明かりをともす」と説明できる。
2. **蛍光ペンの色である**。英文の単語を引く・根拠をハイライトするのが tech-english の中心の操作で、黄緑の蛍光ペンで印を付ける見た目と合う（紙のカードの上でも印として読める。[紙のカード](#難易度ヒートマップ紙のカード)）。
3. **日本語の「黄緑」（黄と緑の間）に置いた**。JIS 慣用色名の黄緑（`#b8d200`）は oklch の色相 118。HTB（`#9fef00`）と THM（`#a3ea2a`）は色相 130 のライム。色相を 120 にし、彩度をライムより落として（0.233 → 0.175）、明るさを少し上げた（0.867 → 0.885）。ネオンではなく「やわらかい光」に見せる。
4. **暗い面の上で文字にも塗りにも使える**。canvas の上で 13.5:1、上に濃い文字（`#1c2605`）を載せて 11.5:1。

参考の 3 サービスとの距離（OKLab の色差。0.02 前後が「並べると違いが分かる」目安）。

| 色 | 値 | oklch の色相 | 黄緑 `#cbe954` との差 |
|---|---|---|---|
| HTB Green | `#9fef00` | 129.9 | 0.070 |
| THM の現行の緑 | `#a3ea2a` | 129.1 | 0.059 |
| THM の旧色（Hacker Green） | `#88cc14` | 129.9 | 0.122 |
| Duolingo Feather Green | `#58cc02` | 137.6 | 0.160 |
| （参考）黄色 | `#ffd84a` | - | 0.079 |
| （参考）旧テーマの琥珀 | `#f3b24c` | 75.5 | 0.146 |

黄緑 `#cbe954` は、HTB のライム（0.070）と黄色（0.079）のほぼ中間にある。最初の案 `#c0e73f` は HTB との差が 0.052、THM とは 0.038 で、HTB 寄りだったので変えた（[HTB との距離の取り方](#htb-との距離の取り方)）。

## HTB との距離の取り方

分析チームが HTB Academy の実画面で確かめたところ、主ボタン・帯・Easy の札・挿絵の立方体がすべて `#9FEF00` で、地は濃紺だった（`analysis/hack-the-box.md`）。オーナーの指定は「黄緑のテーマ」と「一覧と解説書は HTB を参考」なので、両方をそのまま形にすると HTB とほぼ同じ見た目になる。**HTB から借りるのは構造（札の作り、目次、設問の欄、情報の密度）だけにして、見た目の要素は次の表のとおり別にする。**

| 要素 | HTB（実画面・CSS） | tech-english | 離れ方 |
|---|---|---|---|
| 主色 | `#9FEF00`（oklch 0.867 / 0.233 / 色相 130）のネオンのライム | `#cbe954`（0.885 / 0.175 / 120）のやわらかい黄緑 | 色差 0.070。色相を黄色側へ 10°、彩度を 25% 落とす |
| 主色を使う面積 | 主ボタン・帯・Easy の札・挿絵・チェック・タブの下線・進捗 | 主ボタン・進捗・完了したマス・フォーカスだけ。**帯・見出しの帯・札・挿絵の地には使わない** | 1 画面の中で黄緑の面積を小さくする |
| 地の色 | 濃紺（`#121C2B`、色相 258） | 紫に寄せた藍（`#111221`、色相 280） | 色相は 22° 違うが、暗いので色差は 0.037 しかない。並べれば分かる程度で、地だけで離れたことにはしない |
| 地の明るさ（解説書） | 暗い地に白い文字 | **解説書の本文は生成りの紙（`paper`）に墨色の文字**。教科書の頁に見せる（[screens.md](screens.md)） | HTB Academy と最も似やすい画面で、明暗を逆にする |
| 2 番目の色 | 無い（ライム 1 色 + 状態色） | 藤色 `#9ca1f8`（ルミの体、選択中、ユニットの見出しの帯） | 黄緑の補色に近い色を常に一緒に出す |
| 難易度の札 | Fundamental / Easy = 黄緑、Medium = 橙、Hard = 赤 | Easy = 空色、Normal = 琥珀、Hard = 朱。**黄緑は使わない** | 一覧で最も目立つ札の色が違う |
| 札の作り | 文字色 + 同じ色の 10% の地 | 文字色 + 10% の地 + 棒の本数 | 作りは借りてよい（よくある形）。棒で形を足す |
| 角丸・立体 | ボタン 4px で平ら、カード 8px | ボタン 12px に下 4px の厚み、カード 16px、マス 24px | 触れる物が「押せるキーキャップ」に見える |
| 書体 | Neue Haas Unica + Roboto Mono（数字は等幅） | Literata（英文）+ 端末の書体（UI）+ 数字は Rubik | 英文が明朝系（セリフ）なのが最大の違い。本を読む見た目 |
| 挿絵の画風 | 濃紺の地に 3D の立方体・回路の模様（黄緑） | ルミのいる夜の世界（藍の夜空、ホタルの光、紙と本）。**立方体と回路の模様は描かない** | 挿絵の主役をキャラクターにする |
| マスどうしの線 | （パスの図は無い） | ホタルが飛んだ跡のような点線。光ると黄緑の点が灯る | 回路の模様に見える直線と 45° の折れ線は使わない |
| キャラクター | 無い | ルミ | - |

### 判断

- **最初の案 `#c0e73f` では足りないと判断した**。HTB との色差は 0.052、THM とは 0.038 で、黄緑の面積が大きい画面（主ボタンと進捗が並ぶホーム）では HTB と同じ色に見えるおそれがある。HTB の実画面と並べて見比べてはいない（数値での判断）。
- **`#cbe954` に変えた**。HTB との差は 0.070 で、黄色との差（0.079）とほぼ同じ。これ以上黄色に寄せると「黄色から黄緑に変える」というオーナーの意図から外れるので、色の値はここで止め、残りは上の表の「面積・地・2 番目の色・難易度の札・挿絵」で離す。
- 色の差だけでは同じ系統に見えることは変わらない。**黄緑を「塗る色」ではなく「光る色」として使う**（完了したマスの光、ルミのしっぽ、進捗の光の筋）ことで、HTB の平らなネオンと見え方を変える。
- 確かめ方：実装後に、HTB Academy の一覧・モジュールの画面と、tech-english の一覧・解説書の画面を同じ大きさで並べたスクリーンショットをディレクタに見せ、「同じサービスに見えないか」を判断してもらう（色の数値だけで決めない）。

## 色のトークン

値は試作で使ったもので、[コントラスト比](#コントラスト比) はすべて計算で確かめた。oklch は値を作るときの元にした数字。

### 面と文字

| トークン | 値 | oklch | 使う場所 |
|---|---|---|---|
| `canvas` | `#111221` | 0.19 0.030 280 | ページの地 |
| `surface` | `#191a2a` | 0.225 0.032 280 | カード、パネル |
| `raised` | `#222336` | 0.265 0.034 280 | カードの中の一段上、ホバー、選択肢 |
| `overlay` | `#2b2d41` | 0.305 0.036 280 | ポップオーバー、ダイアログ、選んだタブ |
| `line` | `#2d2f3f` | 0.31 0.030 280 | 区切り線、カードの枠（飾り） |
| `line-strong` | `#44465b` | 0.40 0.035 280 | 2 次ボタンの枠と厚み、選択肢の枠 |
| `line-control` | `#6a6d83` | 0.54 0.035 280 | 入力欄の枠（2px）・トグルの枠。部品の境目として canvas / surface / raised の上で 3:1 を満たす（overlay の上では満たさない） |
| `fg` | `#e8e9f2` | 0.935 0.012 280 | 本文 |
| `fg-muted` | `#adb0c3` | 0.76 0.028 280 | 補足 |
| `fg-faint` | `#8b8da3` | 0.65 0.032 280 | 日時、注記。`overlay` の上では 4.5:1 を切るので使わない |

### 主色と状態

| トークン | 値 | 使う場所 |
|---|---|---|
| `primary` | `#cbe954` | 主ボタン、進捗、完了したマス、選択中のタブの下線 |
| `primary-bright` | `#e3f887` | 主ボタンのホバー、光の芯 |
| `primary-deep` | `#7d9d28` | 主ボタン・完了したマスの厚み（lip） |
| `primary-shade` | `#516f05` | 黄緑の上の濃い線（区切り、ストライプ） |
| `primary-wash` | `rgb(203 233 84 / 0.14)` | 黄緑の薄い地（蛍光ペンの印、選んだフィルタ） |
| `on-primary` | `#1c2605` | 黄緑の上の文字とアイコン |
| `focus` | `#e3f887` | キーボードのフォーカスの輪、入力欄のフォーカスの枠（`primary-bright` と同じ値。役割を分けるために名前を分ける） |
| `shine` | `rgb(255 255 255 / 0.45)`（白 45%） | 進み具合のバーの光の筋（md 以上の黄緑の棒の上） |
| `select` / `select-wash` | `#9ca1f8` / 14% | 選んだ選択肢（提出前）・曜日と分の札、XP、レベルの輪 |
| `correct` / `correct-deep` / `correct-wash` | `#5addc7` / `#148d7f` / 14% | 正解 |
| `wrong` / `wrong-deep` / `wrong-wash` | `#f17264` / `#a43b36` / 14% | 不正解、エラー |
| `on-select` / `on-correct` / `on-wrong` | `#15163a` / `#062a24` / `#2a0b08` | `select` / `correct` / `wrong` で塗った上の文字。選んだ選択肢の記号（A〜D）、結果の正誤の記号、危険のボタンの文字 |
| `warning` | `#f9bb51` | 残り時間が少ない、注意 |

## コントラスト比

WCAG 2.x の式で計算した（[計算に使った値](#色のトークン)）。AA の基準は、普通の文字 4.5:1、大きい文字と部品の境目 3:1。

| 文字（前景） | 地 | 比 | 判定 |
|---|---|---|---|
| `fg` | `canvas` / `surface` / `raised` | 15.34 / 14.21 / 12.76 | AAA |
| `fg-muted` | `canvas` / `surface` / `raised` | 8.63 / 8.00 / 7.18 | AAA |
| `fg-faint` | `canvas` / `surface` / `raised` | 5.68 / 5.27 / 4.73 | AA |
| `fg-faint` | `overlay` | 4.14 | 普通の文字は不可（大きい文字だけ） |
| `primary` | `canvas` / `surface` / `raised` | 13.53 / 12.53 / 11.25 | AAA |
| `on-primary` | `primary` / `primary-bright` | 11.53 / 13.58 | AAA |
| `on-primary` | `primary-deep` | 5.06 | AA（厚みの部分に文字は置かないが念のため） |
| `select` | `surface` / `raised` | 7.25 / 6.51 | AAA / AA |
| `correct` | `surface` / `raised` | 10.31 / 9.25 | AAA |
| `wrong` | `surface` / `raised` | 6.00 / 5.38 | AA |
| `on-select` | `select` | 7.34 | AAA |
| `on-correct` | `correct` | 9.24 | AAA |
| `on-wrong` | `wrong`（ホバーの `brightness-110` の後） | 6.38（7.31） | AA |
| `warning` | `canvas` / `surface` / `raised` | 10.82 / 10.02 / 9.00 | AAA |
| `level-easy` / `level-normal` / `level-hard` | `surface` | 9.08 / 10.02 / 6.00 | AA 以上 |
| `level-easy` / `level-normal` / `level-hard` | それぞれの色の 15% の地（`surface` の上） | 6.67 / 7.27 / 4.85 | AA |
| `level-easy` / `level-normal` / `level-hard` | それぞれの色の 15% の地（`raised` の上。一覧の行のホバー） | 5.90 / 6.46 / **4.32** | 15% では Hard が不可だったので、札の地を 10% にした（`decisions.md` の D19。Hard 4.67 で AA） |
| `primary` | `primary-wash`（`surface` の上） | 8.88 | AAA |
| `correct` | `correct-wash`（`surface` の上） | 7.63 | AAA |
| `wrong` | `wrong-wash`（`surface` の上 / `raised` の上） | 4.93 / 4.40 | `raised` の上の wash では文字を `fg` にする |
| `select` | `select-wash`（`surface` の上） | 5.65 | AA |
| `ink-primary` | `paper` / `paper-deep` | 5.39 / 4.83 | AA |
| `ink` | 蛍光ペンの印（`paper` に黄緑 45%） | 11.56 | AAA |

| 部品の境目（非テキスト） | 地 | 比 | 判定 |
|---|---|---|---|
| `line-control`（入力欄の枠 2px・トグルの枠） | `canvas`（入力欄の地）/ `surface` / `raised` | 3.65 / 3.38 / 3.03 | 3:1 を満たす |
| `line-control` | `overlay` | 2.66 | 満たさない。ダイアログ（`overlay`）の中に入力欄を置くときは、枠を `fg-faint`（4.14）にする |
| `focus`（フォーカスの輪・入力欄のフォーカスの枠） | `canvas` / `surface` / `raised` | 15.93 / 14.76 / 13.25 | 満たす |
| `wrong`（危険の操作の入力欄のフォーカスの枠） | `canvas` / `surface` | 6.47 / 6.00 | 満たす |
| `primary-deep`（主ボタンの厚み） | `canvas` | 5.94 | 満たす |
| `line` / `line-strong` | `surface` | 1.30 / 1.86 | 飾りの線だけに使う（入力欄の枠にしない） |

今の `fg-faint`（`#647086`）は canvas の上で 3.62:1 しかなく、AA を満たしていなかった。新しい値で直る。

## 正解の緑と主色の黄緑を紛れさせない

黄緑は「進んだ」、青緑は「正しい」、藤色は「選んだ」と意味を分ける。今の画面では選んだ選択肢が琥珀なので、そのまま黄緑にすると「選んだ」と「正解」が同じ緑の仲間になってしまう。

| 手当て | 内容 |
|---|---|
| 色相を離す | 正解は oklch の色相 180（青緑）。黄緑（120）と 60° 離す。明るさも 0.82 と 0.885 で変える |
| 選んだ状態を緑にしない | 提出前に選んだ選択肢は藤色（`select`）。Duolingo も選んだ選択肢は青で、正解の緑と分けている |
| アイコンと文字 | 正解は ✓ と「正解」、不正解は ✕ と「あなたの回答」。色だけで伝えない |
| 塗り分け | 正解・不正解は、枠・地（wash）・記号の 3 か所を同時に変える |
| 結果のマス | 結果画面の正誤のマス（`ScoreSquares`）は、正解を青緑で塗り、不正解は朱の枠だけにする（形でも区別する） |

色覚のシミュレーション（Machado 2009、強さ 1.0）で、色の差（OKLab）を確かめた。

| 組 | 一般 | 1 型（P） | 2 型（D） | 3 型（T） |
|---|---|---|---|---|
| 黄緑 と 青緑（正解） | 0.169 | 0.155 | 0.174 | 0.149 |
| 青緑（正解） と 朱（不正解） | 0.27 前後 | 0.24 | 0.14 | 0.32 前後 |
| 黄緑 と 琥珀（Normal） | 0.129 | 0.100 | **0.051** | 0.128 |

- 2 型では、正解と不正解の差が 0.14 まで縮む。最初の案（朱 `#f5807a`）では 0.077 しかなかったので、朱を暗く・赤寄りにして明るさの差（1.43:1）を付けた。それでも色だけには頼らず、アイコンと文字を必ず添える。
- 2 型では、黄緑と琥珀がほぼ同じに見える（0.051）。難易度 Normal のバッジは必ずラベルと棒の本数を出す。完了したマスを「金色（極めた）」で塗る段階を作るなら、冠などのアイコンで区別する。

## 難易度・ヒートマップ・紙のカード

### 難易度

緑の系統は「進捗（黄緑）」と「正解（青緑）」で使っているので、難易度には使わない。HTB / THM は Easy を緑にしているが、そこは真似しない。

| 難易度 | 色 | 棒の本数 | 備考 |
|---|---|---|---|
| Easy | `level-easy` `#6ac7f5`（空色） | 1 | |
| Normal | `level-normal` `#f9bb51`（琥珀） | 2 | 旧テーマの琥珀をここに残す |
| Hard | `level-hard` `#f17264`（朱） | 3 | 不正解と同じ色。出る画面（一覧と解答中）が違うので許す |
| Expert（予備） | `level-expert` `#bb8aef`（紫） | 4 | 今は使わない。4 段目を作るとき用 |

バッジは「棒の本数 + 色 + ラベル」の 3 つで示す（今の `DifficultyMeter` の棒を残す）。THM も電波の棒の本数と色の両方で示している。

### ヒートマップ

| 段 | 値 | 1 つ下の段とのコントラスト比 |
|---|---|---|
| `heat-0`（記録なし） | `#222336` | - |
| `heat-1` | `#384d19` | 1.65 |
| `heat-2` | `#5c771b` | 1.83 |
| `heat-3` | `#8fad29` | 1.99 |
| `heat-4` | `#cbe954` | 1.87 |

明るさが段ごとにほぼ同じ比で上がるように oklch の L を 0.39 / 0.53 / 0.70 / 0.885 にした。今の琥珀の段（茶色を通る）と同じく、途中の段は暗い黄緑になる。マスどうしの差は 3:1 に届かないので、今と同じく凡例・ツールチップ・その日の内訳で数字も出す。

### 紙のカード

単語帳の紙（`paper` `#f2e8d5` と `ink` `#2b261f`）はそのまま残す。生成りの紙と黄緑は相性がよい（黄緑の蛍光ペンで紙に印を付けた見た目になる）。

| トークン | 値 | 使う場所 |
|---|---|---|
| `ink-primary`（旧 `ink-amber`） | `#4b660a` | 紙の上の強調（品詞の枠、出典の強調）。`paper` の上で 5.39:1 |
| `marker` | `rgb(203 233 84 / 0.45)` | 紙の上の単語の印。`linear-gradient` で文字の高さの 12〜92% だけ塗り、蛍光ペンで引いた形にする |

## 書体

| 役割 | 書体 | 変更 |
|---|---|---|
| 本文（英文） | Literata | 今のまま |
| UI（日本語と英数字） | **端末の書体**（Mac・iPhone はヒラギノ角ゴシック、Windows は游ゴシック UI かメイリオ、Android は Noto Sans CJK） | 変える（M7-0。IBM Plex Sans JP をやめる。下の「UI の書体を端末の書体にする」） |
| コード・キー | IBM Plex Mono 400 / 500 | 今のまま |
| 数字・見出しの英字（新） | **Rubik 700 / 800 / 900** | 足す。連続日数・XP・% などの大きい数字、パスの「UNIT 1」「START」、祝う画面の英字。グローバルナビの数字には使わない（下の注） |

- Rubik は角を少し丸めた幾何学的な書体で、角丸のキーキャップ（マス）とそろい、丸すぎず技術系の固さも残る。
- 最初は Nunito を考えたが、Duolingo のブランドガイドが自社書体の代わりとして Nunito を挙げている（[visual-analysis.md](visual-analysis.md)）。使うと Duolingo の代替表示と同じ見た目に寄るのでやめた。
- 日本語のグリフは Rubik に無いので、`--font-display` は Rubik → UI の書体の順に並べる。日本語は UI の書体（端末の書体）で出る。
- next/font/google の `Rubik` を latin だけ読み込む（日本語のフォントより小さい）。Rubik に表の数字をそろえる `tnum` があるかは確かめていない。無ければ表の数字は今の `tabular-nums` を UI の書体 / Plex Mono で使う。
- グローバルナビの連続日数の数字は、Rubik ではなく UI の書体（700・`tabular-nums`）で出す。ナビは全ページに出るので、Rubik を使うと Rubik を使わない画面でも字形（latin で約 35KB）を読み込み、最初の表示が遅れる（M1-5 で `/` の Lighthouse の Performance が 79 から 76 に下がった）。Rubik は、Rubik を使う画面（大きい数字・パスの英字・祝う画面）だけで読む（`decisions.md` の D33 (1)）。

| 段 | 大きさ / 行の高さ | 書体 | 例 |
|---|---|---|---|
| display | 40px / 1.0、900 | Rubik | 連続日数「12」 |
| h1 | 28px / 1.3、700 | UI の書体 | ページの見出し |
| h2 | 20px / 1.4、700 | UI の書体 | 節の見出し |
| body | 15px / 1.6、400 | UI の書体 | UI の文 |
| reading | 18px / 1.75、400（大きさは読者が変えられる） | Literata | 英文 |
| caption | 12〜13px / 1.5、400 | UI の書体 | 注記 |
| eyebrow | 12px、800、字間 0.12em | Rubik | 「UNIT 1」 |

### UI の書体を端末の書体にする（M7-0、2026-12-13）

UI の書体は、日本語も英数字も端末の書体にし、書体のファイルを読まない。`--font-ui` は次の値にする（M7-0 の次の PR で入れる。入るまで後ろの「@theme に貼る CSS」は今の main の写しのまま）。`--font-display` も Rubik の後ろをこの並びにする。

```css
--font-ui: system-ui, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", Meiryo, "Noto Sans JP", sans-serif;
```

- 英数字は `system-ui`（Mac・iPhone は SF、Windows は Segoe UI、Android は Roboto）、日本語は 2 番目からの並びで出る。英数字だけ別の書体にすると 1 行の中で書体が混ざるので、UI は端末の書体の組み合わせに任せる
- `<html lang="ja">` を前提にする（中国語の字形で出ないため）。英数字は `system-ui` の書体で出るので、`tabular-nums` はそのまま効く
- 太さは端末の書体が持つものから近いものが出る。Mac のヒラギノ角ゴシック（`Hiragino Sans`）は W0〜W9 を持つので、#307 で 400・700 に寄せた `font-medium`・`font-semibold` の日本語は、Mac では元の太さに戻る

決めた理由:

- **統一感（オーナーの方針「シンプルに、統一感がとても大事」）**：画面ごとに書体が変わって見えず、全画面で同じ見え方になる。端末の書体は読み込みを待たないので、どの画面でも、初めて開いたときも、字形が途中で替わらない。IBM Plex Sans JP は約 120 個に分けて読むので、読解の和訳など新しい漢字が出る画面では、1 行の中で一部の字だけ遅れて替わる。mobile の UI もすでに端末の書体（mobile が読むのは Literata と IBM Plex Mono だけ）なので、web と mobile が同じ見え方になる
- **速さ**：#307 の測定で、IBM Plex Sans JP を外した版は 4 画面とも 85〜99 になった（#307 の版はランディング 74・ホーム 70.5・読解の一覧 75・文法の節 72）。C11 の 80 に測って届いているのはこの案だけ
- **参考の 2 サイトも日本語の書体を読まない**（2026-12-13 に Playwright で、ログインせずに確かめた）。Duolingo の日本語の頁（ja.duolingo.com）は、自社の書体（可変の Duolingo Sans 75KB・斜体 64KB、見出しの Feather Bold 25KB）を読むが、どれも仮名・漢字の字形が 0 で、日本語は `font-family: duolingo-sans, sans-serif` の後ろの端末の書体（Mac ではヒラギノ角ゴシック）で出る。TryHackMe は英語だけの頁（`lang="en"`）で、本文は Source Sans Pro（400・600・700、各 14KB）、見出しとボタンは Ubuntu（400・500・700、各 29〜34KB）をどちらも latin だけの自前のファイルで読み、CJK の書体は持たない
- **ブランドは英文と数字で出す**：アプリの見た目の違い（本を読む見た目）は英文の Literata・数字の Rubik・コードの IBM Plex Mono・色・ルミが担い、どれも残す。UI の日本語を端末の書体にしても、HTB と並べたときの違い（英文が明朝系）は変わらない

採らなかった案:

- **IBM Plex Sans JP を最初の描画の後に読んで差し替える（作者の案 b）**：初めて開いた画面で字形が 1 度替わり、新しい漢字が出る画面では一部の字だけ遅れて替わる。統一感の方針に合わない。行の高さと字の幅が変わってずれる恐れもあり、遅い回線では画面ごとに数百 KB を後から読み続ける
- **英数字だけ IBM Plex Sans（latin）にする（作者の案 a の形）**：UI の英数字は少なく（大きい数字は Rubik、コードは Plex Mono）、1 行の中で IBM Plex Sans の英数字と端末の書体の仮名が混ざる。書体のファイルを 1〜2 個増やすのに見た目の得が小さいので、英数字も端末の書体にする
- **字形を絞った自前の IBM Plex Sans JP**：#307 の本文のとおり（1 太さ 90KB、訳と辞書の漢字が 8〜37% 欠ける、OFL の予約名「Plex」で名前を変える必要がある）

気をつけること:

- 端末ごとに日本語の見え方が違う（Mac・iPhone、Windows、Android で別の書体）。1 人の利用者の中ではどの画面も同じに見えることを優先した
- 字の幅と行の高さが IBM Plex Sans JP と少し違う。次の PR で、ボタン・札・ナビ・カードの見出しの折り返しを 375px と 1280px で見る

## 角丸・影・間隔・動きの尺度

### 角丸

Tailwind の既定の `rounded-lg`（8px）などは今 55 か所で使っているので、値を上書きせず、役割名のトークンを足す。

| トークン | 値 | 使う場所 |
|---|---|---|
| `rounded-control` | 12px | ボタン、入力欄、選択肢 |
| `rounded-card` | 16px | カード、紙のカード |
| `rounded-tile` | 24px | 学習パスのマス |
| `rounded-full` | 999px | バッジ、進捗バー、トグル |
| `rounded-md`（既定 6px） | 6px | キー表示（kbd）、小さいチップ |

### 立体と影

暗い画面では影が見えにくいので、面の階層は明るさ（canvas → surface → raised → overlay）で作る。HTB / THM も同じで、影はほぼ使っていない（[visual-analysis.md](visual-analysis.md)）。影を使うのは次の 3 つだけ。

| トークン | 値 | 使う場所 |
|---|---|---|
| `shadow-lip-primary` | `0 4px 0 var(--color-primary-deep)` | 主ボタンの厚み |
| `shadow-lip-neutral` | `0 4px 0 var(--color-line-strong)` | 2 次ボタンの厚み |
| `shadow-card` | `inset 0 1px 0 rgb(255 255 255 / 0.04), 0 12px 32px -18px rgb(0 0 0 / 0.8)` | カード（上の縁の光と、下にだけ落ちる影） |
| `shadow-float` | `0 24px 48px -16px rgb(0 0 0 / 0.7)` | ポップオーバー、ダイアログ |
| `shadow-glow-primary` | `0 0 30px 2px color-mix(in srgb, var(--color-primary) 28%, transparent)` | 完了したマス、ルミのしっぽの光 |
| `shadow-glow-primary-sm` | `0 0 10px color-mix(in srgb, var(--color-primary) 60%, transparent)` | 灯った小さなマス（カレンダーの今日・連続日数・単語帳のふりかえり）、ロゴ、ナビの連続日数の明かりの点 |
| `shadow-glow-primary-md` | `0 0 18px color-mix(in srgb, var(--color-primary) 80%, transparent)` | ロゴのホバー |

光（`shadow-glow-primary*` と `highlight-glow` のキーフレーム）は `color-mix` で `--color-primary` から作る。主色を変えるときに `--color-primary` の 1 か所で済むようにするため。不透明度は初期値で、画面で強すぎれば下げる。

押せる物と押せない立体の札の影（`shadow-pressable`・`shadow-pressable-pressed`・`shadow-slab`）は M10 で足し、上の `shadow-lip-*` とボタン・選択肢のその場の厚み（`--lip`・`--lip-color`）を置き換える。値と決まりの正本は [game-3d-direction.md](game-3d-direction.md) の (c) で、ここには写さない。

### 間隔

Tailwind の既定（4px 刻み）を使い、使う段を絞る：4 / 8 / 12 / 16 / 20 / 24 / 32 / 48 / 64px。カードの内側は 20px、カードどうしは 16px、節どうしは 48〜56px。

### 動き

| トークン | 値 | 使う場所 |
|---|---|---|
| 押す | 80ms ease-out | ボタン・マスが沈む |
| 速い | 160ms | ホバー、色の切り替え |
| 基本 | 240ms | パネルの開閉 |
| ゆっくり | 420ms | ルミの登場、カードの出現 |
| 進捗の伸び | 600ms | 進捗バー |
| 待ちの出方 | 1s 待って 400ms `cubic-bezier(0.4, 0, 1, 1)` | 読み込み中のルミと明かりの点（[loading-screen.md](loading-screen.md)）。出始めが薄く、出た直後に中身が来ても点滅に見えない |
| `ease-out-soft` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | 出てくる動き（今の `lamp-on` などと同じ） |
| `ease-back` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | はねて止まる動き（着地、ポップ） |
| `ease-travel` | `cubic-bezier(0.45, 0, 0.55, 1)` | 場所の移動（ジャンプの横の動き） |
| 吸い込まれる | `cubic-bezier(0.55, 0, 0.75, 0.2)` | 得た XP の光の粒が、はじけた後に XP の札へ向かう動き（だんだん速くなる。M10-8 の `TRAVEL_EASING`） |
| 飛んでいく | 300ms `ease-out`。横の距離はカードの幅の 115% と画面の幅の長い方（`max(115%,100vw)`）。傾き 12 度と不透明度 0 を同じ時間で | 単語帳で答えたカード（ボタン・キー・はじく）。時間は幅で変えず、距離を画面の幅に合わせるので、どの幅でも約 60ms でカードの半分が画面の外へ出る（広い幅ほど px では速い）。薄くするのを後半だけにはしない。動きを減らす設定では飛ばずに切り替える |
| ためてはじける | 全体 900ms。0〜180ms で `scale` 0.4 → 1・不透明度 0 → 1（`ease-out-soft`）、360ms まで `scale(0.86, 0.74)` につぶれてためる（`ease-in`）、522ms に 1.3 倍へはじけ（`ease-out-soft`）、720ms に 0.95、900ms に 1 で落ち着く。後ろの光（`select` の 55% の放射の円）は 360ms に 0.85 倍・不透明度 0.8、522ms に 1.5 倍・1、900ms に 1.8 倍・0。はじける時刻（360ms）に `LightBurst` の粒（0.5 倍）と効果音。字は 360ms から 300ms で左から 6px 滑って出る（`ease-out-soft`）。押しの待ちは 1.5 秒で終える | レベルが上がった札（M10-11 の `LevelUpNote`）。節目の「ため → はじける → 落ち着く」 |
| 輪が満ちる | 輪（`ProgressRing`）の上に満ちた輪（`ratio` 1）を重ね、不透明度だけを 0 → 1（360ms）→ 0（240ms）。輪の線の長さは動かさない | ナビの HUD のレベルの輪（M10-11）。はじける時刻に数が替わり、札がふくらむ（M10-8 の `bumpXpChip`） |
| 演出の間 | 続けて出す演出は、前の演出の最後の動き（ナビの札の反応まで）が終わってから 400ms 後に次を始める。押して飛ばしたときは空けない | 完了の区画の演出の順（連続の明かり → レベル。M10-15 が入れる） |

押せる物を離したときの戻り（180ms の `ease-spring`。ボードのマスは `ease-back`）は M10 で足す。値は [game-3d-direction.md](game-3d-direction.md) の (c)。

学習パスの演出の時間は [learning-path-motion.md](learning-path-motion.md) に書く。`prefers-reduced-motion: reduce` のときは、移動・拡大・ループする動きを止め、200ms 以下の色と不透明度の切り替えだけにする。レベルが上がった札は、区画の出る順の終わり（1.5 秒）に最後の形で出し、粒を出さない。ナビの輪は止めずにすぐ次のレベルにする。

## 部品の見た目

試作（[`prototypes/index.html`](prototypes/index.html)）にすべて並べてある。

### ボタン

| 種類 | 地 | 文字 | 厚み（lip） | ホバー | 押したとき |
|---|---|---|---|---|---|
| primary | `primary` | `on-primary` 700 | 4px `primary-deep` | 地が `primary-bright` | 4px 沈み、厚みが 0 |
| secondary | `raised` + 内側 2px の `line-strong` | `fg` | 4px `line-strong` | 地が `overlay` | 同上 |
| ghost | なし | `fg-muted` | なし | 地が `raised`、文字が `fg` | なし |
| danger | `wrong` | `on-wrong` | 4px `wrong-deep` | - | 同上 |
| disabled | `raised` | `fg-faint` | 4px `line` | なし | 沈まない |

- 高さ：sm 34px（厚み 3px）、md 44px（4px）、lg 54px（5px）。角丸は `rounded-control`（sm だけ 10px）。
- 厚みの分だけ下に余白（`margin-bottom`）を取り、押して沈んでも周りが動かないようにする。
- フォーカスは `outline: 2px solid var(--color-focus); outline-offset: 3px`。黄緑のボタンでも 3px の隙間で輪が見える。
- キーの表示（`⌘↵` など）はボタンの文字色の枠線で描き、ボタンの中に入れる。

### カード

- 地 `surface`、枠 1px `line`、角丸 `rounded-card`、`shadow-card`、内側の余白 20px。
- 一覧の行（問題の一覧）は、ホバーで地を `raised` にし、左端に 3px の黄緑の縦線を出す。

### 選択肢（4 択）

| 状態 | 枠（2px） | 地 | 厚み（4px） | 形 | 記号の箱（A〜D） |
|---|---|---|---|---|---|
| 既定 | `line-strong` | `raised` | `line-strong` | 立体。押すと沈み、離すとはねて戻る | 枠（`line-strong`）だけ |
| 選択中 | `select` | `select-wash` | `line-strong`（沈めて見えない） | 沈んだまま | `select` で塗り、文字は `on-select` |
| 正解 | `correct` | `correct-wash` | `correct-deep` | 立体 | `correct` で塗り、文字は `on-correct`。右に ✓「正解」 |
| 不正解（自分の答え） | `wrong` | `wrong-wash` | `wrong-deep` | 沈んだまま | `wrong` で塗り、文字は `on-wrong`。右に ✕「あなたの回答」 |
| 採点の後のほか | `line` | `raised` | `line` | 立体 | 枠（`line`）だけ、文字は `fg-faint` |

- 選択中の厚みの色を `select` の仲間にしないのは、選び直して戻るときに `ease-spring` で厚みの色まで行き過ぎるため。選ぶと 80ms の `ease-out` で沈み、外すと `PRESSABLE_CLASS` の戻りではねる。
- 採点の直後、自分の答えた正解は沈んだ形から 1 回はねて立つ（180ms、`ease-spring`）。文法の確認問題だけで、お試しと読解は採点の後に選択肢が画面に無いのではねさせない。動きを減らす設定では立体で出る。
- 選択肢の本文は Literata（英文なので）。高さは 56px 以上（上下の余白 12px）。高さ 500px 以下の窓（`short-window:`）は上下の余白を 8px に詰めて 48px 以上にする（押せる高さ 44px と下の厚み 4px が残る）。横向きと画面のキーボードが出た縦向きで、開いた設問のシートに入る選択肢を増やすため（M10-R3）。文法の確認問題・読解の結果の振り返り・お試しにも同じ形で効く。

### バッジ

高さ 24px、角丸 `rounded-full`、12px 700。

| 種類 | 見た目 |
|---|---|
| 難易度 | 色の 10% の地 + 色の文字 + 棒 3 本（該当の本数だけ濃く） |
| タグ | 地なし、1px `line-strong` の枠、Plex Mono、`fg-muted` |
| 出典（Docs / GitHub） | 高さ 20px、角丸 6px、黄緑の 45% の枠と黄緑の文字 |
| 完了 | `primary` で塗り、`on-primary` の文字と ✓ |
| 未挑戦 | 1px `line` の枠と `fg-faint` |

### 進捗バー

- 高さ：sm 8px、md 14px、lg 18px。角丸 `rounded-full`。
- 溝：`raised` に内側の影 `inset 0 2px 3px rgb(0 0 0 / 0.35)`。
- 値：`primary`。md 以上は上に光の筋（左右 7px あけた高さ 3px の白 45%）を入れ、つやのある棒に見せる（Duolingo の棒の作り）。
- 伸びるときは 600ms `ease-out-soft`。

### タブ

| 種類 | 見た目 | 使う場所 |
|---|---|---|
| 下線のタブ | 選択中は `fg` 700 と、下に高さ 3px・上だけ角丸の黄緑の線 | ページの中の切り替え |
| 分割ボタン（segmented） | 溝 `canvas` + 1px `line`（内側）、角丸 `rounded-control`、内側の余白 4px。選択中はナビの今いるタブと同じ暗い面のキーキャップ（`TAB_KEYCAP_CLASS.current`：面の光、`raised` の地、厚み 4px の `line-strong`、床の影、`fg` 700、ホバーで `overlay`）で、選ぶと `ease-spring` で立ち上がる。ほかは溝の中の平らな文字（`TAB_KEYCAP_CLASS.idle`：`fg-muted` 500、ホバーで `fg` と `raised` の 60% の地）で、外すと 180ms の `ease-out` で平らに戻る。項目の高さ 32px（押せる範囲は 44px）、溝の高さ 44px。360px 未満は項目の左右の余白を詰めて 1 行に収める | 読解の一覧の並べ替え、文法の章の状態（進捗の「1 年 / 今月」は M10-R2 でこの形にそろえる） |
| ナビのタブ（サイドバー・下のタブ） | 今いる項目は `TAB_KEYCAP_CLASS.current`（分割ボタンの選択中と同じキーキャップ）と太字のラベル。ほかは `TAB_KEYCAP_CLASS.idle` の平らな文字（サイドバーはホバーで `raised` の 60% の地）。どの項目も厚みの分 4px の余白を取り、今いる項目が替わっても位置を動かさない。下のタブは項目を上下 6px 小さくしてキーキャップの形を見せ、押せる範囲はタブの枠いっぱいに戻す。強制カラーでは今の項目の輪郭を `Highlight` の枠で残す | 学習の入口の切り替え |

### ナビの HUD の札

連続日数と XP を、上のバー（640px 未満）とサイドバーに小さな札で出す。押せる札はキーキャップ、押せない札は立体の札（slab）にして、形で見分ける。

| 部分 | 見た目 |
|---|---|
| 形（共通） | 高さ 36px 以上、角丸 10px、左右の余白 6px。数が増えても折り返さず札の幅を広げる。押せる札と押せない札を並べても面の高さがそろうよう、どちらも厚みの分 4px の下の余白を取る |
| 連続日数（押せる札） | 救済の上限が 1 以上のとき。暗い面のキーキャップ（`PRESSABLE_CLASS`・`FACE_LIGHT_CLASS.dark`、`raised` の地、厚み 4px の `line-strong`、ホバーで `overlay`）で、押すと救済の残りとしくみの説明が開き、開いている間（`aria-expanded`）は沈んだまま。中は明かりの点（10px。今日学んだら `primary` と `shadow-glow-primary-sm`、まだなら `line-strong`）、「N 日」（UI の書体 16px 700・`tabular-nums`、0 日は `fg-muted`）、救済の印。上限が 0 なら押せない札にする |
| XP とレベル（押せない札） | `Panel` の slab と同じ面（`surface` の地、1px `line` の枠、`shadow-slab`）。中は「Lv」（11px 700 `fg-muted`。360px 未満では外す）、次のレベルまでの割合で満ちる輪（`ProgressRing` の sm：24px、`select`）とその中のレベルの数（11px 700 `fg`）、XP の数（16px 700 `select`。0 は `fg-muted`）と「XP」（12px `fg-muted`） |
| 並べ方 | 640px 未満は上のバーの右に、連続日数・XP・アバターを間 6px で横に並べる。アイコンだけのサイドバーでは下に縦に積み（XP の札の中も輪・数・単位を縦に積む）、広げたサイドバーではロゴの下に横に並べる（1 行に収まらなければ XP の札を次の行へ回す） |
| 動き | 頁を読み込んだとき・頁を移ったときは動かさず、点は灯っているか消えているかの形だけ。押せる札は押すと沈んで戻る |
| 読み上げ | 点・数・輪は読まず、「連続学習 N 日。今日は学習済み。救済は残り N つです」「累計 120 XP、レベル 4、次のレベルまで 30 XP」の 1 文で読む |

### 入力

- 高さ 44px、角丸 `rounded-control`、地 `canvas`、枠 2px `line-control`。
- フォーカス：枠が `focus`、外に 4px の `focus` の 15%（D13。キーボードのフォーカスの輪と同じ系統にする）。
- 危険の操作の確認（アカウント削除で文字を打つ欄）：フォーカスの枠が `wrong`、外に 4px の `wrong` の 15%。
- エラー：枠が `wrong`、外に 4px の `wrong-wash`、下に ✕ と文（12px `wrong`）。
- トグル：38×22px。オンは地が `primary`、つまみが `on-primary`。

### 読み込み中の重ね

骨組み（M1-9）の上に、待ちが 1 秒を超えたときだけ重ねる部品（`LoadingWait`）。いつ・どこに出すかは [loading-screen.md](loading-screen.md)。

| 部分 | 見た目 |
|---|---|
| ルミ | `fly`（2D のベクター）96px。上下 10px の浮き沈み 1.2 秒（character.md の `fly`） |
| 明かりの 3 つの点 | 直径 6px の `primary`、間 4px。1.2 秒で不透明度 0.25 → 1・大きさ 0.75 → 1、0.2 秒ずつずらして左から灯す。灯ったときに `primary` の 80% の 8px の光 |
| 文 | 14px `fg-muted`。「読み込んでいます」、5 秒で「時間がかかっています」 |
| もう一度読み込む | 10 秒で出る文字のリンク。14px 600 `fg`、下線、押せる範囲 44px |
| 札（本文に重ねるとき） | 地 `surface` の 95%、角丸 `rounded-card`、影 `shadow-float`、内側 16px / 20px |
| 送信中のボタンの点 | 押した後の待ちでは、送信中のボタンの文字の左に、文字の色（`currentColor`）の同じ 3 つの点。押してから 1 秒で、幅 0 → 26px と不透明度を 300ms で開く |
| 動きを減らす設定 | ルミは静止画、点は不透明度 0.6 のまま、出し方は 160ms の不透明度だけ |

### 完了の区画

結果・ふりかえり・節の完了・章末テストの結果の上に置く部品（`CompletionHero`）。中身と出る順は [completion-screen.md](completion-screen.md)。

| 部分 | 見た目 |
|---|---|
| ルミ | 112px（640px 以上 128px）。足元に `primary` の 22% の楕円 |
| 見出し | Rubik 800 26px（360px 未満は 24px） `fg`。一言は 14px `fg-muted` |
| 得たもの | 3 つの札を等しい幅で横に並べる（間 8px / 12px）。地 `raised` の 60%、枠 1px `line`、角丸 `rounded-card`。名前 11px 700（正解 `correct`・覚えた `primary`・XP `select`・時間とまだ `fg-muted`）、数 Rubik 800 26px（XP だけ `select`）、補足 11px `fg-faint` |
| XP の内訳 | 札の下に 1 行、12px `fg-muted`。読点でつなぐ |
| 動き | ルミ 0ms → 見出し 120ms → 一言 200ms → 札 240 / 360 / 480ms（数え上げ 600ms）→ 内訳 760ms → 連続日数 1000ms。1.5 秒以内、押せば飛ぶ |

### 取り直しの失敗の知らせ

エラーの画面で「もう一度読み込む」がまた失敗したときに、説明の文の下に出す（[screens.md の「エラーの画面（取り直しにまた失敗したとき）」](screens.md#エラーの画面取り直しにまた失敗したとき)）。枠 1px `wrong` の 50%、地 `wrong-wash`、角丸 `rounded-control`、内側 8px / 12px、左に ✕（`wrong`）。出るたびに 0.6 秒で地が一度明るくなる（動きを減らす設定では不透明度だけ）。

### 学習パスのマス

[learning-path-motion.md](learning-path-motion.md) に書く。

### 張り付く主要ボタンの区画（640px 未満）

640px 未満で主要ボタンの区画（`BottomActionBar`。開始確認の「開始する / 再開する」、設定の「目標を保存」）は下のタブの上に張り付く（M1-12）。張り付いている間は後ろの本文が区画の下へ流れるので、**切れ目を線で引かず、淡い地で溶かす**（M1-12a、品質ゲートの C13）。見本は [`prototypes/sticky-action-bar/index.html`](prototypes/sticky-action-bar/index.html)。

![左が今、右が直した後（開始確認の再開と設定の週の目標、375 × 667）](prototypes/screenshots/sticky-action-bar-375.png)

#### 張り付いている間の上端

| 項目 | 値 |
|---|---|
| 淡い地 | 区画の上端の外に重ねる（区画の上に 24px はみ出す。押す操作は通す）。`surface` の不透明度 0% から、区画の地と同じ `surface` の 95% へ、上から下の直線のグラデーション（Tailwind では `bg-linear-to-b from-surface/0 to-surface/95`） |
| 高さ | 24px。本文の `text-sm` の 1 行（行の高さ 22.75px）が丸ごと淡くなる高さ。16px だと 1 行の高さに足りず、文字の上の部分がくっきり残ったまま途中で消える（行の高さからの計算） |
| 上の線 | 張り付いている間は消す（`border-transparent`）。線が文字の途中を横切るのが「壊れたように見える」原因だったため。張り付いていないとき（区画が本来の位置にあるとき。640px 以上も）は今の線（`line`）を残す |
| 影 | 足さない。暗い地では上向きの影が黒い帯に見え、切れ目がかえって目立つ |
| 出し入れ | 張り付いた・離れたときに、淡い地と線を 160ms の不透明度で切り替える（「速い」）。動きを減らす設定では切り替えだけ |
| 色のトークン | 新しく作らない。区画の地（`surface`）から作るので、地の色を変えれば追従する |
| ダーク / ライト | アプリは暗いテーマだけ。区画は `surface` の地（カード・パネル）の中に置く前提で、生成りの紙（`paper`）の上には置かない。紙の上に置くときは、同じ作りで `paper` の 0% → 95% にする |

#### ナビの外の画面（画面の下端に止める）

下のタブの無いナビの外の画面（単語帳のふりかえり・読解の結果・章末テストの結果）では、主要ボタンの区画を画面の下端に止める。#192（M1-12b）の `BottomActionBar` の `placement="page-bottom"` の形を正とし、読解の結果の今の下の区画（`ResultScreen` の `sticky bottom-0 border-t border-line bg-surface/95`）は M2-7（完了の区画）でこの形にそろえる。

| 項目 | ナビの外（`page-bottom`） | 参考：カードの中で下のタブの上（`card-above-tab`。開始確認・設定・文法の節の完了の区画） |
|---|---|---|
| 止める位置 | 画面の下端（`bottom: 0`） | 下のタブの上（上の線の 1px を足す） |
| 地 | 張り付いている間は `canvas` の 95% とぼかし。本来の位置では透かす（`canvas` の地はページの後ろの光より暗く、区画だけが暗い帯に見えるため） | `surface` の 95%（カードの地） |
| 上の線 | 出さない（張り付いている間も本来の位置でも） | 本来の位置でだけ `line` |
| 淡い地 | 張り付いている間だけ、区画の上に 24px、`canvas` の 0% → 95% | 同じ作りで `surface` から |
| 下の安全域 | 区画の余白で覆う（上 12px、下 `12px + env(safe-area-inset-bottom)`。iPhone のホームバーの帯も区画の地にする） | 下のタブが覆う |
| 角と幅 | 角を丸めない。640px 未満では地を画面の左右の端まで広げる | カードの下の角に合わせて丸める |
| 出し入れ | 張り付いた・離れたときに、地・淡い地を 160ms で切り替える（最初の判定の後から。開いた直後に見た目が動かないように） | 同じ |
| ボタンの並び | 2 つのときは等分（間 8px）にし、主要ボタンを右、副を左（読解の結果の今の並び）。1 つのときは幅いっぱい | 同じ。2 つのときは等分（間 8px）で主要ボタンを右、副を左（文法の節の完了の区画。#220）、1 つのときは幅いっぱい。区画が 1 行（ボタンの高さ 44px）に収まり、後ろの本文を隠す量が少ない。375px で「章末テストへ」の長さ（155px）まで 1 行に収まる |
| 張り付かせる幅 | 主要ボタンがほかに出ない幅。単語帳のふりかえり・章末テストの結果は 640px 未満、読解の結果は 1024px 未満（1024px 以上は上のバーにボタンがある） | 640px 未満 |

そろえる先を `page-bottom` にした理由：

- 読解の結果の今の区画は、上の線がいつも出て、張り付いている間に後ろの本文と設問を文字の途中で横切る。M1-12a で開始確認の区画から線を外したのと同じ理由（品質ゲートの C13）
- 下の安全域を覆わないので、iPhone ではボタンの下にホームバーの帯が地の無いまま残る
- `surface` の地は、ナビの外の画面のページの地（`canvas`）の上で明るい帯になり、区画だけが浮いて見える

M2-7 でそろえること（#192 は今の形のまま進める）：読解の結果の下の区画を `BottomActionBar` の `page-bottom` にし、張り付かせる幅を 1024px 未満にできるようにする（`page-bottom` の幅の条件を props で選ぶ）。単語帳のふりかえりの 2 つのボタン（#192 では中央に寄せて並ぶ）を等分にし、主要ボタン「もう 1 回」を右に置く。完了の区画（[completion-screen.md](completion-screen.md)）で区画の上の高さが増えるので、どちらの画面も 375×667 で主要ボタンが最初の画面に入ることを確かめる。

#### パネルの中の固定の区画

張り付くのではなく、パネルの下にいつも置く区画（読解の解答の、1024px 未満の設問のシートの「提出する」の区画と、1024px 以上の設問の列の「前の設問・次の設問」の区画）は、上の中身が区画の線の所でスクロールの箱ごと切れる。線が文字を横切らないので、**線を残し、線の上に淡い地を重ねて切れ目を溶かす**（M10-R3、品質ゲートの C13）。

| 項目 | 値 |
|---|---|
| 淡い地 | 区画の線の上に 24px 重ねる（押す操作は通す）。`surface` の 0% → 100%（パネルの地が不透明の `surface` なので、95% だと線の真上に文字が 5% 残る）。置き方と高さは張り付く区画と同じクラスを使い、色だけ区画の地に合わせる |
| 上の線 | 残す（`line`）。上の設問の番号の行の線と対になり、区画の境を示す。線は区画の内側の要素に引き、淡い地は外側の箱に置く（同じ要素に重ねると線まで淡くなる） |
| 出し入れ | しない。窓の高さに依らず付く。中身が全部入るときと一番下まで送ったときは、下の余白の上に来て見えない |
| 上の中身の余白 | 淡い地の高さと同じ下の余白とスクロールの余白（24px）を取り、一番下まで送った最後の選択肢と Tab で移った要素を淡い地の裏に入れない |

#### 本文の列に浮かぶ読み上げのバー

読解の解答と結果の、本文の列の下端に張り付く読み上げのバー（`ReadAloudBar`）は、区画ではなく列の中に浮く札として扱う（M10-R3a）。区画の切れ目を淡い地で溶かす作りは当てはめず、バーの下だけを埋める。

| 項目 | 値 |
|---|---|
| 止める位置 | 1024px 以上は本文の列の下の余白（20px）の上。1024px 未満は、解答は閉じた設問シートの上 16px、結果は下の区画の上 12px |
| バーの下 | バーの外側の箱の `::after` で、バーの下から止める位置の下端まで（1024px 以上は 20px、1024px 未満の解答は 16px）を `canvas` の地で埋める。幅は外側の箱と同じにし、段落番号の列も覆う。高さは本文の列の下の余白より高くしない（一番下まで送れる量が増える）。1024px 未満の結果は、下の区画の淡い地がかかるので埋めない |
| バーの上 | 淡い地を重ねない。枠と影のある札の上端で本文が裏へ入るのは重なりとして読め、淡い地は札のすぐ上の読んでいる行を淡くするため |
| 本文の列の地 | 帯を置く本文の列は `canvas` の地にする（解答は画面全体、結果は 1024px 以上の本文の列）。後ろの光（`.app-backdrop`）の上に `canvas` の帯を置くと、色差（ΔE76 で 2.0〜5.5）で板に見えるため |
| 低い窓（1024px 未満の高さ 500px 以下） | 読み上げが止まっていて Pro の案内も閉じている間は本文の後ろに置き、再生中と一時停止中（止めるまで）と、段落の ▶ で Pro の案内を開いている間だけ張り付かせる。一時停止の間も再開と停止を読んでいる所で押せるようにし、案内を開いたときに本文の末尾まで送られないようにするため。張り付く・戻るは位置の切り替えだけにし、動きを付けない |
| 読み上げ中の位置に戻る（Pro） | バーの上 8px に出し、バーと一緒に張り付く。低い窓でも出す（押すか追いかけに戻ると消える一時の表示なので、張り付く高さを詰めない） |

#### 再開の知らせ

開始確認で前回の挑戦を再開できるとき、カードの中の再開の知らせ（`ResumeNotice`）に、残り時間・回答数と期限を出す。幅によらず同じ形で、張り付く区画には「再開する」だけを置く（M10-R4。同じ数字を 2 か所で読ませず、低い画面で張り付く区画を小さく保つため）。

| 項目 | 値 |
|---|---|
| 文言 | 1 行目「前回の続きから再開できます。」、2 行目「残り 4:12、回答 2 / 4。」、3 行目「あと 23 時間で期限切れになります。」。時間を過ぎていれば「超過 +1:05、回答 2 / 4。」。期限まで 1 時間未満なら「あと 1 時間以内に期限切れになります。」。期限の時間は切り上げ（`summarizeExpiry` の数え方） |
| 文字 | `text-sm`、行の高さ `leading-relaxed`。1 行目は `fg`、2・3 行目は `fg-muted` と `tabular-nums` |
| 期限が近いとき | 期限まで 1 時間未満の期限の文を `warning` にする（「1 時間以内」の文字でも伝わるので、色だけに頼らない）。ホームの再開の知らせ（`ResumeAttemptNotice`）と同じ |
| 並べ方 | 残り時間・回答数と期限は行を分ける（幅で行の数を変えない）。期限の文は文節の切れ目で折り返す（`[word-break:auto-phrase]`。320px で「…期限切れに / なります。」） |
| 読み込みの前 | 残り時間と回答数は端末に保存した途中経過から出すので、ハイドレーションの後に出す。行の高さは最初から取っておく（C10）。期限はサーバーの値から出せるので最初から出す |
| 公開を終了した問題 | 「この問題は公開を終了しています…」の文を、知らせの最後に足す |

## アイコン

ナビの 5 つのアイコンと解く節の鉛筆は [`prototypes/icons/`](prototypes/icons/)（試作の「ナビのアイコン」の節、スクリーンショットは [`nav-icons.png`](prototypes/screenshots/nav-icons.png)）。これから描くアイコンも同じ決まりで描く。

| 項目 | 決まり |
|---|---|
| 格子 | `viewBox="0 0 24 24"`。線の外側を 2〜22 の内に収める（周りの 2 は余白） |
| 線 | `stroke-width="2"`、`stroke-linecap` と `stroke-linejoin` は `round`、`fill="none"`、色は `currentColor`。面を塗らない |
| 角 | 四角の角の丸みは 2。立方体と、45° の折れ線を続けた回路の模様は描かない（[HTB との距離の取り方](#htb-との距離の取り方)） |
| 作り | 1 つのアイコンを 1 本の `path` で描く。React の部品に `d` をそのまま写せるようにするため |
| 大きさ | 24px（サイドバー・下のタブ）。20px でも見分けられることを確かめてある。線は大きさに比例して細る（20px で 1.67px） |
| 色 | 今いない項目は `fg-muted`、今いる項目とホバーは `fg`。黄緑にしない（ナビの黄緑は、連続日数の明かりの点だけ） |
| 今いる印 | 塗りつぶしの版は作らない。アイコンは線画のまま `fg` にし、サイドバー・下のタブとも、今いる項目を暗い面のキーキャップ（[タブ](#タブ)のナビのタブ）と太字のラベルで示す。括弧やグラフには塗る面が無く、塗りの版では 5 つの描き方がそろわないため。キーキャップの形と太字があるので、色だけに頼らない |
| 意味 | 1 つの意味に 1 つの形。学習パスのマスの種類（読解・単語・文法）もナビと同じ形を使う（試作のマスはまだ本・カード・Aa なので、マスを作るときに替える） |
| 写さない | Duolingo・HTB・THM のアイコンを写さない。炎は使わない（`decisions.md` の D7） |

| 項目 | ファイル | 形 | 選んだ理由 |
|---|---|---|---|
| ホーム | `nav-home.svg` | 家と弓形の戸口 | どのアプリでも通じる。戸口を弓形にして角の丸みをそろえる |
| 読解 | `nav-passages.svg` | 上に `< >`、下に長さの違う 2 行 | 公式ドキュメント（コードと地の文）を読んで解く。外形を紙にしない（前の仮の本と単語の紙が、アイコンだけの幅で同じ形に見えた。D37 (2)） |
| 単語 | `nav-vocabulary.svg` | 横長のカードに A、後ろに傾いた 2 枚目 | 単語帳のカード。傾けて、コピーのアイコン（ずらして重ねた 2 枚の四角）と分ける |
| 文法 | `nav-grammar.svg` | 開いた本 | 章と節で読み進める解説書（教科書の頁）。本は文法だけに使い、読解には使わない |
| 進捗 | `nav-progress.svg` | 軸と右上がりの折れ線、先に輪 | 記録と予定。進んだ先に明かりが灯る形にして、ルミの明かりとつなぐ |
| 解く節（学習パスのマス・文法の目次・章のトップ） | `section-practice.svg` | 45° の鉛筆。消しゴムの端を丸め、口金の線と削った先の線 | 確認問題をまとめて解く節。読む節（開いた本）と並べて見分けられ、ナビの 5 つのどれとも形が重ならない。`d` は `M16.5 3.5a2.83 2.83 0 0 1 4 4L10 18l-6.5 2.5L6 14zM14.5 5.5l4 4M6 14l4 4`。20 / 24 / 32px とマス（30px、線 2.2）の 3 状態で見た（[`icon-practice-2x.png`](prototypes/screenshots/icon-practice-2x.png)、見本は [`prototypes/icons/sheet.html`](prototypes/icons/sheet.html)） |

確かめ方：暗い地（`canvas` / `surface`）の上で、20 / 24 / 32px と、72px のサイドバー・240px のサイドバー・下のタブに並べ、等倍（1x）と 2x で撮って、名前なしで 5 つを見分けられることを確かめた。等倍の 20px では単語の A の穴がつぶれるが、カードの外形で見分けられる。色覚の 1 型・2 型の再現（Machado 2009、強さ 1.0。[`nav-icons-color-vision.png`](prototypes/screenshots/nav-icons-color-vision.png)）でも、アイコンは灰色の線のままで形だけで見分けられ、今いる印の線も見える。

## @theme に貼る CSS

`apps/web/src/app/globals.css` の先頭から `@theme { ... }` の終わりまでの写し。2026-12-04 の main と 1 行ずつ突き合わせ、まだ main に入っていない `--color-shine`（#165。D26 (2)）も足してある。`--font-rubik` はルートレイアウトの next/font で定義する。`.app-backdrop` は後ろの「背景」の CSS。

`globals.css` のトークンを足す・値を変える PR がマージされたら、上の表とこのブロックも直す。ずれていたら `globals.css` を正にする。

```css
@import "tailwindcss";

/**
 * 書体の変数（`--font-literata` 等）はルートレイアウトの next/font が定義する
 */
@theme inline {
  --font-reading: var(--font-literata), Georgia, serif;
  --font-ui: var(--font-plex-sans-jp), system-ui, sans-serif;
  --font-code: var(--font-plex-mono), ui-monospace, monospace;
  /**
   * Rubik は latin だけ読み込むので、日本語は Plex Sans JP で出す
   */
  --font-display: var(--font-rubik), var(--font-plex-sans-jp), system-ui, sans-serif;
}

/**
 * tech-english のデザイントークン（ダークテーマ）
 *
 * 面は紫に寄せた「夜の藍」にし、HTB / THM の紺と離す。
 * 差し色は黄緑（ホタルの光）で、進捗と主ボタンだけに使う。正誤・選択中は別の色にする。
 */
@theme {
  --color-canvas: #111221;
  --color-surface: #191a2a;
  --color-raised: #222336;
  --color-overlay: #2b2d41;
  --color-line: #2d2f3f;
  --color-line-strong: #44465b;
  /**
   * 入力欄・トグルの枠。部品の境目として canvas / surface / raised の上で 3:1 を満たす
   */
  --color-line-control: #6a6d83;
  --color-fg: #e8e9f2;
  --color-fg-muted: #adb0c3;
  /**
   * overlay の上では 4.5:1 を切るので、overlay の上の小さい文字には使わない
   */
  --color-fg-faint: #8b8da3;

  --color-primary: #cbe954;
  --color-primary-bright: #e3f887;
  --color-primary-deep: #7d9d28;
  --color-primary-shade: #516f05;
  --color-primary-wash: rgb(203 233 84 / 0.14);
  --color-on-primary: #1c2605;
  --color-focus: #e3f887;
  --color-shine: rgb(255 255 255 / 0.45);

  /**
   * 提出前に選んだ状態。正解の青緑と、進捗の黄緑のどちらとも紛れないように藤色にする
   */
  --color-select: #9ca1f8;
  --color-select-wash: rgb(156 161 248 / 0.14);
  --color-on-select: #15163a;

  --color-correct: #5addc7;
  --color-correct-deep: #148d7f;
  --color-correct-wash: rgb(90 221 199 / 0.14);
  --color-on-correct: #062a24;
  --color-wrong: #f17264;
  --color-wrong-deep: #a43b36;
  --color-wrong-wash: rgb(241 114 100 / 0.14);
  --color-on-wrong: #2a0b08;
  --color-warning: #f9bb51;

  /**
   * 難易度。緑の系統は進捗と正解に使っているので Easy を緑にしない
   */
  --color-level-easy: #6ac7f5;
  --color-level-normal: #f9bb51;
  --color-level-hard: #f17264;
  --color-level-expert: #bb8aef;

  --color-heat-0: #222336;
  --color-heat-1: #384d19;
  --color-heat-2: #5c771b;
  --color-heat-3: #8fad29;
  --color-heat-4: #cbe954;

  --color-code-keyword: #d3a8f2;
  --color-code-string: #a9d5a1;
  --color-code-fn: #90c6f0;
  --color-code-comment: #6d778d;

  /**
   * 単語帳の紙のカード（読書灯に照らされた生成りの紙と墨色の文字）。暗い画面の中でカードだけを明るくする
   */
  --color-paper: #f2e8d5;
  --color-paper-deep: #e9dcc3;
  --color-paper-edge: #d8c9ac;
  --color-ink: #2b261f;
  --color-ink-muted: #6b6152;
  --color-ink-faint: #998c76;
  --color-ink-primary: #4b660a;
  --color-marker: rgb(203 233 84 / 0.45);

  /**
   * 学習パスのマス（キーキャップ）。上面と、下に見える側面の色
   */
  --color-tile-locked-top: #2a2c44;
  --color-tile-locked-wall: #1a1b2b;
  --color-tile-current-top: #34375a;
  --color-tile-current-wall: #202238;

  /**
   * Tailwind 既定の rounded-lg などは今の画面で使っているので上書きせず、役割名で足す
   */
  --radius-control: 12px;
  --radius-card: 16px;
  --radius-tile: 24px;

  --shadow-lip-primary: 0 4px 0 var(--color-primary-deep);
  --shadow-lip-neutral: 0 4px 0 var(--color-line-strong);
  --shadow-card: inset 0 1px 0 rgb(255 255 255 / 0.04), 0 12px 32px -18px rgb(0 0 0 / 0.8);
  --shadow-float: 0 24px 48px -16px rgb(0 0 0 / 0.7);
  --shadow-glow-primary: 0 0 30px 2px color-mix(in srgb, var(--color-primary) 28%, transparent);
  --shadow-glow-primary-sm: 0 0 10px color-mix(in srgb, var(--color-primary) 60%, transparent);
  --shadow-glow-primary-md: 0 0 18px color-mix(in srgb, var(--color-primary) 80%, transparent);

  --ease-out-soft: cubic-bezier(0.2, 0.8, 0.2, 1);
  --ease-back: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-travel: cubic-bezier(0.45, 0, 0.55, 1);

  --animate-lamp-on: lamp-on 420ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
  --animate-card-rise: card-rise 280ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
  /**
   * カードを横に裏返す。真横（90deg）で面を差し替え、反対側から戻ってくる。終わった後は変形を残さない（3D の変形が残ると文字がぼやけるため、
   * fill-mode は backwards にして最後のキーフレームを残さない）
   */
  --animate-card-flip: card-flip 440ms cubic-bezier(0.45, 0, 0.25, 1) backwards;
  /**
   * 発音を再生している間、スピーカーの音の波を順に明滅させる（波ごとに animation-delay をずらす）
   */
  --animate-sound-wave: sound-wave 900ms ease-in-out infinite;
  /**
   * 1 文を再生している間、単語の強調の線をゆっくり光らせる
   */
  --animate-highlight-glow: highlight-glow 1.6s ease-in-out infinite;
  /**
   * 行数で切る 1 文（カードの裏）では外側の光が切れるので、内側に光らせる
   */
  --animate-highlight-glow-inset: highlight-glow-inset 1.6s ease-in-out infinite;
  /**
   * 学習パスの現在地の輪。目で追える速さ（1.8s）にして、急かさない
   */
  --animate-ring-pulse: ring-pulse 1.8s ease-in-out infinite;
  /**
   * 完了したマスが足元から円を広げて黄緑に変わる。マスの中の塗りの層に付ける
   */
  --animate-tile-light: tile-light 360ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
  --animate-bob: bob 2.4s ease-in-out infinite;

  @keyframes card-flip {
    0% {
      transform: perspective(1600px) rotateY(0deg);
    }
    50% {
      transform: perspective(1600px) rotateY(90deg);
    }
    50.01% {
      transform: perspective(1600px) rotateY(-90deg);
    }
    100% {
      transform: perspective(1600px) rotateY(0deg);
    }
  }

  @keyframes card-rise {
    0% {
      opacity: 0.6;
      transform: translateY(10px) scale(0.97);
    }
    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  /**
   * 押す前の見た目（不透明度 1）から始めて薄くし、また戻す（始まりで波が飛ばないように）
   */
  @keyframes sound-wave {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.25;
    }
  }

  @keyframes highlight-glow {
    0%,
    100% {
      box-shadow: 0 0 0 0 transparent;
    }
    50% {
      box-shadow: 0 0 12px 2px color-mix(in srgb, var(--color-primary) 55%, transparent);
    }
  }

  @keyframes highlight-glow-inset {
    0%,
    100% {
      box-shadow: inset 0 0 0 0 transparent;
    }
    50% {
      box-shadow: inset 0 0 6px 2px color-mix(in srgb, var(--color-primary) 75%, transparent);
    }
  }

  @keyframes lamp-on {
    0% {
      opacity: 0;
      transform: scale(0.6);
    }
    60% {
      opacity: 1;
      transform: scale(1.08);
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes ring-pulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.45;
      transform: scale(1.06);
    }
  }

  @keyframes tile-light {
    0% {
      clip-path: circle(0% at 50% 62%);
    }
    100% {
      clip-path: circle(100% at 50% 62%);
    }
  }

  @keyframes bob {
    0%,
    100% {
      translate: 0 0;
    }
    50% {
      translate: 0 -3px;
    }
  }
}
```

背景（`.app-backdrop::before`）は、琥珀の読書灯を黄緑の淡い光に、青と紫のにじみを藍と藤色に変える。星とドットのグリッド（`::after`）はそのまま使える。

```css
  .app-backdrop::before {
    background-image:
      radial-gradient(ellipse 1100px 480px at 50% -10%, color-mix(in srgb, var(--color-primary) 9%, transparent), transparent 62%),
      radial-gradient(ellipse 900px 560px at 50% 0%, rgb(255 255 255 / 0.04), transparent 65%),
      radial-gradient(ellipse 900px 700px at 100% 100%, rgb(130 133 235 / 0.16), transparent 60%),
      radial-gradient(ellipse 800px 640px at 0% 100%, rgb(187 138 239 / 0.08), transparent 60%),
      radial-gradient(ellipse 100% 100% at 50% 50%, transparent 40%, rgb(0 0 0 / 0.22) 78%, rgb(0 0 0 / 0.38) 100%),
      linear-gradient(180deg, #16172a 0%, var(--color-canvas) 55%, #0c0d18 100%);
  }
```

黄緑の光は、琥珀（18%）より明るく見えるので 9% に下げた。

## 今の amber の置き換え

### 数（2026-12-03 に `apps/web/src` を grep）

| 対象 | ファイル数 | 出現数 |
|---|---|---|
| 全体（`.tsx` / `.ts` / `.css`） | 64 | 397 |
| うち `app/mock/`（デザインモック） | 22 | 189 |
| うち本番の画面と部品 | 41 | 201 |
| うち `globals.css` | 1 | 7 |

クラス別（`/60` などの透明度を除いて数えた）。

| クラス | 数 | 置き換え先 |
|---|---|---|
| `ring-amber`（うち `focus-visible:ring-amber/60` が 96） | 101 | `ring-focus` |
| `bg-amber` | 81 | `bg-primary`（選んだ状態は `bg-select`。下の「手で直す所」） |
| `text-amber-ink` | 38 | `text-on-primary` |
| `border-amber` | 38 | `border-primary`（選んだ状態は `border-select`） |
| `text-amber` | 35 | `text-primary`（警告は `text-warning`） |
| `bg-amber-bright` | 35 | `bg-primary-bright` |
| `bg-amber-wash` | 23 | `bg-primary-wash` |
| `text-amber-bright` | 18 | `text-primary-bright` |
| `text-ink-amber` / `border-ink-amber` | 6 / 4 | `text-ink-primary` / `border-ink-primary` |
| `decoration-amber` / `decoration-amber-bright` | 4 / 1 | `decoration-primary` / `decoration-primary-bright` |
| `border-amber-ink` / `bg-amber-ink` | 2 / 2 | `border-on-primary` / `bg-on-primary` |
| `var(--color-amber)`（`globals.css` の背景、`ResultScreen` などの任意値） | 3 | `var(--color-primary)` |

### 名前の付け方

`primary` などの役割名にする。理由は 2 つ。

1. 色の名前（`amber`、`lime`）だと、色を変えるたびに 400 か所の名前を直すことになる。今回がまさにそれ。
2. 「選んだ状態」と「主ボタン」が同じ `amber` だったため、色を変えるときに意味で分けられなかった。役割で名前を分ければ（`primary` / `select` / `warning`）、次は値を変えるだけで済む。

### 手順

```mermaid
flowchart TD
  A["手順 1：globals.css の @theme を置き換える"] --> B["手順 2：機械的な置き換え"]
  B --> C["手順 3：意味が違う所を手で直す"]
  C --> D["手順 4：app/mock を同じ置き換えで直すか、使っていなければ消すかを決める"]
  D --> E["手順 5：Playwright で主な画面の before / after を撮って確かめる"]
```

2 の機械的な置き換えは、長い名前から順に置き換える（`amber` を先に置き換えると `amber-ink` が `primary-ink` になってしまう）。

| 順 | 置き換え前 | 置き換え後 |
|---|---|---|
| 1 | `ring-amber` | `ring-focus` |
| 2 | `ink-amber` | `ink-primary` |
| 3 | `amber-ink` | `on-primary` |
| 4 | `amber-bright` | `primary-bright` |
| 5 | `amber-wash` | `primary-wash` |
| 6 | `--color-amber` | `--color-primary` |
| 7 | 残りの `-amber`（`bg-amber` `text-amber` `border-amber` `decoration-amber` `selection:bg-amber` など） | `-primary` |
| 8 | 任意値に書いた琥珀の RGB `243 178 76`（`globals.css` の光のキーフレーム） | `203 233 84` |

3 の手で直す所（置き換えると意味がずれる所。grep で見つけたもの）。

| ファイル | 今 | 直し方 |
|---|---|---|
| `components/features/attempt/QuestionPanel.tsx` | 選んだ選択肢が `border-amber/70 bg-amber-wash`、記号が `bg-amber text-amber-ink` | `border-select bg-select-wash`、記号は `bg-select text-on-select`。厚み `shadow-[0_3px_0_var(--color-select-deep)]` を足す |
| `components/features/attempt/TimerReadout.tsx` | 残り時間が少ないとき `text-amber` | `text-warning`（黄緑にすると「よい状態」に見えてしまう） |
| `components/features/passage/DifficultyMeter.tsx` | 棒がすべて `bg-amber` | 難易度ごとに `bg-level-easy` / `bg-level-normal` / `bg-level-hard` |
| `components/ui/ScoreSquares.tsx` | 正解 `bg-correct`、不正解は wash | 正解は塗り、不正解は朱の枠だけ（形でも分ける）。値は新しい色に変わるだけ |
| `components/features/attempt/ResultScreen.tsx` の「文脈」のラベル（`text-amber`） | 用語集から引いた印 | `text-primary` のままでよい（進捗ではないが「蛍光ペンの印」の意味で黄緑） |

4 の `app/mock/` は 189 か所あり、本番の画面より多い。デザインモックを今後も見るなら同じ置き換えをかけ、使っていないなら消す。どちらにするかはエンジニアとディレクタで決める。
