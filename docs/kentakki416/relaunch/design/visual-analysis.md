# 視覚の分析（Hack The Box / TryHackMe / Duolingo）

参考の 3 サービスの「見た目の作り」を、色・面・形・書体・部品・キャラクター・動きに分けて調べ、tech-english に持ち込む原理を抜き出した。ロゴ・キャラクター・イラストは写さない（商標・著作権）。体験の構造（ゲームの仕組み）は分析担当が `analysis/` に書く。

## 目次

- [調べ方と確かさ](#調べ方と確かさ)
- [比較表](#比較表)
- [Duolingo](#duolingo)
- [Hack The Box（HTB）](#hack-the-boxhtb)
- [TryHackMe（THM）](#tryhackmethm)
- [今の tech-english](#今の-tech-english)
- [tech-english に持ち込む原理](#tech-english-に持ち込む原理)
- [写さないもの](#写さないもの)
- [出典](#出典)

## 調べ方と確かさ

- 2026-12-03 に、各サービスの本番で配信されている CSS / JS、公式のブランドガイド、ヘルプセンター、公式ブログを読んだ。調べたのはこのセッションで動かした調査用のエージェント 3 つで、この文書はその報告をまとめたもの。私（デザイナ）は出典を開き直していない。
- 本文の **[確認]** は出典で値や記述を確かめたもの、**[推測]** は確かめられなかったもの。
- 限界：
  - HTB と THM はログイン後の画面を開けていない（途中から 429 / Cloudflare で取得を止められた）。一覧・ルーム・パスの細部は CSS の値とヘルプの記述からの再構成で、画面を見て確かめたものではない。
  - Duolingo の design.duolingo.com は今はブログに転送される。ブランドガイドは Web Archive に残っていた版（2021 年の保存、2026-08 の保存でも同じものが配信されていた）から読んだ。
  - 本番の CSS / JS のファイル名はデプロイごとに変わるので、出典の URL は時間がたつと開けなくなる。

## 比較表

| 観点 | Duolingo | HTB | THM | 今の tech-english |
|---|---|---|---|---|
| 主色 | Feather Green `#58CC02`（ダークでは Owl `#93D333`）[確認] | HTB Green `#9FEF00` [確認] | `#A3EA2A`（旧 `#88CC14`）[確認] | 琥珀 `#f3b24c` |
| 面（ダーク） | `#131F24` → `#202F36` → 線 `#37464F` [確認] | `#121C2B` → `#151F2E` → `#1E2939` → `#242F40` の 4 段 [確認] | `#151C2B` → `#1C2538` → `#212C42` → 区切り `#3E475A` の 4 段 [確認] | `#12161f` → `#181d28` → `#202736` |
| 階層の作り方 | 面の色 + 厚み（lip） | 面の明るさだけ。影はほぼ無し [確認] | 1px の枠と面の明るさ。影は控えめ [確認] | 面の明るさ + 1px の線 |
| 角丸 | ボタン 12px、選択肢 12px、ユニットの見出し 13px [確認] | ボタン 4px、カード 8px、チップ 32px [確認] | 5px が最多、カード 10px、パスのカード 20px [確認] | 6〜12px が中心 |
| ボタンの立体感 | 下に 4px の厚み（疑似要素の box-shadow）。押すと 4px 沈む [確認] | 平ら。押すと色が濃くなる [確認] | 平ら。押すと scale .97 [確認] | 平ら |
| 書体 | 見出し Feather Bold（小文字・字間 -20）、本文 DIN Next Rounded。代わりは Nunito [確認] | Neue Haas Unica + Roboto Mono。数字は等幅 [確認] | 見出し Ubuntu、本文 Source Sans Pro [確認] | Literata / IBM Plex Sans JP / Plex Mono |
| 難易度 | （語学のため無し） | Easy 系は緑、Medium 黄 `#F3CB5E`、Hard 系は赤 `#F35E5E` の 3 色 [確認] | 電波の棒の本数 + 色（Easy 緑 → Medium 橙 → Hard 赤 → Insane 紫）[確認] | 棒 3 本 + ラベル（色は琥珀だけ） |
| 進捗バー | 太く両端が丸く、上に白 20% の光の筋。400ms で伸びる [確認] | 中サイズで高さ 8px、値は緑 [確認] | 既定 5px で角丸なし。進行中は青、100% で緑。500ms [確認] | 細い棒 |
| 正誤 | 選んだ選択肢は青、正解は緑の地、不正解は赤の地。下に帯で結果 [確認] | 文で返す（「The answer you provided is correct!」）[確認] | 正解で欄が緑 [推測] | 正解 緑・不正解 赤、選んだ選択肢は琥珀 |
| キャラクター | Duo と 10 人の仲間。角丸の四角・円・角丸の三角だけで作る。Rive で動かす [確認] | なし（ロゴは立方体）[確認] | なし。イラストは Rive で動く [確認] | なし |
| パスの節点 | 70×57px の楕円、下に 8px の厚み。蛇行は 8 個で 1 周期 [確認] | （パスは一覧形式） | Path → Module → Room の 3 層の一覧 [確認] / 見た目の細部 [推測] | なし |
| 動き | 出現は scale 0.01 → 1.1 → 1 を 300ms。跳ねる曲線 `cubic-bezier(.35,1.8,.35,.83)` [確認] | 控えめ | モーダル 150ms、ボトムシート 250ms、reduced-motion で紙吹雪と Rive を止める [確認] | 280〜440ms の ease-out |

## Duolingo

### 色

- [確認] コアは Feather Green `#58CC02`、Mask Green `#89E219`、文字の Eel `#4B4B4B`、背景の Snow `#FFFFFF`。ガイドの言葉は「When in doubt, lean in to green!」。
- [確認] セカンダリ（Macaw `#1CB0F6`、Cardinal `#FF4B4B`、Bee `#FFC800`、Fox `#FF9600`、Beetle `#CE82FF`、Humpback `#2B70C9`）と、ボタンの厚み用の濃い色（Tree Frog `#58A700`、Whale `#1899D6` など）、正誤の地の淡い色（Sea Sponge `#D7FFB8`、Walking Fish `#FFDFE0` など）を持つ。**色ごとに「塗り・厚み・淡い地」の 3 段がそろっている**のが部品の作りやすさの元。
- [確認] ダークモードは `#131F24`（地）・`#202F36`（面）・`#37464F`（線）。緑は Owl `#93D333` に変わる（暗い面の上で少し明るく）。

### 形と立体

- [確認] ボタン：高さ 50px、角丸 12px、下に 4px の厚み。厚みは `border-bottom` ではなく疑似要素の `box-shadow: 0 var(--lip) 0` で作る。押すと `translateY(4px)` で沈み、厚みが消える。ホバーは `brightness(1.1)`。
- [確認] 選択肢：2px の枠 + 2px の厚み（下辺は合計 4px）、角丸 12px。選択中は青系（地 `#DDF4FF`、枠 `#84D8FF`、文字 `#1899D6`）。不正解は 1.5 秒かけて赤い地から元に戻る。
- [確認] 結果の帯：正解は淡い緑の地に上辺 2px の線、不正解は淡い赤の地。

### 学習パス

- [確認] 節点は 70×57px の楕円、下に 8px の厚み（同じ色に黒 20% を重ねる）。押すと 8px、ホバーで 1.5px 沈む。
- [確認] ロック中は灰色（Swan）、開いた節点はユニットの色、極めた節点は金色（Bee）に斜めの光沢の縞。
- [確認] 蛇行は 8 個で 1 周期、中央からのずれは 0 / ±44.9 / ±70px。ユニットの最後の節点は中央。
- [確認] 「START」の吹き出しは白地に Swan の枠、17px の太字の大文字。1000ms 周期で 8px 上下に弾む。
- [確認] 現在地の周りに SVG の進捗の輪（太さは直径の 8%、先端に白い点）。300ms で伸びる。
- [確認] キャラクターはパスの膨らみの反対側（空いている側）に 70〜100px 四方で置く。1 人につきポーズ 3 種。

### キャラクター

- [確認] 形は角丸の四角・円・角丸の三角の 3 種だけ（「尖った形はブランドに合わない」）。頭と体はそれぞれ 1〜2 個の図形。目は 5 種のピル形で、瞳を中央に置かない。口だけは左右非対称の自由な形。手は円で指は 4 本まで。平面で描き、遠近法を使わない。灰色を使わず淡い色を使う。
- [確認] 10 人を Rive の state machine で動かし、口の形は 20 以上、音声に合わせて口を動かす。Lily の待機モーションは頭 8 × 体 8 の組み合わせで 64 通り以上、ファイルは 1MB 未満。
- [確認] Web のレッスン中のキャラクターの state machine の入力は `correct_trig` / `incorrect_trig` / `reset_trig` / `darkmode_bool` / `rtl_bool`。**正誤のたびにキャラクターが反応する**作り。

### 動き

- [確認] 出現：scale 0.01 → 1.1（67%）→ 1 を 300ms ease-out。跳ねる：`cubic-bezier(.35,1.8,.35,.83)` 200ms。減速：`cubic-bezier(.22,1,.36,1)` 400ms。spring は stiffness 170 / damping 26。
- [確認] ジェム獲得：1.2s で 1 → 2 → 2.17 → 2.5 → 0.83 → 1.01 → 1（膨らんで潰れて戻る）。
- [確認] 連続記録の節目の演出は「Timing is everything」で、ラフを何度も試してから作る（ブログ）。
- [推測] 正解で明るいチャイム、不正解で下がる音。一次情報は見つからなかった。

## Hack The Box（HTB）

### 色

- [確認] ブランドの基本 3 色は HTB Green `#9FEF00`、Hacker Grey `#A4B1CD`、Node Black `#141D2B`。ガイドは「緑は特定の細部に注意を向けるために使う」。
- [確認] 現行の面は 4 段（`#121C2B` → `#151F2E` → `#1E2939` → `#242F40`）。選択中 `#2C384A`、ホバー `#2F3B4E`。
- [確認] 文字は 3 段で純白を使わない（主 `#F4F4F4`、副 `#8799B5`、無効 `#526177`）。
- [確認] 緑を使うのは、主ボタン（文字 `#121C2B`、12:1）、チェックボックスのオン、選択中のタブの下線、進捗バーの値、Easy の文字、ghost ボタンの文字に限る。CSS 中の出現は白系 138 回に対して緑 50 回。

### 形・書体・部品

- [確認] 角丸はボタン 4px、カード 8px、チップはピル。浮き上がりは影ではなく背景を明るくして表す（`box-shadow: none` が多い）。
- [確認] 書体は Neue Haas Unica と Roboto Mono。数字専用の段（24 / 16 / 12 / 10px）があり、点数は等幅で出す。
- [確認] 難易度は Very Easy / Easy / Medium / Hard / Insane の 5 段だが、色は 3 色（Easy 系 緑、Medium 黄、Hard 系 赤）だけ。Academy 2.0 には難易度ごとのアイコンがある（開けたのは Medium の 5 角形の線画だけ）。
- [確認] Academy のモジュールの見出しには、難易度・ティア・所要時間・XP・獲得 Cubes（緑の文字）・進捗を並べる。サイドバーに目次（完了は `active-completed`）、メモ、資料、AI コーチ。
- [確認] セクションの問題は「Question N」の見出しの横に、得られる Cubes と XP を先に見せる。回答欄 + Submit + Hint（モーダル）、結果は文で返す。
- [推測] 旧版の Academy の目次は右側だった（ヘルプの記述）。2.0 で左か右かは確かめていない。
- [推測] Machines / Challenges の一覧がカードか表かは、画面を見られず確かめていない。並べ替え（Release Date / Name / Owns / Rating / User Difficulty）と絞り込み（難易度・OS・完了状態）はヘルプで確認。

## TryHackMe（THM）

### 色

- [確認] ブランドの緑は現在 `#A3EA2A`。`#88CC14` は旧色（CSS 変数名は `--hacker-green`）。HTB の `#9FEF00` との差はほぼ無い（OKLab で 0.019、私の計算）。
- [確認] ダークの面は 4 段（`#151C2B` → `#1C2538` → `#212C42` → 区切り `#3E475A`）。
- [確認] 黄緑は白の上で 1.46:1 しかないので、ライトモードでは「塗り + 濃紺の文字」だけに使い、緑の文字は濃い `#26890C` を別に持つ。
- [確認] 状態色（ダーク）：success `#3BC81E`、error `#FF5B67`、warning `#FFBB45`、info `#719CF9`、level `#D752FF`。

### 部品とゲーム要素

- [確認] 難易度は「Font Awesome の電波の棒 + 色付きのラベル」。Easy 1 本 緑、Medium 橙、Hard 赤、Insane 全部 紫。狭い所ではラベルを畳んで棒だけ残す。
- [確認] 進捗バーは既定 5px で角丸なし、進行中は青、100% で緑に変わる。500ms `cubic-bezier(.65,0,.35,1)`。
- [確認] 連続記録の炎はオレンジではなくブランドの緑（外 `#A4E773`、内 `#63C021`）。フリーズで守られた日は青い炎。節目までの進捗は斜めの縞のバー。
- [確認] レベルは 16 進数の称号（0x1 [Neophyte] 〜 0xF [TITAN]）。**分野の文化をラベルに込めている**。
- [確認] 紙吹雪は緑 5 色、900ms で、`prefers-reduced-motion` では出さない。
- [確認] 角丸は 5px が最多、カード 10px、パスのカード 20px。カードは影ではなく 1px の枠で区切る。
- [確認] ルームの画面はタスクが左、AttackBox が右の分割。AI アシスタント Echo のヒントは意図で色を分ける（説明 青・訂正 橙・励まし 緑）。
- [推測] タスクのアコーディオン、問題ごとの入力欄と Submit、正解で欄が緑になる表示は、画面を開けず確かめていない。

## 今の tech-english

[`docs/screenshots/`](../../../screenshots/) のスクリーンショット（`web-backdrop`、`reading-practice`、`vocabulary-cards`）を見た。

| 良いところ（残す） | 足りないところ（直す） |
|---|---|
| 暗い面と琥珀の差し色が落ち着いていて、長文が読みやすい（Literata、行間が広い） | 押せる物と押せない物の差が小さい。ボタンも選択肢も平らで、触って楽しい感じが無い |
| 紙の単語カードが暗い画面の中で目を引く。めくる動き（`card-flip`）がある | ゲーム要素（進んだ実感・キャラクター・祝う演出）が無い。マイページは統計の表で終わっている |
| 問題を解く画面の情報の密度は HTB に近く、エンジニア向けに合っている | 差し色の琥珀が「主ボタン」「選んだ選択肢」「読んでいる行」「ヒートマップ」を兼ねていて、意味が分かれていない |
| 正誤のマス（`ScoreSquares`）、ショートカットのキー表示（`Keycap`）がある | `fg-faint`（`#647086`）が canvas の上で 3.62:1 で、小さい文字の AA を満たしていない |

## tech-english に持ち込む原理

ロゴや絵ではなく、作り方の原理だけを持ち込む。具体的な値は [design-system.md](design-system.md)。

| 原理 | 出どころ | tech-english での形 |
|---|---|---|
| 色ごとに「塗り・厚み・淡い地・その上の文字」の組を持つ | Duolingo | `primary` / `primary-deep` / `primary-wash` / `on-primary`。`select`・`correct`・`wrong` も同じ組 |
| 押せる物だけに下の厚みを付け、押すと沈む | Duolingo | ボタン・選択肢・パスのマスに 3〜9px の厚み。カードやバッジには付けない |
| 面の階層は影ではなく明るさの段で作る | HTB / THM | canvas → surface → raised → overlay の 4 段 |
| 差し色は使う場所を絞る | HTB（緑は細部に注意を向けるため） | 黄緑は主ボタン・進捗・フォーカスだけ。正誤と選択中は別の色。HTB より更に絞り、帯・札・挿絵には使わない |
| 文字は 3 段、純白を使わない | HTB | `fg` / `fg-muted` / `fg-faint`。`fg` は `#e8e9f2` |
| 鮮やかな色の上の文字は暗くする | THM / HTB | 黄緑の上の文字は `on-primary` `#1c2605`（11.1:1） |
| 難易度は色と形（棒の本数）の両方で示す | THM | 棒 3 本 + 色 + ラベル |
| 数字は専用の書体と段を持つ | HTB | 大きい数字は Rubik 900 |
| 選んだ状態と正解の色を分ける | Duolingo（選択中は青） | 選択中は藤色、正解は青緑 |
| ゲーム要素の色をブランド色でそろえる | THM（緑の炎） | 連続日数・ヒートマップ・完了したマスを黄緑（ホタルの光）でそろえる |
| 分野の文化を名前や記号に込める | THM（16 進数のレベル） | マスはキーキャップ、マスの中の段階はキーボードのインジケータの点。ただし回路の模様は HTB の挿絵に近いので使わない |
| キャラクターは少ない基本図形で作り、正誤に反応させる | Duolingo | ルミは球と楕円だけで作り、正解・不正解・連続日数で表情を変える（[character.md](character.md)） |
| 報酬は問題の横に先に見せる | HTB Academy | 設問の見出しの横に XP を出す（[screens.md](screens.md)） |
| 祝う動きは「膨らんで潰れて戻る」 | Duolingo | 着地・マスの点灯・XP の獲得に `ease-back` |
| `prefers-reduced-motion` で演出を止める | THM | 移動と紙吹雪を止め、色と不透明度の切り替えだけにする（[learning-path-motion.md](learning-path-motion.md)） |

## 写さないもの

- 3 サービスのロゴ、キャラクター（Duo と仲間たち）、イラスト、立方体のシンボル。
- Duolingo の楕円の節点と 8 個周期の蛇行の数値。tech-english はキーキャップの角丸四角にし、マスどうしをホタルが飛んだ跡のような点線でつなぐ。
- HTB の挿絵の 3D の立方体と回路の模様。マスどうしの線も回路に見える折れ線にしない。
- Duolingo の書体の代わりに挙げられている Nunito（使うと Duolingo の代替表示と同じ見た目に寄る）。
- HTB / THM の「ライム + 紺」の組み合わせ。黄緑を使う以上色相は近くなるので、主色を黄色寄り・低彩度にし、面を紫寄りの藍にし、2 番目の色（藤色）を置いて組み合わせで離す（[design-system.md の「HTB との距離の取り方」](design-system.md#htb-との距離の取り方)）。
- 炎のアイコン（Duolingo はオレンジ、THM は緑）。連続日数はルミのしっぽの明かりで表す。

## 出典

Duolingo

- ブランドガイド（Web Archive の保存版の JS。元のページは design.duolingo.com の identity/color、identity/typography、illustration/shape-language、illustration/characters、illustration/duo）：https://web.archive.org/web/20210825061632/https://design.duolingo.com/main.97ab633ac458b0ea94d6.js
- 本番の CSS / JS（2026-12-03 取得。ファイル名はデプロイごとに変わる）
  - https://d35aaqx5ub95lt.cloudfront.net/css/app-8b87ccc1.css
  - https://d35aaqx5ub95lt.cloudfront.net/css/4779-c36ad395.css
  - https://d35aaqx5ub95lt.cloudfront.net/js/4779-0fb1dea3.js
  - https://d35aaqx5ub95lt.cloudfront.net/js/app-654eb279.js
  - https://d35aaqx5ub95lt.cloudfront.net/css/path-4f5df80c.css
  - https://d35aaqx5ub95lt.cloudfront.net/js/path-7557091b.js
  - https://d35aaqx5ub95lt.cloudfront.net/js/pathSections-626d935a.js
- https://blog.duolingo.com/new-duolingo-home-screen-design/
- https://blog.duolingo.com/world-character-visemes
- https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life
- https://blog.duolingo.com/streak-milestone-design-animation
- https://blog.duolingo.com/how-duolingo-streak-builds-habit
- https://blog.duolingo.com/building-character/

Hack The Box

- https://www.hackthebox.com/newsroom （Brand Asset Pack 2020 の「Brand Assets Guide.pdf」）
- https://app.hackthebox.com/assets/index-D5wMndnb.css
- https://app.hackthebox.com/assets/difficulties-Bd-uHmWI.js
- https://academy.hackthebox.com/app/_nuxt/entry.D5_Gb8Bb.css
- https://help.hackthebox.com/en/articles/12256202-introduction-to-the-new-htb-academy-2-0-beta
- https://help.hackthebox.com/en/articles/5297528-academy-modules-paths
- https://help.hackthebox.com/en/articles/5185338-how-to-play-machines-on-hack-the-box
- https://www.hackthebox.com/blog/htb-academy-2-0-beta-launch
- https://roadmap.hackthebox.com/changelog/htb-academy-20-platform-migration
- https://roadmap.hackthebox.com/changelog/htb-labs-ui-and-frontend-have-been-updated

TryHackMe

- 本番の JS（2026-12-03 取得）：https://tryhackme.com/_next/static/immutable/chunks/42fe5zlsj5u39.js （テーマ）、https://tryhackme.com/_next/static/immutable/chunks/3ajh2cghwqktk.js （難易度）、https://tryhackme.com/_next/static/immutable/chunks/1sfx--6j9g14t.js （連続記録）、https://tryhackme.com/_next/static/immutable/chunks/3kxtae3tpw2tx.js （ボタン）、https://tryhackme.com/_next/static/immutable/chunks/3r41o6yquvu07.js （進捗バー）
- https://help.tryhackme.com/en/articles/6596150-how-do-streaks-work
- https://help.tryhackme.com/en/articles/10517530-how-leagues-work
- https://help.tryhackme.com/en/articles/6496044-what-are-levels-on-tryhackme
- https://help.tryhackme.com/en/articles/6721845-the-attackbox-explained
- https://help.tryhackme.com/en/articles/6498332-creating-learning-paths
- https://tryhackme.com/resources/blog/tryhackme-improvements
- https://tryhackme.com/resources/blog/how-ai-is-changing-the-way-we-learn-cybersecurity-introducing-echo
- https://github.com/simple-icons/simple-icons （data/simple-icons.json の THM のブランド色）
- https://github.com/tryhackmeltd/docs.tryhackme.com/blob/HEAD/src/css/custom.css
