# step14: ルミのポーズを 3D でそろえる（M1-14）

M1-13（step13）で作った `packages/character-3d` に、M1〜M2 で使う残りのポーズ `read`（本）・`think`（疑問符）・`sleepy`（z）・`oops`（汗）・`celebrate`（帽子）・`proud`（光の筋）・`look-up-left`・`look-up-right`（報酬のマスで蛍籠を見上げる）を足し、各ポーズの 240px・480px の透明の WebP を `apps/web/public/characters/lumi/` に書き出す（O12）。

小物は 3D の形で作り（本・汗・帽子・困った眉）、記号は step13 の仕組みで SVG の座標の線として重ねる（`?`・`z`・光の筋・紙吹雪・回る線・きらめき。文字を使わない）。表情は顔の部品を足して作る（得意の細い目・眠い閉じた目・わくわくの大きな目、横にずれた口・小さな o の口・波線の口）。web のコードは変えない（M1-15 が使う）。

この設計書のポーズの値と小物の形はデザイナが決めたもの。コードは、M1-13 の実装（#184 の c7d03260 の `packages/character-3d`）にこの step の変更を足し、本物の workspace で流したもの（lint・typecheck 0 件、vitest 99 件）。#184 がマージまでに変わったら、この設計書の差分（ポーズ・表情・小物・記号・書き出し先・書き出しの記録）だけを写す。**step13 で書き出した `idle`・`jump` とジャンプのシートは、この step の後もバイト列が変わらない**（同じ sha256 になることを確かめた）。`cheer` は手の先の線を 3D の手の先に合わせて動かすので書き出し直す（#184 で出た指摘。[`cheer` の手の先の線](#cheer-の手の先の線)）。

あわせて、書き出し直しを忘れたことを test で見つけられるよう、書き出したときのポーズの値と描くコードのハッシュを `export-manifest.json` に残して比べる（#184 の M の推奨。[書き出しの記録](#書き出しの記録export-manifestjson)）。

## 目次

- [対象 package と書き出すファイル](#対象-package-と書き出すファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [ポーズの値](#ポーズの値)
- [小物と記号](#小物と記号)
- [`cheer` の手の先の線](#cheer-の手の先の線)
- [書き出しの記録（export-manifest.json）](#書き出しの記録export-manifestjson)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
- [完了条件](#完了条件)
- [PR に載せるもの](#pr-に載せるもの)
- [未決事項](#未決事項)
- [次の step での利用](#次の-step-での利用)

## 対象 package と書き出すファイル

触るのは `packages/character-3d` と、`apps/web/public/characters/lumi/` に足す 16 のファイルと書き出し直す `cheer` の 2 つだけ。

| ファイル | 中身 | 上限（240 / 480） | 試しに流した値（240 / 480） |
| --- | --- | --- | --- |
| `lumi-read-{240,480}.webp` | 開いた本を両手で持ち、手元を見る | 12KB / 32KB | 10.7KB / 26.1KB |
| `lumi-think-{240,480}.webp` | 片手をあごに、目が右上、頭の右上に `?` | 12KB / 32KB | 10.8KB / 25.5KB |
| `lumi-sleepy-{240,480}.webp` | 閉じた目・小さな o の口・垂れた触角と腕・傾いた頭・暗い明かり・`z` が 3 つ | 12KB / 32KB | 7.8KB / 18.4KB |
| `lumi-oops-{240,480}.webp` | 片手を頭に・困った眉・波線の口・頭の左に汗 | 12KB / 32KB | 10.4KB / 24.8KB |
| `lumi-celebrate-{240,480}.webp` | 帽子・わくわくの目・大きく開いた口・片手を振る・足を縮めて 5° 傾く・回る線・紙吹雪 | **14KB / 38KB** | 12.8KB / 31.5KB |
| `lumi-proud-{240,480}.webp` | 腕を腰に・胸を張る・得意の細い目・あごを上げる・明るい明かりと光の筋・きらめき 2 つ | 12KB / 32KB | 11.6KB / 27.7KB |
| `lumi-look-up-left-{240,480}.webp` | 体を左へ向けて見上げる（明かりは右のまま） | 12KB / 32KB | 10.1KB / 24.8KB |
| `lumi-look-up-right-{240,480}.webp` | 体を右へ向けて見上げる（明かりは右のまま。体の後ろに少し隠れる） | 12KB / 32KB | 10.1KB / 25.0KB |
| `lumi-cheer-{240,480}.webp`（書き出し直す） | 手の先の線を 3D の手の先に合わせて動かした `cheer` | 12KB / 32KB | 10.7KB / 25.9KB |
| `packages/character-3d/export-manifest.json`（新規） | 書き出しの記録（ファイルごとの `input`・`output` のハッシュ） | ― | ― |

- 枠・足の裏（y = 208）・透明・影を描かない、は step13 と同じ。不透明な一番下の行は、足を縮めない 6 つのポーズで 210〜211（`idle` は 211）。`look-up-left` と `celebrate` は体を回す・傾けるので 214
- `celebrate` だけ上限を 14KB / 38KB にする（紙吹雪と帽子で細かい画素が増える。[未決 1](#未決事項)）
- SNS 用の 1024px の PNG は書き出さない（リポジトリに入れない）

## 参考モック

web の画面は変えないので `docs/mocks/` のモックは無い。見た目の正本は次のとおり。

| 正本 | 反映すること |
| --- | --- |
| [`character.md` の「ポーズと表情」](../../../relaunch/design/character.md#ポーズと表情) | 各ポーズの内容（体・顔・小物・明かりの強さ） |
| 48px 以下用の SVG [`prototypes/character/lumi-{read,think,sleepy,oops,celebrate,proud}.svg`](../../../relaunch/design/prototypes/character/) | 記号の `d`・色・太さ（`symbols.ts` にそのまま写した）、小物の色（本の表紙の藍・汗の空色と濃い縁・帽子の黄緑と藤色の縞）、ポーズの見え方 |
| 試作 [`prototypes/3d/index.html`](../../../relaunch/design/prototypes/3d/index.html) の最後のマスの見上げる動き（`yaw = -0.55`・`lookUp = 0.22`） | `look-up-left`・`look-up-right` の体の向きと頭の上げ方 |
| [`learning-path-motion.md` の「報酬のマス」](../../../relaunch/design/learning-path-motion.md#報酬のマス) | 見上げる 2 枚は左右反転で作らない（明かりは右のまま） |

デザイナが書き出して SVG と並べた画像（左が SVG、右が 3D。暗い地・黄緑の地・紙の地 × 64 / 96 / 160px）：

![read・think・sleepy・oops を SVG と並べた](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m1-14-compare-a.png)

![celebrate・proud・look-up-left・look-up-right を SVG と並べた（見上げる 2 枚は SVG が無い）](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m1-14-compare-b.png)

![8 つのポーズの 240px](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m1-14-poses-240.png)

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-13（step13） | `packages/character-3d` の全体（モデル・舞台・カメラ・記号の重ね・書き出しのスクリプト・テスト） | 必須。step13 のマージの後に main から切る |
| 48px 以下用の SVG | 記号の値 | `symbols.ts` に写すだけ。`apps/web/public/characters/lumi/` の SVG は触らない（M1-15 が 48px 以下で使うものを置く） |

## 処理フロー

書き出しの流れは step13 と同じ（`pnpm --filter @repo/character-3d export -- --only <ポーズ>`）。この step で増えるのは、ポーズの値からモデルの部品を切り替える所。

```mermaid
flowchart TD
    pose["LUMI_POSES[ポーズ]（数値 + 目・口・明かり・小物）"] --> apply["createLumi().apply()"]
    apply --> skeleton["体の骨組み：腕・足・羽・首・体の向きと傾き・胸（step13）"]
    apply --> face["顔：開いた目 / ^ ^（step13）、わくわく・得意・眠い目、o・横・波線の口（createExpressions）"]
    apply --> lantern["明かり：normal / bright / dim、触角の垂れと光"]
    apply --> props3d["3D の小物：本・汗・帽子・困った眉（createProps / createExpressions）"]
    apply --> render["SwiftShader で描く"]
    render --> canvas2d["2D の canvas に写す"]
    pose --> symbols["記号（LUMI_SYMBOLS[小物]）：? ・ z ・光の筋・紙吹雪・回る線・きらめき"]
    symbols --> canvas2d
    canvas2d --> webp["toBlob で WebP（0.8）→ lumi-{ポーズ}-{240,480}.webp"]
```

### 処理の流れ

1. `targets.ts` の `STILL_POSES` に 8 つのポーズを足す（`buildExportTargets` が 22 枚の静止画とシートを返す）
2. `apply` が `pose.eyes` と `pose.mouth` で顔の部品の表示を切り替える（step13 の 2 種に、`createExpressions` の 5 種を足す）
3. `pose.lantern` で明かりの色・発光・光の輪と触角の光を替える（`dim` は暗い黄土色、`bright` は光の輪を 1.15 倍）
4. `pose.antennaDroop` で触角を外へ垂らす
5. `pose.props` に入っている 3D の小物（本・汗・帽子・困った眉）だけを表示する
6. 描いた絵を 2D の canvas に写し、`pose.props` のうち記号のもの（`LUMI_SYMBOLS` にあるもの）を SVG の座標で重ねる（step13 の `drawSymbols` のまま）
7. WebP にして書き、上限を超えたら終了コード 1 で止める（`celebrate` は 14KB）
8. 書いたファイルごとに、ポーズの値・記号・描くコードのハッシュ（`input`）とファイルのハッシュ（`output`）を `export-manifest.json` に書く（`--only` で書かなかったファイルの行は残す）

## ポーズの値

`LumiPoseValues` の値（角度はラジアン、長さは 1 = SVG の 100px）。`BASE`（`idle`）から変えたキーだけを書く。値はデザイナが書き出しを見ながら決めた。

| ポーズ | 値 | 決めた理由 |
| --- | --- | --- |
| `read` | 腕 前 1.2・外 ∓0.35・長さ 1.25、目 下へ 0.04、頭 0.14 下げる、小物 `book` | 本の外側の縁を両手で持つ。目を手元に落とす（SVG の注記） |
| `think` | 右腕 外 -2.73（内側へ上げる）・前 -1.05・長さ 1.9、目 右上へ（0.03, 0.06）、頭 -0.1 傾ける、口 `side`、記号 `question` | 手をあごに当てる。腕は肩から z で回してから x で回すので、上げた腕を前に出すには前の値を負にする。腕は 1 つの楕円なので、あごまで届くように長くした |
| `sleepy` | 腕を垂らす（-0.12 / 0.1）、触角を垂らす 1、頭 0.2 傾ける、目 `sleepy`、口 `o`、明かり `dim`（光 0.35）、記号 `zzz` | `character.md` の「眠い」：彩度と明るさを落とした明かり、光はほぼ無し |
| `oops` | 右腕 外 2.9・前 -0.5・長さ 2.2、目 少し上、頭 -0.06 傾ける、口 `wavy`、小物 `sweat`・`worried-brows` | 片手を頭に当てる。明かりは待機と同じ強さ（責めない場面なので暗くしない） |
| `celebrate` | 左腕を上げて振る（外 -2.4・前 -0.2・長さ 1.45）、右腕を横に（外 1.5・前 0.3・長さ 1.2）、体を足元を支点に 5° 傾ける（-0.087）、足を縮める 0.6、羽 0.8、目 `excited`、口 `open`（1.25 倍）、明かり `bright`（光 1.6）、小物 `hat`、記号 `spin-lines`・`confetti` | 跳ねながら回る途中に見せる。紙吹雪を描き込み、動きを減らす設定でも祝って見せる |
| `proud` | 腕を腰に（外 ∓0.85・前 -0.45）、胸 1.06 倍、目 `pleased`、頭 0.1 上げる、明かり `bright`（光 1.7）、記号 `streaks`・`stars` | 胸を張ってあごを上げる。光の筋は炎に見えない短い直線 4 本（D7） |
| `look-up-left` | 体の向き -0.55（左へ）、頭 0.22 上げる、目 上へ 0.035、腕を少し前へ（0.25） | 試作の最後のマスの値。明かりは右のまま（左右反転しない） |
| `look-up-right` | 体の向き +0.5（右へ）、ほかは `look-up-left` と同じ | +0.55 だと明かりが体の後ろに隠れすぎたので 0.5 にした |

明かりの強さ（`lantern`）：

| 値 | 色（`palette.ts`） | 発光 | 光の輪 | 触角の光 |
| --- | --- | --- | --- | --- |
| `normal` | `lantern` `#d6f06a`・発光 `#cbe954` | `glow` | 0.42 × `glow`（最大 0.75） | 0.6 |
| `bright` | 同上 | 1.15（白に寄せない） | 同上 × 1.15 倍の大きさ | 0.6 |
| `dim` | `lanternDim` `#9aa46b`・発光 `#5d6640` | `glow`（0.35） | 0.04 | 0.12 |

`bright` で発光を白（`#fbffe6`）に寄せる案も試したが、紙の地で明かりが白い玉になり黄緑が消えたので、色は `normal` のまま光の輪だけ大きくした。

## 小物と記号

| 小物（`LumiProp`） | 作り方 | 置き場所 |
| --- | --- | --- |
| `book` | 3D。左右 2 枚の頁（0.39 × 0.34）と藍の表紙（0.42 × 0.38）を背で 0.3 ずつ開き、手前に 0.95 倒す。左の頁に 4 本、右の頁に黄緑の蛍光ペンの印と 2 本の行 | 体の前（体の中心から z +0.46） |
| `sweat` | 3D。回転体の滴（半径 0.075・高さ約 0.2）に空色の質感、1.16 倍の濃い縁（裏面だけ描く） | 頭の左上の外（頭の中心から (-0.64, 0.3, 0.26)） |
| `hat` | 3D。回転体の円錐（底の半径 0.17・高さ 0.36）に黄緑と藤色の縞、先に光る玉と光の輪 | 頭の上を少し左に傾けて（0.22） |
| `worried-brows` | 3D。管の短い眉（太さ 0.022）。内側を上げる | 目の上 |
| `question` | 記号。`lumi-think.svg` の `?` を藍の太い線と藤色の細い線で 2 回描く | SVG と同じ座標 |
| `zzz` | 記号。`lumi-sleepy.svg` の `z` 3 つ | 同上 |
| `streaks` | 記号。`lumi-proud.svg` の光の筋 4 本 | 同上 |
| `stars` | 記号。`lumi-proud.svg` のきらめき 2 つ | 同上 |
| `spin-lines` | 記号。`lumi-celebrate.svg` の両脇の回る線 | 同上 |
| `confetti` | 記号。`lumi-celebrate.svg` の紙吹雪（黄緑・藤色・白）ときらめき | 同上 |
| `cheer-lines` | 記号（step13） | 同上 |

## `cheer` の手の先の線

step13 は `cheer` の手の先の線を SVG の座標のまま重ねたので、3D の手の先（SVG より低く内側。腕の長さと角度が SVG と違うため）から上に離れて見えた（#184 の指摘）。線の形（3 本を扇に開く・長さ・太さ・色）は SVG のまま、3D の手の先（左 (63, 147)・右 (179, 149)。240 四方の座標）から腕の向きに沿って外へ出るように動かした。頭の輪郭から 5px 以上離し、提灯にもかからない。

![cheer の手の先の線（左：SVG の座標のまま、右：手の先に合わせた）](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m1-14-cheer-lines.png)

M1-13 の PR では直さず、この step で直す。M1-13 は相互レビュー中で、`cheer` を web で使うのは M1-15（この step の後）なので、M1-13 の範囲と確認をやり直さずに済む。

## 書き出しの記録（export-manifest.json）

step13 の test は、コマの表と大きさしか見ないので、ポーズの値や描くコードを変えて書き出し直すのを忘れても通る（#184 の「直さなかったこと」）。この step で、書き出しのたびに次の記録を残し、test で今のコードと比べる。

| 記録 | 中身 | test が落ちるとき |
| --- | --- | --- |
| `input` | 書き出し先ごとに、そのポーズの値（`LUMI_POSES[pose]`）・重ねる記号・大きさと、描くコード（`RENDER_SOURCE_FILES` のソースの本文、品質、`three` と `playwright` の版）のハッシュ。ジャンプのシートは 15 コマの形（`resolveJumpFrameState` の結果）のハッシュ | ポーズの値・記号・描くコードを変えたのに、そのファイルを書き出し直していない |
| `output` | 書き出したファイルの sha256 | 書き出したファイルを手で書き換えた、別のファイルで上書きした |

- ポーズの値だけを変えたときは、そのポーズの `input` だけが変わるので、`--only` でそのポーズだけを書き出せばよい
- 描くコード（`src/model/`・`src/page/`・`camera.ts`・`frame.ts`）を変えたときは、全部の `input` が変わるので全部を書き出し直す。コメントだけの変更でも同じ（絵は同じバイト列になり、`input` だけが変わる）。手間はあるが、コードの意味が変わったかを機械で見分けられないので、こちらを取る
- 記録は package の中（`packages/character-3d/export-manifest.json`）に置き、`apps/web/public/` には置かない（アプリに配らない）

## 設計方針

- **小物は 3D、記号は SVG の座標の線**：ロードマップの「小物は 3D の形、記号（z・?）は線の形（文字を使わない）」のとおり。本・汗・帽子は光と陰が付くと 3D の絵になじむ。`?`・`z`・光の筋のような記号は平らな方が読みやすく、SVG の `d` をそのまま使えば 48px 以下の SVG と同じ形・同じ位置になる
- **顔の部品は足して切り替える**：目と口は種類ごとに部品を作り、`pose.eyes`・`pose.mouth` で表示を切り替える（ブレンドしない）。ポーズの間をつなぐのはジャンプのコマだけで、そこでは `mixLumiPoses` が 0.5 で切り替える（step13）
- **腕は 1 つの楕円のまま長さだけ変える**：あごや頭に手を当てるポーズは、肘の関節を足さずに `armReach` で腕を長くした。肘を足すとモデルの骨組みが変わり、step13 の書き出しも変わるため。小さい表示では腕の長さより手の位置が読めることを優先した（[未決 2](#未決事項)）
- **見上げる 2 枚は体の向きだけを変える**：左右反転で作ると明かりが左に移り、別のキャラクターに見える（`character.md`）。`poses.test.ts` で、向き以外の値が同じことを確かめる
- **足の位置を `idle` と同じにする**：足を縮めるポーズ（`jump`・`celebrate`）以外は、`tuck` と `bodyRoll` を 0 にする（ロードマップの完了条件）。`poses.test.ts` で確かめる
- **step13 の出力を `cheer` のほかは変えない**：`idle`・`jump` とシートの値には触らない。`lumi.ts` の変更は、新しいキーが `BASE` の値のときに今までと同じ絵になるように足す（デザイナが sha256 の一致を確かめた）。PR の差分に `cheer` 以外の step13 のファイルが出たら、何かを変えてしまっている
- **書き出し直し忘れを test で止める**：上の「書き出しの記録」。ポーズの値だけでなく描くコードも記録に入れるのは、`lumi.ts` や `materials.ts` を直して書き出し直さないことも同じく起きるため
- **上限はポーズごとに 1 つの規則で**：紙吹雪のあるポーズ（今は `celebrate` だけ）を 14KB / 38KB、ほかを 12KB / 32KB にする。ポーズ名で例外を書かず、`props` に `confetti` があるかで決める

## 対応内容

### `packages/character-3d/src/poses.ts`（全文を置き換える）

`LUMI_3D_PROPS` はテストだけが使うので `forTesting` に入れる（#184 の規約）。

```typescript
export type LumiEyes = "excited" | "happy" | "open" | "pleased" | "sleepy"
export type LumiMouth = "o" | "open" | "side" | "smile" | "wavy"
export type LumiLantern = "bright" | "dim" | "normal"
export type LumiProp = "book" | "cheer-lines" | "confetti" | "hat" | "question" | "spin-lines" | "stars" | "streaks" | "sweat" | "worried-brows" | "zzz"

export type LumiPoseValues = {
  antennaDroop: number
  /**
   * 肩は z（`armL`・`armR`）で上げてから x で回すので、上げた腕では正の値が頭の後ろに倒れる
   */
  armFwdL: number
  armFwdR: number
  armL: number
  armR: number
  armReachL: number
  armReachR: number
  bodyRoll: number
  bodyYaw: number
  chest: number
  eyes: LumiEyes
  gazeX: number
  gazeY: number
  glow: number
  headPitch: number
  headRoll: number
  lantern: LumiLantern
  mouth: LumiMouth
  props: readonly LumiProp[]
  tuck: number
  wing: number
}

const BASE: LumiPoseValues = {
  antennaDroop: 0,
  armFwdL: 0,
  armFwdR: 0,
  armL: -0.5,
  armR: 0.46,
  armReachL: 1,
  armReachR: 1,
  bodyRoll: 0,
  bodyYaw: 0,
  chest: 1,
  eyes: "open",
  gazeX: 0,
  gazeY: 0,
  glow: 1,
  headPitch: 0,
  headRoll: 0,
  lantern: "normal",
  mouth: "smile",
  props: [],
  tuck: 0,
  wing: 0,
}

export const LUMI_POSES = {
  "celebrate": { ...BASE, armFwdL: -0.2, armFwdR: 0.3, armL: -2.4, armR: 1.5, armReachL: 1.45, armReachR: 1.2, bodyRoll: -0.087, eyes: "excited", glow: 1.6, lantern: "bright", mouth: "open", props: ["hat", "spin-lines", "confetti"], tuck: 0.6, wing: 0.8 },
  "cheer": { ...BASE, armFwdL: -0.15, armFwdR: -0.15, armL: -2.27, armR: 2.27, armReachL: 1.45, armReachR: 1.45, eyes: "happy", glow: 1.6, mouth: "open", props: ["cheer-lines"], wing: 0.7 },
  "idle": BASE,
  "jump": { ...BASE, armFwdL: -0.15, armFwdR: -0.15, armL: -2.2, armR: 2.2, armReachL: 1.25, armReachR: 1.25, eyes: "happy", glow: 1.4, mouth: "open", tuck: 1, wing: 1 },
  "look-up-left": { ...BASE, armFwdL: 0.25, armFwdR: 0.25, armL: -0.42, armR: 0.38, bodyYaw: -0.55, gazeY: 0.035, headPitch: 0.22 },
  "look-up-right": { ...BASE, armFwdL: 0.25, armFwdR: 0.25, armL: -0.42, armR: 0.38, bodyYaw: 0.5, gazeY: 0.035, headPitch: 0.22 },
  "oops": { ...BASE, armFwdR: -0.5, armR: 2.9, armReachR: 2.2, gazeY: 0.01, headRoll: -0.06, mouth: "wavy", props: ["sweat", "worried-brows"] },
  "proud": { ...BASE, armFwdL: -0.45, armFwdR: -0.45, armL: -0.85, armR: 0.85, chest: 1.06, eyes: "pleased", glow: 1.7, headPitch: 0.1, lantern: "bright", props: ["streaks", "stars"] },
  "read": { ...BASE, armFwdL: 1.2, armFwdR: 1.2, armL: -0.35, armR: 0.35, armReachL: 1.25, armReachR: 1.25, gazeY: -0.04, headPitch: -0.14, props: ["book"] },
  "sleepy": { ...BASE, antennaDroop: 1, armL: -0.12, armR: 0.1, eyes: "sleepy", glow: 0.35, headRoll: 0.2, lantern: "dim", mouth: "o", props: ["zzz"] },
  "think": { ...BASE, armFwdR: -1.05, armR: -2.73, armReachR: 1.9, gazeX: 0.03, gazeY: 0.06, headRoll: -0.1, mouth: "side", props: ["question"] },
} as const satisfies Record<string, LumiPoseValues>

export type LumiPoseName = keyof typeof LUMI_POSES

const LUMI_3D_PROPS: readonly LumiProp[] = ["book", "hat", "sweat", "worried-brows"]

export const mixLumiPoses = (from: LumiPoseValues, to: LumiPoseValues, k: number): LumiPoseValues => {
  /**
   * 目・口・小物は間の形が無いので、半分を過ぎたら to に替える
   */
  const picked = k >= 0.5 ? to : from
  const mix = (a: number, b: number) => a + (b - a) * k
  return {
    ...picked,
    antennaDroop: mix(from.antennaDroop, to.antennaDroop),
    armFwdL: mix(from.armFwdL, to.armFwdL),
    armFwdR: mix(from.armFwdR, to.armFwdR),
    armL: mix(from.armL, to.armL),
    armR: mix(from.armR, to.armR),
    armReachL: mix(from.armReachL, to.armReachL),
    armReachR: mix(from.armReachR, to.armReachR),
    bodyRoll: mix(from.bodyRoll, to.bodyRoll),
    bodyYaw: mix(from.bodyYaw, to.bodyYaw),
    chest: mix(from.chest, to.chest),
    gazeX: mix(from.gazeX, to.gazeX),
    gazeY: mix(from.gazeY, to.gazeY),
    glow: mix(from.glow, to.glow),
    headPitch: mix(from.headPitch, to.headPitch),
    headRoll: mix(from.headRoll, to.headRoll),
    tuck: mix(from.tuck, to.tuck),
    wing: mix(from.wing, to.wing),
  }
}

export const forTesting = {
  LUMI_3D_PROPS,
}
```

### `packages/character-3d/src/symbols.ts`（全文を置き換える）

`cheer-lines` は 3D の手の先に合わせて動かした（上の「`cheer` の手の先の線」）。足すのは `confetti`・`question`・`spin-lines`・`stars`・`streaks`・`zzz`。円は `Path2D` に渡せるよう、SVG の `<circle>` を弧 2 つの `d` に直した。

```typescript
import type { LumiProp } from "./poses"

type SymbolPath = {
  d: string
  fill?: string
  opacity?: number
  stroke?: string
  width?: number
}

/**
 * 座標は SVG と同じ 240 四方。SVG を直したときに `d` をそのまま写せるよう、3D の形にせず SVG の線の形で持つ。
 * `cheer-lines` だけは 3D の手の先（SVG より低く内側）から出るように SVG から動かした
 */
export const LUMI_SYMBOLS: Partial<Record<LumiProp, readonly SymbolPath[]>> = {
  "cheer-lines": [
    { d: "M52 144 l-10 -3", stroke: "#e3f887", width: 3 },
    { d: "M55 140 l-7 -7", stroke: "#e3f887", width: 3 },
    { d: "M59 137 l-3 -9", stroke: "#e3f887", width: 3 },
    { d: "M190 146 l10 -3", stroke: "#e3f887", width: 3 },
    { d: "M187 142 l7 -7", stroke: "#e3f887", width: 3 },
    { d: "M183 139 l3 -9", stroke: "#e3f887", width: 3 },
  ],
  "confetti": [
    { d: "M30 70 l7 -5", stroke: "#cbe954", width: 4 },
    { d: "M206 82 l6 6", stroke: "#9ca1f8", width: 4 },
    { d: "M196 36 l-4 -7", stroke: "#cbe954", width: 4 },
    { d: "M20 112 l8 2", stroke: "#9ca1f8", width: 4 },
    { d: "M53.5 40 a3.5 3.5 0 1 1 -7 0 a3.5 3.5 0 1 1 7 0", fill: "#9ca1f8" },
    { d: "M221 112 a3 3 0 1 1 -6 0 a3 3 0 1 1 6 0", fill: "#cbe954" },
    { d: "M42.4 92 a2.4 2.4 0 1 1 -4.8 0 a2.4 2.4 0 1 1 4.8 0", fill: "#ffffff" },
    { d: "M212 54 l2.4 7 7 2.4 -7 2.4 -2.4 7 -2.4 -7 -7 -2.4 7 -2.4 z", fill: "#e3f887" },
  ],
  "question": [
    { d: "M190 42 Q190 30 201 30 Q212 30 212 40 Q212 47 204 50 Q200 52 200 58", stroke: "#4845a5", width: 9 },
    { d: "M190 42 Q190 30 201 30 Q212 30 212 40 Q212 47 204 50 Q200 52 200 58", stroke: "#b1b7fd", width: 5 },
    { d: "M205.2 68 a5.2 5.2 0 1 1 -10.4 0 a5.2 5.2 0 1 1 10.4 0", fill: "#4845a5" },
    { d: "M203.2 68 a3.2 3.2 0 1 1 -6.4 0 a3.2 3.2 0 1 1 6.4 0", fill: "#b1b7fd" },
  ],
  "spin-lines": [
    { d: "M30 150 Q26 170 40 186", opacity: 0.45, stroke: "#ffffff", width: 2.2 },
    { d: "M206 140 Q214 160 202 178", opacity: 0.45, stroke: "#ffffff", width: 2.2 },
  ],
  "stars": [
    { d: "M40 58 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 z", fill: "#e3f887" },
    { d: "M204 48 l2.2 6.5 6.5 2.2 -6.5 2.2 -2.2 6.5 -2.2 -6.5 -6.5 -2.2 6.5 -2.2 z", fill: "#e3f887" },
  ],
  "streaks": [
    { d: "M173 143 l2 -10", opacity: 0.85, stroke: "#e3f887", width: 3.5 },
    { d: "M193 154 l8 -6", opacity: 0.85, stroke: "#e3f887", width: 3.5 },
    { d: "M204 177 l10 0", opacity: 0.85, stroke: "#e3f887", width: 3.5 },
    { d: "M199 201 l8 5", opacity: 0.85, stroke: "#e3f887", width: 3.5 },
  ],
  "zzz": [
    { d: "M181 50 h14 l-14 16 h14", stroke: "#b1b7fd", width: 4 },
    { d: "M200 31 h10 l-10 11 h10", opacity: 0.75, stroke: "#b1b7fd", width: 3.2 },
    { d: "M215 16 h7 l-7 8 h7", opacity: 0.5, stroke: "#b1b7fd", width: 2.6 },
  ],
}
```

### `packages/character-3d/src/model/palette.ts`（全文を置き換える）

```typescript
export const LUMI_COLORS = {
  belly: 0xf3f3ff,
  body: 0x7d81ea,
  bookCover: 0x35328a,
  bookHighlight: 0xcbe954,
  bookLine: 0xb9b4cc,
  bookPage: 0xfbf7ee,
  cheek: 0xff8fb0,
  dark: 0x37348e,
  hatBall: 0xe3f887,
  hatBase: 0xcbe954,
  hatStripe: 0x9ca1f8,
  head: 0x8b8ff3,
  lantern: 0xd6f06a,
  lanternDim: 0x9aa46b,
  lanternDimEmissive: 0x5d6640,
  lanternEmissive: 0xcbe954,
  limb: 0x7276e2,
  line: 0x1d1a45,
  mouth: 0x2a1238,
  primary: 0xcbe954,
  primaryBright: 0xe3f887,
  rim: 0xc9ccff,
  sheen: 0xd9dcff,
  stripe: 0x7f9f16,
  sweat: 0x8fd3ff,
  sweatEdge: 0x2f6f9e,
  tongue: 0xff7fa3,
  wing: 0xeef0ff,
} as const
```

### `packages/character-3d/src/model/expressions.ts`（新規）

```typescript
import * as THREE from "three"

import type { LumiPoseValues } from "../poses"

export const createExpressions = (head: THREE.Group, materials: { line: THREE.Material, mouth: THREE.Material }) => {
  const createArcEyes = (radius: number, arcAngle: number, flip: boolean, squashY: number, y: number) => {
    const group = new THREE.Group()
    const geometry = new THREE.TorusGeometry(radius, flip ? 0.022 : 0.024, 10, 28, arcAngle)
    for (const side of [-1, 1] as const) {
      const arc = new THREE.Mesh(geometry, materials.line)
      arc.position.set(side * 0.22, y, 0.49)
      arc.rotation.set(0.05, side * 0.32, (Math.PI - arcAngle) / 2 + (flip ? Math.PI : 0))
      arc.scale.set(1, squashY, 1)
      group.add(arc)
    }
    head.add(group)
    return group
  }
  const eyesPleased = createArcEyes(0.1, Math.PI * 0.55, false, 1, -0.07)
  const eyesSleepy = createArcEyes(0.085, Math.PI, true, 0.55, -0.06)

  const sideMouth = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.017, 10, 28, Math.PI * 0.8), materials.line)
  sideMouth.rotation.set(0.5, 0.25, Math.PI * 1.1)
  sideMouth.position.set(0.075, -0.25, 0.47)
  head.add(sideMouth)

  const oMouth = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), materials.mouth)
  oMouth.scale.set(0.034, 0.03, 0.01)
  oMouth.position.set(0, -0.26, 0.475)
  oMouth.rotation.x = 0.48
  head.add(oMouth)

  const wavyPoints: THREE.Vector3[] = []
  for (let i = 0; i <= 12; i++) {
    const x = -0.08 + (0.16 * i) / 12
    wavyPoints.push(new THREE.Vector3(x, -0.255 + 0.014 * Math.sin((i / 12) * Math.PI * 3), 0.478 - 1.4 * x * x))
  }
  const wavyMouth = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wavyPoints), 24, 0.016, 8, false), materials.line)
  head.add(wavyMouth)

  const brows = new THREE.Group()
  for (const side of [-1, 1] as const) {
    const points = [new THREE.Vector3(side * 0.31, 0.12, 0.43), new THREE.Vector3(side * 0.23, 0.15, 0.47), new THREE.Vector3(side * 0.14, 0.2, 0.5)]
    brows.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, 0.022, 8, false), materials.line))
  }
  head.add(brows)

  return (pose: LumiPoseValues) => {
    eyesPleased.visible = pose.eyes === "pleased"
    eyesSleepy.visible = pose.eyes === "sleepy"
    sideMouth.visible = pose.mouth === "side"
    oMouth.visible = pose.mouth === "o"
    wavyMouth.visible = pose.mouth === "wavy"
    brows.visible = pose.props.includes("worried-brows")
  }
}
```

### `packages/character-3d/src/model/props.ts`（新規）

```typescript
import * as THREE from "three"

import type { LumiPoseValues } from "../poses"

import { createRadialTexture } from "./materials"
import { LUMI_COLORS as C } from "./palette"

const toCss = (hex: number) => `#${hex.toString(16).padStart(6, "0")}`

const createStripeTexture = () => {
  const canvas = document.createElement("canvas")
  canvas.width = 8
  canvas.height = 64
  const g = canvas.getContext("2d")
  if (!g) throw new Error("2d context is not available")
  g.fillStyle = toCss(C.hatBase)
  g.fillRect(0, 0, 8, 64)
  g.fillStyle = toCss(C.hatStripe)
  for (const y of [10, 30, 50]) g.fillRect(0, y, 8, 8)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const createBook = () => {
  const cover = new THREE.MeshStandardMaterial({ color: C.bookCover, roughness: 0.6 })
  const page = new THREE.MeshStandardMaterial({ color: C.bookPage, roughness: 0.85 })
  const line = new THREE.MeshBasicMaterial({ color: C.bookLine })
  const highlight = new THREE.MeshBasicMaterial({ color: C.bookHighlight, opacity: 0.85, transparent: true })
  const book = new THREE.Group()
  book.position.set(0.02, 0, 0.46)
  book.rotation.set(-0.95, 0, 0)
  const addLine = (leaf: THREE.Group, material: THREE.Material, x: number, y: number, height: number, width: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.002), material)
    mesh.position.set(x, y, 0.016)
    leaf.add(mesh)
  }
  for (const side of [-1, 1] as const) {
    const leaf = new THREE.Group()
    leaf.rotation.y = -side * 0.3
    book.add(leaf)
    const coverMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.02), cover)
    coverMesh.position.set(side * 0.21, 0, -0.012)
    leaf.add(coverMesh)
    const pageMesh = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.34, 0.016), page)
    pageMesh.position.set(side * 0.2, 0, 0.006)
    leaf.add(pageMesh)
    if (side < 0) {
      for (const y of [0.09, 0.02, -0.05, -0.12]) addLine(leaf, line, -0.2, y, 0.016, 0.26)
    } else {
      addLine(leaf, highlight, 0.2, 0.06, 0.05, 0.27)
      for (const y of [-0.04, -0.11]) addLine(leaf, line, 0.2, y, 0.016, 0.26)
    }
  }
  return book
}

const createSweat = () => {
  const sweat = new THREE.Group()
  sweat.position.set(-0.64, 0.3, 0.26)
  sweat.rotation.z = 0.25
  const profile: THREE.Vector2[] = []
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI
    const y = -Math.cos(a)
    const r = Math.sin(a) * (y < 0 ? 1 : 1 - 0.85 * y)
    profile.push(new THREE.Vector2(Math.max(0.0001, r) * 0.075, y * 0.1 + (y > 0 ? 0.05 * y : 0)))
  }
  const geometry = new THREE.LatheGeometry(profile, 24)
  sweat.add(new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.1, color: C.sweat, emissive: C.sweat, emissiveIntensity: 0.25, roughness: 0.2 })))
  const edge = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: C.sweatEdge, side: THREE.BackSide }))
  edge.scale.setScalar(1.16)
  sweat.add(edge)
  return sweat
}

const createHat = () => {
  const hat = new THREE.Group()
  hat.position.set(-0.06, 0.47, 0.05)
  hat.rotation.set(0.1, 0, 0.22)
  const profile: THREE.Vector2[] = []
  for (let i = 0; i <= 12; i++) {
    const k = i / 12
    profile.push(new THREE.Vector2(Math.max(0.0001, 0.16 * (1 - k) + 0.012), 0.36 * k))
  }
  hat.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 32), new THREE.MeshPhysicalMaterial({ clearcoat: 0.6, map: createStripeTexture(), roughness: 0.45 })))
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), new THREE.MeshStandardMaterial({ color: C.hatBall, emissive: C.hatBall, emissiveIntensity: 1.4 }))
  ball.position.set(0, 0.37, 0)
  hat.add(ball)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, map: createRadialTexture([[0, "rgba(214,240,106,0.85)"], [0.22, "rgba(203,233,84,0.42)"], [0.55, "rgba(203,233,84,0.1)"], [1, "rgba(203,233,84,0)"]]), opacity: 0.55, toneMapped: false, transparent: true }))
  halo.scale.setScalar(0.3)
  halo.position.set(0, 0.37, 0)
  halo.renderOrder = 5
  hat.add(halo)
  return hat
}

export const createProps = (torso: THREE.Group, head: THREE.Group) => {
  const book = createBook()
  torso.add(book)
  const sweat = createSweat()
  head.add(sweat)
  const hat = createHat()
  head.add(hat)
  return (pose: LumiPoseValues) => {
    book.visible = pose.props.includes("book")
    sweat.visible = pose.props.includes("sweat")
    hat.visible = pose.props.includes("hat")
  }
}
```

### `packages/character-3d/src/model/lumi.ts`（全文を置き換える）

step13 からの差分は、`createExpressions`・`createProps` を呼ぶ、目に 3 つめの光（わくわく）を足して `eyes` にまとめる、触角を配列に持って垂らす、`apply` で明かりの 3 段階・触角・顔の部品・小物を切り替える、の 4 つ。

```typescript
import * as THREE from "three"

import type { LumiPoseValues } from "../poses"

import { createExpressions } from "./expressions"
import { createRadialTexture, createSoftMaterial, createWingMaterial, type GlowUniforms } from "./materials"
import { LUMI_COLORS as C } from "./palette"
import { createProps } from "./props"

type LumiApplyInput = {
  camera: THREE.Camera
  pose: LumiPoseValues
  squash: readonly [number, number]
  wingFlap: number
}

/**
 * 原点は足の裏、1 単位 = SVG の 100px
 */
export const createLumi = () => {
  const sphere = new THREE.SphereGeometry(1, 48, 32)
  const glowTexture = createRadialTexture([[0, "rgba(214,240,106,0.85)"], [0.22, "rgba(203,233,84,0.42)"], [0.55, "rgba(203,233,84,0.1)"], [1, "rgba(203,233,84,0)"]])
  const glow: GlowUniforms = { amount: { value: 0.85 }, direction: { value: new THREE.Vector3(0.8, -0.5, -0.3).normalize() } }
  const M = {
    body: createSoftMaterial(C.body, glow, { patch: { color: C.belly, direction: new THREE.Vector3(-0.12, -0.3, 0.95), edge: 0.8 } }),
    cheek: new THREE.MeshBasicMaterial({ color: C.cheek, depthWrite: false, opacity: 0.5, transparent: true }),
    dark: createSoftMaterial(C.dark, glow, { rim: 0.18, roughness: 0.5 }),
    eye: new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.2, color: 0xffffff, roughness: 0.3 }),
    head: createSoftMaterial(C.head, glow),
    lantern: new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.15, color: C.lantern, emissive: C.lanternEmissive, emissiveIntensity: 1.5, roughness: 0.35 }),
    limb: createSoftMaterial(C.limb, glow, { rim: 0.22 }),
    line: new THREE.MeshBasicMaterial({ color: C.line }),
    mouth: new THREE.MeshBasicMaterial({ color: C.mouth, side: THREE.DoubleSide }),
    pupil: new THREE.MeshBasicMaterial({ color: C.line }),
    shine: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    stripe: new THREE.MeshBasicMaterial({ color: C.stripe, opacity: 0.45, transparent: true }),
    tip: new THREE.MeshStandardMaterial({ color: C.primaryBright, emissive: C.primaryBright, emissiveIntensity: 1.6 }),
    tongue: new THREE.MeshBasicMaterial({ color: C.tongue, side: THREE.DoubleSide }),
    wing: createWingMaterial(),
  }
  const createEllipsoid = (material: THREE.Material, sx: number, sy: number, sz: number, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(sphere, material)
    mesh.scale.set(sx, sy, sz)
    mesh.position.set(x, y, z)
    return mesh
  }
  const createHalo = (size: number, opacity: number) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, map: glowTexture, opacity, toneMapped: false, transparent: true }))
    sprite.scale.setScalar(size)
    sprite.renderOrder = 5
    return sprite
  }

  const root = new THREE.Group()
  const squash = new THREE.Group()
  const spin = new THREE.Group()
  root.add(squash)
  squash.add(spin)

  const feet = [createEllipsoid(M.dark, 0.13, 0.075, 0.16, -0.16, 0.075, 0.07), createEllipsoid(M.dark, 0.13, 0.075, 0.16, 0.15, 0.072, 0.07)]
  spin.add(...feet)

  const torso = new THREE.Group()
  torso.position.set(-0.02, 0.37, 0)
  spin.add(torso)
  const torsoShell = createEllipsoid(M.body, 0.37, 0.34, 0.34)
  torso.add(torsoShell)

  const lantern = new THREE.Group()
  lantern.position.set(0.4, -0.12, -0.17)
  torso.add(lantern)
  lantern.add(createEllipsoid(M.lantern, 0.29, 0.29, 0.29))
  const stripeAxis = new THREE.Group()
  stripeAxis.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.35, 1, 0.5).normalize())
  lantern.add(stripeAxis)
  for (const d of [-0.05, 0.1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(0.29 ** 2 - d ** 2) + 0.004, 0.012, 6, 48), M.stripe)
    ring.position.z = d
    stripeAxis.add(ring)
  }
  const lanternLight = new THREE.PointLight(C.primary, 0.35, 2.2, 2)
  lanternLight.position.set(0, 0.18, 0.3)
  lantern.add(lanternLight)
  const lanternHalo = createHalo(1.15, 0.42)
  lantern.add(lanternHalo)

  const wings = ([-1, 1] as const).map((side) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.14, 0.22, -0.2)
    torso.add(pivot)
    const mesh = createEllipsoid(M.wing, 0.22, 0.36, 0.022)
    mesh.renderOrder = 2
    pivot.add(mesh)
    return { mesh, pivot, side }
  })

  const arms = ([-1, 1] as const).map((side) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.29, 0.07, 0.07)
    torso.add(pivot)
    const mesh = createEllipsoid(M.limb, 0.09, 0.145, 0.09, 0, -0.11, 0)
    pivot.add(mesh)
    return { mesh, pivot, side }
  })

  const neck = new THREE.Group()
  neck.position.set(0, 0.6, 0)
  spin.add(neck)
  const head = new THREE.Group()
  head.position.set(0, 0.46, 0)
  neck.add(head)
  head.add(createEllipsoid(M.head, 0.64, 0.56, 0.54))

  const eyesOpen = new THREE.Group()
  head.add(eyesOpen)
  const eyes = ([-1, 1] as const).map((side) => {
    const eye = new THREE.Group()
    eye.position.set(side * 0.225, -0.04, 0.445)
    eye.rotation.set(0.04, side * 0.27, 0)
    eye.add(createEllipsoid(M.eye, 0.15, 0.18, 0.075))
    const pupil = new THREE.Group()
    eye.add(pupil)
    pupil.add(createEllipsoid(M.pupil, 0.106, 0.132, 0.06, 0.02, -0.03, 0.035))
    pupil.add(createEllipsoid(M.shine, 0.045, 0.045, 0.02, -0.022, 0.034, 0.095))
    pupil.add(createEllipsoid(M.shine, 0.02, 0.02, 0.01, 0.048, -0.09, 0.09))
    const extraShine = createEllipsoid(M.shine, 0.022, 0.022, 0.01, 0.05, 0.05, 0.092)
    pupil.add(extraShine)
    eyesOpen.add(eye)
    return { extraShine, eye, pupil }
  })
  const eyesHappy = new THREE.Group()
  head.add(eyesHappy)
  const happyArc = new THREE.TorusGeometry(0.08, 0.024, 10, 28, Math.PI)
  for (const side of [-1, 1] as const) {
    const arc = new THREE.Mesh(happyArc, M.line)
    arc.position.set(side * 0.22, -0.07, 0.49)
    arc.rotation.set(0.05, side * 0.32, 0)
    eyesHappy.add(arc)
  }

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.019, 10, 28, Math.PI), M.line)
  smile.rotation.set(0.5, 0, Math.PI)
  smile.position.set(0, -0.255, 0.475)
  head.add(smile)
  const mouthOpen = new THREE.Group()
  mouthOpen.position.set(0, -0.255, 0.49)
  mouthOpen.rotation.x = 0.48
  head.add(mouthOpen)
  const mouthShape = new THREE.Shape()
  mouthShape.moveTo(-0.085, 0)
  mouthShape.absellipse(0, 0, 0.085, 0.072, Math.PI, Math.PI * 2, false)
  mouthOpen.add(new THREE.Mesh(new THREE.ShapeGeometry(mouthShape, 16), M.mouth))
  const tongueShape = new THREE.Shape()
  tongueShape.absellipse(0, -0.05, 0.045, 0.022, 0, Math.PI * 2, false)
  const tongue = new THREE.Mesh(new THREE.ShapeGeometry(tongueShape, 16), M.tongue)
  tongue.position.z = 0.002
  mouthOpen.add(tongue)
  for (const side of [-1, 1] as const) {
    const cheek = createEllipsoid(M.cheek, 0.1, 0.056, 0.02, side * 0.37, -0.235, 0.38)
    cheek.rotation.set(0.4, side * 0.62, 0)
    head.add(cheek)
  }

  const antennae = ([-1, 1] as const).map((side) => {
    const group = new THREE.Group()
    group.position.set(side * 0.17, 0.44, 0.03)
    head.add(group)
    const points = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.025, 0.17, 0.02), new THREE.Vector3(side * 0.1, 0.31, 0.04), new THREE.Vector3(side * 0.24, 0.38, 0.05)]
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.023, 8, false), M.dark))
    group.add(createEllipsoid(M.tip, 0.066, 0.066, 0.066, points[3].x, points[3].y, points[3].z))
    const halo = createHalo(0.38, 0.6)
    halo.position.copy(points[3])
    group.add(halo)
    return { group, halo, side }
  })

  const applyExpressions = createExpressions(head, { line: M.line, mouth: M.mouth })
  const applyProps = createProps(torso, head)

  const lanternWorld = new THREE.Vector3()
  const headWorld = new THREE.Vector3()
  const viewInverse = new THREE.Matrix4()

  const apply = ({ camera, pose, squash: [sx, sy], wingFlap }: LumiApplyInput) => {
    root.rotation.z = pose.bodyRoll
    squash.scale.set(sx, sy, sx)
    spin.rotation.y = pose.bodyYaw
    torsoShell.scale.set(0.37 * pose.chest, 0.34 * pose.chest, 0.34 * pose.chest)
    for (const { mesh, pivot, side } of wings) {
      pivot.rotation.set(0, side * (0.5 + wingFlap), 0)
      mesh.position.set(side * (0.27 + 0.07 * pose.wing), 0.24 + 0.12 * pose.wing, 0)
      mesh.rotation.z = -side * (0.62 + 0.43 * pose.wing)
    }
    for (const { mesh, pivot, side } of arms) {
      const reach = side < 0 ? pose.armReachL : pose.armReachR
      pivot.rotation.set(-(side < 0 ? pose.armFwdL : pose.armFwdR), 0, side < 0 ? pose.armL : pose.armR)
      mesh.scale.set(0.09, 0.145 * reach, 0.09)
      mesh.position.set(0, -0.11 * reach, 0)
    }
    feet.forEach((foot, i) => {
      foot.position.y = 0.075 + pose.tuck * 0.07
      foot.position.z = 0.07 + pose.tuck * 0.03
      foot.rotation.x = pose.tuck * 0.6
      foot.rotation.z = (i ? 1 : -1) * pose.tuck * 0.25
    })
    const isExcited = pose.eyes === "excited"
    eyesOpen.visible = pose.eyes === "open" || isExcited
    eyesHappy.visible = pose.eyes === "happy"
    eyes.forEach(({ extraShine, eye, pupil }) => {
      eye.scale.setScalar(isExcited ? 1.1 : 1)
      extraShine.visible = isExcited
      pupil.position.set(pose.gazeX, pose.gazeY, 0)
    })
    smile.visible = pose.mouth === "smile"
    mouthOpen.visible = pose.mouth === "open"
    mouthOpen.scale.setScalar(isExcited ? 1.25 : 1)
    applyExpressions(pose)
    applyProps(pose)
    neck.rotation.set(-pose.headPitch, 0, pose.headRoll)
    antennae.forEach(({ group, halo, side }) => {
      group.rotation.set(pose.antennaDroop * 0.35, 0, -side * pose.antennaDroop * 0.75)
      halo.material.opacity = pose.lantern === "dim" ? 0.12 : 0.6
    })
    const isDim = pose.lantern === "dim"
    const isBright = pose.lantern === "bright"
    M.lantern.color.setHex(isDim ? C.lanternDim : C.lantern)
    M.lantern.emissive.setHex(isDim ? C.lanternDimEmissive : C.lanternEmissive)
    M.lantern.emissiveIntensity = isBright ? 1.15 : pose.glow
    M.tip.emissiveIntensity = isDim ? 0.35 : 1.6
    lanternLight.intensity = 0.35 * pose.glow
    lanternHalo.material.opacity = isDim ? 0.04 : Math.min(0.75, 0.42 * pose.glow)
    lanternHalo.scale.setScalar(1.15 * (0.9 + 0.1 * pose.glow) * (isBright ? 1.15 : 1))
    glow.amount.value = isDim ? 0.15 : 0.85
    root.updateMatrixWorld(true)
    lantern.getWorldPosition(lanternWorld)
    head.getWorldPosition(headWorld)
    /**
     * シェーダーは照り返しの向きをビュー空間の法線と比べるので、頭から提灯への向きをビュー空間に直して渡す
     */
    viewInverse.copy(camera.matrixWorld).invert()
    glow.direction.value.copy(lanternWorld.sub(headWorld).normalize().transformDirection(viewInverse))
  }

  return { apply, root }
}
```

### `packages/character-3d/src/targets.ts`（全文を置き換える）

`STILL_POSES` はテスト（`poses.test.ts`）が使うので `forTesting` に入れる。`--only` の知らない名前で止める判定（#184）はそのまま。

```typescript
import { LUMI_POSES, type LumiPoseName } from "./poses"

/**
 * 0.85 では `cheer` の 240px が 12KB を超えた。0.8 と並べて 2 倍に拡大しても違いは見えなかった
 */
export const WEBP_QUALITY = 0.8
const STILL_SIZES_PX = [240, 480] as const
export const SHEET_FRAME_PX = 208

export const LUMI_OUTPUT_DIR = "apps/web/public/characters/lumi"

const STILL_POSES: readonly LumiPoseName[] = ["celebrate", "cheer", "idle", "jump", "look-up-left", "look-up-right", "oops", "proud", "read", "sleepy", "think"]

/**
 * 紙吹雪のあるポーズは細かい画素が増えるので、上限を別にする
 */
const MAX_BYTES = {
  sheet: 130 * 1024,
  still240: 12 * 1024,
  still240WithConfetti: 14 * 1024,
  still480: 32 * 1024,
  still480WithConfetti: 38 * 1024,
} as const

const hasConfetti = (pose: LumiPoseName) => LUMI_POSES[pose].props.some((prop) => prop === "confetti")

type StillTarget = {
  file: string
  kind: "still"
  maxBytes: number
  pose: LumiPoseName
  sizePx: (typeof STILL_SIZES_PX)[number]
}

type SheetTarget = {
  file: string
  framePx: number
  kind: "jump-sheet"
  maxBytes: number
}

export type ExportTarget = SheetTarget | StillTarget

const buildStillTargets = (poses: readonly LumiPoseName[]): StillTarget[] => poses.flatMap((pose) => STILL_SIZES_PX.map((sizePx) => ({
  file: `lumi-${pose}-${sizePx}.webp`,
  kind: "still" as const,
  maxBytes: sizePx === 240
    ? (hasConfetti(pose) ? MAX_BYTES.still240WithConfetti : MAX_BYTES.still240)
    : (hasConfetti(pose) ? MAX_BYTES.still480WithConfetti : MAX_BYTES.still480),
  pose,
  sizePx,
})))

export const JUMP_SHEET_NAME = "lumi-jump-sheet.webp"

const JUMP_SHEET_TARGET: SheetTarget = {
  file: `motion/${JUMP_SHEET_NAME}`,
  framePx: SHEET_FRAME_PX,
  kind: "jump-sheet",
  maxBytes: MAX_BYTES.sheet,
}

export const JUMP_TABLE_FILE = "motion/lumi-jump.json"

export const buildExportTargets = (only: readonly string[] = []): ExportTarget[] => {
  const unknownNames = only.filter((name) => name !== "jump-sheet" && !(STILL_POSES as readonly string[]).includes(name))
  if (unknownNames.length > 0) throw new Error(`--only に書き出し先に無い名前がある: ${unknownNames.join(", ")}`)
  const poses = only.length === 0 ? STILL_POSES : STILL_POSES.filter((pose) => only.includes(pose))
  const sheet = only.length === 0 || only.includes("jump-sheet") ? [JUMP_SHEET_TARGET] : []
  return [...buildStillTargets(poses), ...sheet]
}

export const forTesting = {
  STILL_POSES,
}
```

### `packages/character-3d/test/poses.test.ts`（新規）

```typescript
import { forTesting as posesForTesting, LUMI_POSES, type LumiPoseName } from "../src/poses"
import { LUMI_SYMBOLS } from "../src/symbols"
import { forTesting as targetsForTesting } from "../src/targets"

const { LUMI_3D_PROPS } = posesForTesting
const { STILL_POSES } = targetsForTesting

const TUCKED_POSES: readonly LumiPoseName[] = ["celebrate", "jump"]

describe("LUMI_POSES", () => {
  it("小物は 3D の形か、SVG の座標の記号のどちらかで描ける", () => {
    const props = new Set(Object.values(LUMI_POSES).flatMap((pose) => pose.props))
    props.forEach((prop) => {
      expect(LUMI_3D_PROPS.includes(prop) || LUMI_SYMBOLS[prop] !== undefined).toBe(true)
    })
  })

  it.each(STILL_POSES.filter((name) => !TUCKED_POSES.includes(name)))("%s は足を縮めず傾けない（足の位置が idle と同じ）", (name) => {
    expect(LUMI_POSES[name].tuck).toBe(0)
    expect(LUMI_POSES[name].bodyRoll).toBe(0)
  })

  it("見上げる 2 枚は体の向きだけが逆で、左右を反転しない", () => {
    const left = LUMI_POSES["look-up-left"]
    const right = LUMI_POSES["look-up-right"]
    expect(left.bodyYaw).toBeLessThan(0)
    expect(right.bodyYaw).toBeGreaterThan(0)
    expect({ ...left, bodyYaw: 0 }).toEqual({ ...right, bodyYaw: 0 })
  })

  it("眠いときだけ明かりを暗くする", () => {
    Object.entries(LUMI_POSES).forEach(([name, pose]) => {
      expect(pose.lantern === "dim").toBe(name === "sleepy")
    })
  })
})
```

### `packages/character-3d/test/targets.test.ts`（全文を置き換える）

```typescript
import { buildExportTargets } from "../src/targets"

describe("buildExportTargets", () => {
  it("引数なしでは全部のポーズの 240px・480px とジャンプのシートを書き出す", () => {
    const files = buildExportTargets().map((target) => target.file)
    expect(files).toHaveLength(23)
    expect(files).toContain("lumi-look-up-left-240.webp")
    expect(files).toContain("lumi-sleepy-480.webp")
    expect(files[files.length - 1]).toBe("motion/lumi-jump-sheet.webp")
  })

  it("--only で指定したポーズだけを書き出す", () => {
    expect(buildExportTargets(["idle"]).map((target) => target.file)).toEqual(["lumi-idle-240.webp", "lumi-idle-480.webp"])
    expect(buildExportTargets(["jump-sheet"]).map((target) => target.file)).toEqual(["motion/lumi-jump-sheet.webp"])
  })

  it("--only に書き出し先に無い名前があれば止める", () => {
    expect(() => buildExportTargets(["idle", "idel"])).toThrow("idel")
  })

  it("240px の静止画は 12KB（紙吹雪のある celebrate は 14KB）、480px は 32KB、シートは 130KB を上限にする", () => {
    const targets = buildExportTargets()
    expect(targets.find((target) => target.file === "lumi-idle-240.webp")?.maxBytes).toBe(12 * 1024)
    expect(targets.find((target) => target.file === "lumi-idle-480.webp")?.maxBytes).toBe(32 * 1024)
    expect(targets.find((target) => target.file === "lumi-celebrate-240.webp")?.maxBytes).toBe(14 * 1024)
    expect(targets.find((target) => target.file === "motion/lumi-jump-sheet.webp")?.maxBytes).toBe(130 * 1024)
  })
})
```

### `packages/character-3d/src/export-manifest.ts`（新規）

```typescript
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import path from "node:path"

import { buildJumpFrames, resolveJumpFrameState } from "./jump-frames"
import { LUMI_POSES } from "./poses"
import { LUMI_SYMBOLS } from "./symbols"
import { type ExportTarget, WEBP_QUALITY } from "./targets"

/**
 * 絵を変えうるコード。ポーズの値とコマの値は、書き出し先ごとの値として別に入れる
 */
const RENDER_SOURCE_FILES = [
  "camera.ts",
  "frame.ts",
  "model/expressions.ts",
  "model/lumi.ts",
  "model/materials.ts",
  "model/palette.ts",
  "model/props.ts",
  "page/draw-symbols.ts",
  "page/export-page.ts",
  "page/stage.ts",
] as const

const PINNED_PACKAGES = ["playwright", "three"] as const

export const EXPORT_MANIFEST_FILE = "export-manifest.json"

export type ExportManifest = Record<string, { input: string, output: string }>

export const hashBytes = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex")

export const buildRenderDigest = (packageDir: string) => {
  const sources = RENDER_SOURCE_FILES.map((file) => readFileSync(path.join(packageDir, "src", file), "utf8"))
  const pkg = JSON.parse(readFileSync(path.join(packageDir, "package.json"), "utf8")) as { devDependencies: Record<string, string> }
  const versions = PINNED_PACKAGES.map((name) => `${name}@${pkg.devDependencies[name]}`)
  return hashBytes(JSON.stringify({ quality: WEBP_QUALITY, sources, versions }))
}

export const buildInputDigest = (target: ExportTarget, renderDigest: string) => {
  if (target.kind === "still") {
    const pose = LUMI_POSES[target.pose]
    const symbols = pose.props.map((prop) => LUMI_SYMBOLS[prop] ?? null)
    return hashBytes(JSON.stringify({ pose, renderDigest, sizePx: target.sizePx, symbols }))
  }
  const frames = buildJumpFrames().map(resolveJumpFrameState)
  return hashBytes(JSON.stringify({ framePx: target.framePx, frames, renderDigest }))
}
```

### `packages/character-3d/scripts/export.ts`（全文を置き換える）

M1-13 からの差分は、`export-manifest.json` を読んで、書き出したファイルの行を書き換えて書き戻すこと。

```typescript
/* eslint-disable no-console */
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { parseArgs } from "node:util"

import { chromium, type Page } from "playwright"

import { buildInputDigest, buildRenderDigest, EXPORT_MANIFEST_FILE, type ExportManifest, hashBytes } from "../src/export-manifest"
import { buildJumpTable } from "../src/jump-table"
import type { EncodedImage } from "../src/page/export-page"
import { buildExportTargets, type ExportTarget, JUMP_TABLE_FILE, LUMI_OUTPUT_DIR, WEBP_QUALITY } from "../src/targets"

import { buildHtml, bundlePage } from "./bundle-page"

/**
 * GPU で描くと機械やドライバで画素が変わり、書き出すたびにファイルが変わるので、ソフトウェア描画に固定する
 */
const SWIFTSHADER_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]

const outputDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR)
const packageDir = path.resolve(__dirname, "..")
const manifestPath = path.join(packageDir, EXPORT_MANIFEST_FILE)

/**
 * `--only` で一部だけを書き出したときも、ほかのファイルの行を残す
 */
const readManifest = async (): Promise<ExportManifest> => readFile(manifestPath, "utf8").then((text) => JSON.parse(text) as ExportManifest, () => ({}))

const writeManifest = async (manifest: ExportManifest) => {
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)))
  await writeFile(manifestPath, `${JSON.stringify(sorted, null, 2)}\n`)
}

/**
 * 知らないオプション・値の無い `--only` は止める。打ち間違いのまま全部を書き出さないように
 */
const parseOnlyOption = (args: string[]) => {
  /**
   * `pnpm --filter … export -- --only …` では pnpm が `--` もそのまま渡す
   */
  const { values } = parseArgs({ args: args.filter((arg) => arg !== "--"), options: { only: { multiple: true, type: "string" } }, strict: true })
  if (values.only === undefined) return []
  const names = values.only.flatMap((value) => value.split(",")).filter(Boolean)
  if (names.length === 0) throw new Error("--only に書き出す名前が無い")
  return names
}

const renderTarget = async (page: Page, target: ExportTarget): Promise<EncodedImage> => {
  if (target.kind === "still") {
    return page.evaluate(async ([pose, sizePx, quality]) => window.lumiExporter.exportStill(pose, sizePx, quality), [target.pose, target.sizePx, WEBP_QUALITY] as const)
  }
  return page.evaluate(async ([framePx, quality]) => window.lumiExporter.exportJumpSheet(framePx, quality), [target.framePx, WEBP_QUALITY] as const)
}

const main = async () => {
  const targets = buildExportTargets(parseOnlyOption(process.argv.slice(2)))
  const html = buildHtml(await bundlePage("export-page"))
  const browser = await chromium.launch({ args: SWIFTSHADER_ARGS })
  const results: { bytes: number, file: string, maxBytes: number, opaqueBottomPx: number, sha256: string }[] = []
  const manifest = await readManifest()
  const renderDigest = buildRenderDigest(packageDir)
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 })
    /**
     * three はシェーダーのコンパイルの失敗を例外にせず console.error に出して部品を描かないだけなので、console の error も失敗として扱う
     */
    const pageErrors: string[] = []
    page.on("pageerror", (error) => pageErrors.push(String(error)))
    page.on("console", (message) => {
      if (message.type() === "error") pageErrors.push(message.text())
    })
    const assertNoPageErrors = () => {
      if (pageErrors.length > 0) throw new Error(`書き出しのページでエラーが出た: ${pageErrors.join("\n")}`)
    }
    await page.setContent(html)
    assertNoPageErrors()
    const rendererName = await page.evaluate(() => window.lumiExporter.readRendererName())
    if (!rendererName.includes("SwiftShader")) throw new Error(`SwiftShader で描いていない（${rendererName}）`)
    await mkdir(path.join(outputDir, "motion"), { recursive: true })
    for (const target of targets) {
      const { base64, opaqueBottomPx } = await renderTarget(page, target)
      assertNoPageErrors()
      const buffer = Buffer.from(base64, "base64")
      await writeFile(path.join(outputDir, target.file), buffer)
      const output = hashBytes(buffer)
      manifest[target.file] = { input: buildInputDigest(target, renderDigest), output }
      results.push({ bytes: buffer.length, file: target.file, maxBytes: target.maxBytes, opaqueBottomPx, sha256: output.slice(0, 12) })
    }
    await writeManifest(manifest)
    if (targets.some((target) => target.kind === "jump-sheet")) {
      await writeFile(path.join(outputDir, JUMP_TABLE_FILE), `${JSON.stringify(buildJumpTable(), null, 2)}\n`)
    }
  } finally {
    await browser.close()
  }
  console.table(results.map((r) => ({ bottom: r.opaqueBottomPx, file: r.file, kb: (r.bytes / 1024).toFixed(1), max: (r.maxBytes / 1024).toFixed(0), sha256: r.sha256 })))
  const over = results.filter((r) => r.bytes > r.maxBytes)
  if (over.length > 0) throw new Error(`大きさの上限を超えた: ${over.map((r) => r.file).join(", ")}`)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
```

### `packages/character-3d/test/export-manifest.test.ts`（新規）

```typescript
import { readFileSync } from "node:fs"
import path from "node:path"

import { buildInputDigest, buildRenderDigest, EXPORT_MANIFEST_FILE, type ExportManifest, hashBytes } from "../src/export-manifest"
import { buildExportTargets, LUMI_OUTPUT_DIR } from "../src/targets"

const packageDir = path.resolve(__dirname, "..")
const outputDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR)
const manifest = JSON.parse(readFileSync(path.join(packageDir, EXPORT_MANIFEST_FILE), "utf8")) as ExportManifest
const renderDigest = buildRenderDigest(packageDir)

describe("書き出しの記録（export-manifest.json）", () => {
  it.each(buildExportTargets())("$file を今のポーズの値と描くコードで書き出してある（変えたら書き出し直す）", (target) => {
    expect(manifest[target.file]?.input).toBe(buildInputDigest(target, renderDigest))
  })

  it.each(buildExportTargets())("$file は書き出したときのまま（手で書き換えていない）", (target) => {
    expect(hashBytes(readFileSync(path.join(outputDir, target.file)))).toBe(manifest[target.file]?.output)
  })
})
```

### `packages/character-3d/README.md`（全文を置き換える）

````markdown
# @repo/character-3d

ルミ（キャラクター）の 3D のモデルと、それを透明の WebP に書き出す道具。アプリからは読まない（`apps/web` は書き出したファイルを `public/` から読むだけで、Three.js を同梱しない）。

## 使い方

```bash
pnpm --filter @repo/character-3d install-browser   # 初回だけ。Playwright の Chromium を入れる
pnpm --filter @repo/character-3d export            # 全部を apps/web/public/characters/lumi/ に書き出す
pnpm --filter @repo/character-3d export -- --only idle,jump-sheet   # 一部だけ
pnpm --filter @repo/character-3d preview           # http://127.0.0.1:3990/ でモデルを回して見る
```

- 書き出しは手で流し、書き出したファイルをコミットする。`build` の script は持たない（turbo の `build`・`test` で書き出しが走らない）
- 描画は SwiftShader（ソフトウェア）に固定する。GPU の違いで画素が変わらず、同じ機械で 2 回流すと同じバイト列になる。別の機械では少し変わることがあるので、PR では変えたポーズだけを `--only` で書き出す
- ポーズの値を変えたら、変えたポーズを書き出し直し、`pnpm --filter @repo/character-3d test` で大きさの上限とコマの表を確かめる。ジャンプのシートは `idle` と `jump` から描くので、どちらかを変えたら `jump-sheet` も書き出す（`--only jump,jump-sheet`）
- 見本のページのポートは `CHARACTER_3D_PREVIEW_PORT` で変える（worktree ごとに別の値にする）。見本のページは GPU で描いてよく、出力を作らない
- 書き出すと `export-manifest.json` に、書き出したときのポーズの値と描くコードのハッシュ（`input`）と、ファイルのハッシュ（`output`）が残る。test は今のコードと比べ、書き出し直しを忘れたファイルと手で書き換えたファイルで落ちる。描くコード（`src/model/`・`src/page/` など）を変えたときは、コメントだけでも全部を書き出し直す（絵は同じバイト列になり、`input` だけが変わる）
- 48px 以下で使う SVG（`apps/web/public/characters/lumi/*.svg`）は手で描いたもので、この道具は書かない。モデルの形や色を変えたら SVG も合わせて直す
````

### `apps/web/public/characters/lumi/` と `export-manifest.json`（書き出したファイル）

記録はこの step で初めて作るので、**全部を書き出す**（`pnpm --filter @repo/character-3d export`）。`idle`・`jump`・シート・コマの表に差分が出ないこと（出たら直す）。`cheer` の 2 枚と、8 つのポーズの 16 枚と、`export-manifest.json` をコミットする。

## 動作確認

| 区分 | 内容 |
| --- | --- |
| 単体テスト | `pnpm --filter @repo/character-3d test`。小物が 3D か記号のどちらかで描けること、足の位置が `idle` と同じ（縮めるポーズを除く）、見上げる 2 枚は向きだけが逆、眠いときだけ明かりが暗い、書き出し先の 23 件、上限（`celebrate` は 14KB）、コミットしたファイルが上限以内 |
| 型と lint | `pnpm --filter @repo/character-3d typecheck`・`lint`（デザイナの試しでは 0 件） |
| 書き出し | 2 回流して `git status` に差が出ない。表の `bottom` が、足を縮めない 6 つのポーズで 210〜211（`look-up-left` は体を回すので 214） |
| step13 の出力 | `git diff --stat main -- apps/web/public/characters/lumi/lumi-idle-* lumi-jump-* motion/` が空（`cheer` だけが変わる） |
| 書き出しの記録 | どれか 1 つのポーズの値を変えて test を流すと、そのポーズの 2 つの「書き出してある」だけが落ちる（デザイナが `oops` で確かめた）。戻すと通る |
| 見た目 | 下の [PR に載せるもの](#pr-に載せるもの) の比較の画像で、デザイナとディレクタが「同じキャラクターに見える」「表情が読める」を確かめる。見本のページ（`preview`）でポーズを選び、「回す」で 1 周させ、小物が体に埋まっていないか見る |

テストの抜粋（全文は対応内容）：

```typescript
it.each(STILL_POSES.filter((name) => !TUCKED_POSES.includes(name)))("%s は足を縮めず傾けない（足の位置が idle と同じ）", (name) => {
  expect(LUMI_POSES[name].tuck).toBe(0)
  expect(LUMI_POSES[name].bodyRoll).toBe(0)
})

it("見上げる 2 枚は体の向きだけが逆で、左右を反転しない", () => {
  const left = LUMI_POSES["look-up-left"]
  const right = LUMI_POSES["look-up-right"]
  expect(left.bodyYaw).toBeLessThan(0)
  expect(right.bodyYaw).toBeGreaterThan(0)
  expect({ ...left, bodyYaw: 0 }).toEqual({ ...right, bodyYaw: 0 })
})
```

## 完了条件

- 各ポーズを今の SVG と並べた比較の画像（暗い地・黄緑の地・紙の地 × 64 / 96 / 160px）を PR に載せ、デザイナとディレクタが「同じキャラクターに見える」「表情が読める」を確かめる（ロードマップ）
- 足の位置が `idle` と同じ（足を縮めるポーズを除く。`poses.test.ts` と書き出しの表の `bottom`）
- 240px の静止画が 1 枚 12KB 以下（`celebrate` は [未決 1](#未決事項) の決定に従う）
- step13 の出力（`idle`・`jump`・シート・コマの表）に差分が無い。`cheer` は手の先の線を動かした絵になる
- 書き出し直しを忘れたファイルと手で書き換えたファイルで、`export-manifest.test.ts` が落ちる
- web のコードと `apps/web/package.json` に差分が無い

## PR に載せるもの

アプリの画面は変えないので、D4 の画面録画は M1-15 で撮る。この step では次を載せる。

| もの | 撮り方 |
| --- | --- |
| SVG と並べた比較の画像 | 8 つのポーズ × 暗い地（`#161728`）・黄緑の地（`#cbe954`）・紙の地（`#f4ebdc`）× 64 / 96 / 160px。左に SVG（`prototypes/character/` か `apps/web/public/characters/lumi/` にあるもの。見上げる 2 枚は SVG が無いので空ける）、右に 480px の WebP を縮めたもの。[参考モック](#参考モック) の画像と同じ形 |
| 書き出しの表 | `export` の出力（ファイル・大きさ・上限・`bottom`・sha256）を 2 回分 |
| 見本のページの画面録画 | `preview` でポーズを順に選び、「回す」で 1 周させる（小物が体に埋まらないこと、帽子と本が回しても破綻しないこと） |
| step13 の出力に差が無いこと | `git diff --stat` の結果（`cheer` の 2 枚だけが変わる） |
| `cheer` の手の先の線 | 動かす前と後を 2 倍で並べた画像（[`cheer` の手の先の線](#cheer-の手の先の線) と同じ形） |

## 未決事項

| # | 問い | 推奨 | 決める人 |
| --- | --- | --- | --- |
| 1 | `celebrate` の 240px の上限を 14KB にしてよいか（ロードマップは全ポーズ 12KB）。紙吹雪・帽子・回る線で 12.8KB になる。品質 0.75 なら 11.7KB に収まるが、全ポーズの品質を下げることになる | 14KB にする（紙吹雪のあるポーズだけ）。重さの差は 1 枚 1〜2KB で、結果画面に 1 枚出すだけ。紙吹雪を減らすと「動きを減らす設定でも祝って見せる」（`character.md`）が弱まる | ディレクタ |
| 2 | `think`・`oops` の手の位置は、腕を長くして届かせた。64px では手が読みにくい | このまま進め、PR の比較の画像でディレクタが読めないと判断したら、肘の関節（腕を上腕と前腕の 2 つにする）を別の step で足す。そのときは描くコードが変わるので、全ポーズを書き出し直す（`export-manifest.json` の記録で漏れが分かる） | デザイナ・ディレクタ |
| 3 | `character.md` で P0 の `wave`（手を振る。ホームでその日はじめて開いたとき・サインイン）が、ロードマップの M1-14 の一覧に無い | M1-14 には入れない。使う画面（ホームの「その日はじめて」・サインイン）の step で、そのポーズだけを足す（`--only wave`） | ディレクタ |

## 次の step での利用

- **M1-15**：`Lumi.tsx` の `LumiPose` を 11 のポーズに広げ、48px を超える表示で `lumi-{ポーズ}-{240,480}.webp` を選ぶ。48px 以下で使うポーズ（今の SVG がある `idle`・`read`・`think` など）だけ SVG を残す
- **M2-5**：ボードの現在地のルミ（`idle`、今日まだ学んでいない夜は `sleepy`）
- **M2-6**：報酬のマスで籠を見上げる `look-up-left`・`look-up-right`、ユニットを終えた後の `celebrate`
- **M2-7**：結果画面の `celebrate`（全問正解）・`cheer`（半分以上）・`oops`（半分未満）
- **M2-10**：連続日数の節目の `proud`
- **M3**：文法の解説書の章の扉の `read`、絞り込みの結果が 0 件の `think`
- **意図的に省いたもの**：`wave`・`point`・`listen`・`surprised`・`fly` などのポーズ（使う step で足す）、SNS 用の 1024px の PNG、肘の関節（[未決 2](#未決事項)）
