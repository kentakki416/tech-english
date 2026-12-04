# step11: 蛍籠（報酬の箱）の素材（M2-11）

ユニットを終えたときに開く報酬の箱「蛍籠」（O13）を、M1-13（design-foundation の step13）の `packages/character-3d` に足し、3D から書き出して web が使えるようにする。試作（[`relaunch/design/prototypes/3d/index.html`](../../../relaunch/design/prototypes/3d/index.html)）の `createLantern` を TypeScript に移し、閉じた籠と開いた籠の静止画（240px・480px）と、開く 18 コマのスプライトシート（15 コマ / 秒・1.2 秒）とコマの表を `apps/web/public/characters/firefly-cage/` に書き出してリポジトリに入れる。ホタル（光の粒）はシートに焼き込まず、web の CSS で出す（M2-6 の `LightBurst`）。

web のコードは変えない。使うのは step5（M2-5。報酬のマスの閉じた籠と開いた籠）と step6（M2-6。開くコマ送り）。M1-14（ルミのポーズ）とは同時に進められるよう、M1-14 が触るファイル（`poses.ts`・`symbols.ts`・`targets.ts`・`model/palette.ts`・`model/lumi.ts`）を触らず、蛍籠のものは `src/lantern/` に分けた。

この設計書のコードは、M1-13 の実装（#184 の時点の `packages/character-3d`）にこの step の変更を足し、本物の workspace で流したもの（lint・typecheck 0 件、vitest 46 件。ルミの出力のバイト列が変わらないことを sha256 で確かめた。#184 の c7d03260〈`--only` を `parseArgs` で読む・書き出しのページの error で止める〉の上）。#184 がマージまでに変わったら、この設計書の差分（蛍籠の部分）だけを写す。M2-11 の実装で、#184 の最後の形（`--only` を `parseArgs` で読む・ページの error で止める・テストのためだけの export を `forTesting` にまとめる）に合わせて写し直し、コードの塊を実装と同じにした。モデルと動きの値はデザイナが決めた値で、試作から変えた値は [試作から変えた値](#試作から変えた値) に理由と画像を残した。

## 目次

- [対象 package と書き出すファイル](#対象-package-と書き出すファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [開く動きとコマの表](#開く動きとコマの表)
- [試作から変えた値](#試作から変えた値)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
- [完了条件](#完了条件)
- [PR に載せるもの](#pr-に載せるもの)
- [未決事項](#未決事項)
- [次の step での利用](#次の-step-での利用)

## 対象 package と書き出すファイル

触るのは `packages/character-3d` と、新しく作る `apps/web/public/characters/firefly-cage/` だけ。

| ファイル | 中身 | 大きさの上限 | 試しに流した値 |
| --- | --- | --- | --- |
| `firefly-cage-closed-{240,480}.webp` | 閉じた籠（屋根と持ち手、藤色の骨 10 本、半透明の胴、中に眠った光の玉と 3 つの小さな光） | 12KB / 32KB | 8.2KB / 17.6KB |
| `firefly-cage-opened-{240,480}.webp` | 開いた籠（屋根は無く、骨が外へ開き、光の玉が口まで上がって光る）。完了したマスに残す絵 | 12KB / 32KB | 11.3KB / 27.1KB |
| `firefly-cage-open-sheet.webp` | 開く 18 コマを横に並べたシート（1 コマ 192 × 192px、全体 3456 × 192px） | 200KB | 88.1KB |
| `firefly-cage-open.json` | コマの表（下の [開く動きとコマの表](#開く動きとコマの表)）。M2-6 の web が import する | ― | ― |

- 静止画の枠は 2.12 単位の正方形で、**閉じた籠が枠いっぱい**（step5・step6 は静止画を 52 × 52px の箱に出し、それを「高さ 52px の籠」として置く）。台の底（モデルの原点）は枠の上から 93.4%、枠の下端は原点の 0.14 単位下（斜め上から見た台の手前の縁が切れないように）
- シートの 1 コマの枠は静止画の枠の **1.792 倍**（屋根と光の柱が上に出るため）。下端は静止画の枠と同じ（step6 は `marginTop` で下端をそろえる）。52px の籠では 1 コマが約 93px
- 透明の背景。床の影は描かない（置く側で描く。ルミと同じ）
- カメラの向きはルミと同じ（少し上 9°・右 8° からの正射影）

## 参考モック

web の画面は変えないので `docs/mocks/` のモックは無い。見た目の正本は次のとおり。

| 正本 | 反映すること |
| --- | --- |
| 試作 [`prototypes/3d/index.html`](../../../relaunch/design/prototypes/3d/index.html) の `createLantern`（3 節「報酬の箱」） | 籠の形（台・胴・骨 10 本・帯・屋根・持ち手・玉）、色、質感、開き方の時間。この設計書の `lantern-model.ts` と `lantern-frames.ts` は、ここから試作専用のもの（16 匹のホタル・床の影・開いた後のゆらぎ・動きを減らす設定の分岐）を外して移したもの |
| [`learning-path-motion.md` の「報酬のマス」「ユニットを終えたとき」](../../../relaunch/design/learning-path-motion.md#ユニットを終えたとき) | 閉じた籠の高さ 52px、置き場所、開く時間の表（ため・屋根・骨・光の玉・光の柱）、開き切ったら開いた形の静止画にして残す、ホタルは CSS |
| [`3d-feasibility.md` の「報酬の箱（蛍籠）」](../../../relaunch/design/3d-feasibility.md#報酬の箱蛍籠) | 宝箱（木・金具・蝶番）と HTB の立方体に似せない |
| step6（M2-6）の `FireflyCage.tsx` | コマの表のキー（`frameCount`・`durationMs`・`frameSize`・`boxScale`・`mouthRatio`）と、静止画を 52 × 52px の箱に出すこと |

![開く 18 コマと、閉じた・開いた静止画](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m2-11-open-frames.png)

報酬のマスに置いた合成（step5 の値：上面 96 × 80px、籠の台を上面の中心から (∓22, −12)、ルミの足を (±24, +6)。左のマス・右のマス × 375px・1280px のボードの幅）。籠とルミの不透明な画素は重ならない（横に 4〜6px 離れる）。

![報酬のマスの合成](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m2-11-reward-tile.png)

見本のページで開く動きを実時間で動かした録画：[`m2-11-preview.mp4`](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m2-11-preview.mp4)（左が 3D を直に描いたもの、右が書き出したシート）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-13（design-foundation step13） | `packages/character-3d`（`createStage`・`createExportCamera`・`createSoftMaterial`・`createRadialTexture`・`easing.ts`・書き出しと見本のスクリプト） | 必須。step13 のマージの後に main から切る |
| M1-14（design-foundation step14） | ― | 同時に進めてよい。ぶつかるのは `scripts/export.ts`（M1-14 は書き出しの記録 `export-manifest.json` を足す）だけ。M1-14 が先にマージされたら、(1) `export.ts` は両方の差分を足す、(2) M1-14 の記録は `page/export-page.ts` を「描くコード」に入れているので、この step の変更でルミの全部の `input` が変わる。全部を書き出し直して記録を更新する（ルミの絵は同じバイト列になる）。蛍籠のファイルは記録に入れない（入れるなら別の step） |

## 処理フロー

書き出しは step13 と同じ流れ（`pnpm --filter @repo/character-3d export`）に、蛍籠の書き出し先を足す。`--only firefly-cage` で蛍籠だけを書き出す。

```mermaid
sequenceDiagram
    participant Dev as 開発者
    participant Script as scripts/export.ts（Node）
    participant Page as export-page.ts（Chromium・SwiftShader）
    participant FS as apps/web/public/characters/firefly-cage

    Dev->>Script: pnpm --filter @repo/character-3d export [-- --only firefly-cage]
    Script->>Script: buildExportTargets(only)（ルミ）と buildLanternTargets(only)（蛍籠）
    Script->>Page: 束ねた JS を入れたページを開く（SwiftShader を確かめる）
    loop ルミの書き出し先（step13・M1-14）
        Script->>Page: exportStill / exportJumpSheet
    end
    loop 蛍籠の書き出し先
        Script->>Page: exportLanternStill(closed / opened, 240 / 480) / exportLanternSheet(192)
        Page->>Page: ルミを隠し籠だけを描く → 2D の canvas → toBlob(WebP 0.8)
        Page-->>Script: base64
        Script->>FS: WebP を書く
    end
    Script->>FS: firefly-cage-open.json を書く（シートを書き出したときだけ）
    Script-->>Dev: ファイル・大きさ・上限・sha256 の表（上限を超えたら終了コード 1）
```

### 処理の流れ

1. `--only` を読み、`buildLanternTargets` で蛍籠の書き出し先を決める（`--only` に `firefly-cage` が無ければ蛍籠は書かない）
2. 書き出しのページで、ルミと同じ舞台に籠のモデル（`createLantern`）を置き、静止画用（`LANTERN_STILL_FRAME`）とシート用（`LANTERN_SHEET_FRAME`）の 2 つのカメラを作る
3. 籠を描くときはルミを隠し、ルミを描くときは籠を隠す（`showOnly`。step13 の出力のバイト列は変わらない）
4. 静止画は `LANTERN_CLOSED` と `LANTERN_OPENED` の形を当てて描き、WebP にする
5. シートは `buildLanternFrames` の 18 コマを、各コマの区間の真ん中の時刻の形（`resolveLanternState`）で描いて横に並べる
6. 大きさを上限と比べ、シートを書いたときは `buildLanternTable` を `firefly-cage-open.json` に書く

## 開く動きとコマの表

時刻は「開き始め（着地）からの時刻」。`learning-path-motion.md` の「ユニットを終えたとき」の表と同じ時刻で、屋根の行き先と最後の形だけを変えた（[試作から変えた値](#試作から変えた値)）。

| 時刻 | 籠 | コマ |
| --- | --- | --- |
| 0〜180ms | ため：本体が縦 0.92・横 1.05 につぶれ、小さく左右に揺れる。中の光が強まる | 0〜2 |
| 180〜560ms | 屋根が上（+0.8）と奥（−0.25）へ外れ、少し後ろへ傾く（−0.35）。本体は戻りすぎて止まる（`ease-back`） | 3〜8 |
| 200〜620ms | 骨 10 本が外へ 0.3 開く（`ease-back`） | 3〜9 |
| 220〜700ms | 光の玉が口まで上がり（原点から 1.14）、1.15 倍になって明るくなる | 3〜10 |
| 240〜520ms | 光の柱が出る（不透明度 0 → 0.26） | 3〜7 |
| 300〜700ms | 中の 3 つの小さな光が口から上へ出て消える（ここから先の光の粒は web の CSS） | 4〜10 |
| 600〜960ms | 屋根が光の柱の中を上がりながら縮んで消える | 9〜14 |
| 700〜1100ms | 光の柱が消え、光の玉が落ち着いた明るさになる | 10〜16 |
| 1200ms | 開いた形（`firefly-cage-opened`）。最後のコマとほぼ同じなので、静止画に替えても跳ばない | 17 の後 |

`firefly-cage-open.json`（書き出しの道具が書き、web はこれを import する）：

```json
{
  "boxScale": 1.792,
  "durationMs": 1200,
  "frameCount": 18,
  "frameSize": 192,
  "frames": [
    { "index": 0, "startMs": 0 },
    { "index": 1, "startMs": 67 },
    { "index": 2, "startMs": 133 },
    { "index": 3, "startMs": 200 },
    { "index": 4, "startMs": 267 },
    { "index": 5, "startMs": 333 },
    { "index": 6, "startMs": 400 },
    { "index": 7, "startMs": 467 },
    { "index": 8, "startMs": 533 },
    { "index": 9, "startMs": 600 },
    { "index": 10, "startMs": 667 },
    { "index": 11, "startMs": 733 },
    { "index": 12, "startMs": 800 },
    { "index": 13, "startMs": 867 },
    { "index": 14, "startMs": 933 },
    { "index": 15, "startMs": 1000 },
    { "index": 16, "startMs": 1067 },
    { "index": 17, "startMs": 1133 }
  ],
  "mouthRatio": 0.358,
  "sheet": "firefly-cage-open-sheet.webp",
  "sheetMouthRatio": 0.642
}
```

| キー | 意味 | web での使い方（M2-6） |
| --- | --- | --- |
| `frameCount` / `durationMs` / `frames[].startMs` | 18 コマ・1200ms・各コマの始まり（67ms ごと） | `steps` のキーフレームで送る |
| `frameSize` | シートの 1 コマの画素（192） | 表示の大きさは使わない（`boxScale` で決める） |
| `boxScale` | シートの 1 コマの枠 ÷ 静止画の枠（1.792） | 1 コマの表示の大きさ = 52px × `boxScale` |
| `mouthRatio` | 籠の口（光の粒が出る所）の高さ。**静止画の枠**の上からの割合（0.358） | 静止画を出しているときの光の粒の位置 |
| `sheetMouthRatio` | 同じ口の高さを、**シートの 1 コマの枠**の上からの割合で（0.642） | コマ送りの間の光の粒の位置（[未決 1](#未決事項)） |

## 試作から変えた値

形・色・質感・開き始めから 700ms までの時刻は試作のまま。次の値を変えた（デザイナの判断）。

| 何 | 試作 | この step | 理由 |
| --- | --- | --- | --- |
| 屋根の行き先 | 右（+0.34）と上へ外れ、開いた後も浮いたまま | 真上と奥へ外れ（左右に動かない）、600〜960ms で光の柱の中を上がりながら縮んで消える | 籠はマスが左なら左、右なら右に置く（step5）。左右に飛ぶとルミの側へ飛ぶことがあり、左右で 2 枚のシートが要る。真上なら 1 枚で両方に使える。消すのは、開いた籠は完了したマスに残り続ける（D47 (3)）ので、浮いた屋根を 52px の箱に収められないため |
| 開いた後の形 | 屋根が浮き、光の柱が残る | 屋根が無く、骨が開き、光の玉が口で光る。光の柱は 700〜1100ms で消える | 同上。ボードに残る絵として静かにする。step6 は 1200ms で開いた形の静止画に替えるので、最後のコマを静止画と同じにした |
| 中の 3 つの小さな光 | 開くと外へ広がって回り続ける | 300〜700ms で口から上へ出て消える | 外へ出るホタルは web の CSS の光の粒（M2-6）が受け持つ。シートに焼き込むと CSS の粒と二重になる |
| 16 匹のホタル | 3D の光の輪で描く | 描かない | ロードマップの「ホタル（光の粒）はシートに焼き込まず、web の CSS で出す」 |
| 床の影 | 描く | 描かない | ルミと同じく、置く側で描く（`character.md` の「やらないこと」） |
| 光の玉の高さと明るさ（開いた形） | 原点から 1.34・発光 2.2 | 原点から 1.14（籠の口）・発光 1.8（開く途中は 2.2 まで上げてから落ち着かせる） | 屋根の無い口の位置に玉を収め、ボードに残ったときに明るすぎないように |
| 枠 | 書き出していない（試作は画面に直に描く） | 静止画は籠が枠いっぱいの 2.12 単位、シートは 1.792 倍で下端をそろえる | step5・step6 が静止画を 52 × 52px の箱に出し、シートの枠を `boxScale` 倍にして下端をそろえる作りのため |

## 設計方針

- **蛍籠のものは `src/lantern/` に分ける**：M1-14 が全文を置き換える `targets.ts`・`poses.ts`・`model/palette.ts` を触らず、書き出し先・コマの表・モデルを別のファイルに置く。触る共有のファイルは `easing.ts`・`export-page.ts`・`export.ts`・`preview-page.ts`・`preview.ts` だけで、M1-14 も触るのは `export.ts` だけ。M1-14 と同時に進めても、ぶつかるのは `scripts/export.ts` の書き出しの記録の所だけ（上の「依存」）
- **同じ舞台・同じ描き方**：籠も step13 の `createStage`（環境・光）と `createExportCamera`（原点を枠の決まった高さに置く正射影）で描き、SwiftShader・`toBlob`・WebP 0.8 で書き出す。決定的に書き出せる仕組みは step13 のまま
- **ルミと籠は描くときに片方を隠す**：同じ scene に置き、`showOnly` で `visible` を切り替える。ルミの出力のバイト列が step13 から変わらないことを、sha256 で確かめた
- **形は時刻の純関数**：`resolveLanternState(e)` は Three.js に依存しない純関数で、開き始めからの時刻 `e` から籠の形（屋根の位置・骨の角度・光の玉・光の柱など）を返す。モデルはこの形を当てるだけ。テストで時刻の決まり（ため・屋根・骨・光の玉・最後の形）を確かめる
- **最後のコマを静止画にそろえる**：step6 は 1200ms で開いた形の静止画に替える。最後のコマ（1167ms）と静止画がほぼ同じになるよう、屋根と光の柱は 1100ms までに消し切る
- **屋根は左右に動かさない**：籠は左右どちらのマスにも置くので、1 枚のシートを左右で使う。`LanternState` に屋根の横の位置を持たせない（テストで確かめる）
- **コマの表のキーは step6 に合わせる**：step6（M2-6）の `FireflyCage` が読む `frameCount`・`durationMs`・`frameSize`・`boxScale`・`mouthRatio` を書く。口の高さはシートの枠の値（`sheetMouthRatio`）も書く（step6 のコマ送りの間はシートの枠で光の粒を置くため。[未決 1](#未決事項)）
- **ホタルはシートに入れない**：O13 とロードマップのとおり、籠から出る光の粒は web の CSS（`LightBurst`）。シートは籠の形と光だけにし、重さを抑える（88KB）

## 対応内容

### `packages/character-3d/src/lantern/lantern-frames.ts`（新規）

```typescript
import { clamp01, EASINGS, lerp } from "../easing"

export const LANTERN_OPEN_DURATION_MS = 1200
const LANTERN_FRAME_COUNT = 18

type LanternFrame = {
  durationMs: number
  index: number
  sampleMs: number
  startMs: number
}

export type LanternState = {
  beamOpacity: number
  bodyRoll: number
  bodyScaleXZ: number
  bodyScaleY: number
  coreEmissive: number
  coreScale: number
  coreY: number
  lightIntensity: number
  ribAngle: number
  roofRx: number
  roofScale: number
  roofY: number
  roofZ: number
  shellEmissive: number
  sparkLift: number
  sparkOpacity: number
}

export const LANTERN_BASE_TOP = 0.22
export const LANTERN_BODY_HEIGHT = 1

export const LANTERN_CLOSED: LanternState = {
  beamOpacity: 0,
  bodyRoll: 0,
  bodyScaleXZ: 1,
  bodyScaleY: 1,
  coreEmissive: 0.6,
  coreScale: 1,
  coreY: LANTERN_BASE_TOP + 0.48,
  lightIntensity: 0.25,
  ribAngle: 0,
  roofRx: 0,
  roofScale: 1,
  roofY: 0,
  roofZ: 0,
  shellEmissive: 0.05,
  sparkLift: 0,
  sparkOpacity: 0.75,
}

const LANTERN_PEAK: Pick<LanternState, "beamOpacity" | "roofRx" | "roofY" | "roofZ"> = {
  beamOpacity: 0.26,
  roofRx: -0.35,
  roofY: 0.8,
  roofZ: -0.25,
}

/**
 * 開いた籠は完了したマスに残り続けるので、浮いた屋根と光の柱を残さない
 */
export const LANTERN_OPENED: LanternState = {
  beamOpacity: 0,
  bodyRoll: 0,
  bodyScaleXZ: 1,
  bodyScaleY: 1,
  coreEmissive: 1.8,
  coreScale: 1.15,
  coreY: LANTERN_BASE_TOP + 0.92,
  lightIntensity: 1,
  ribAngle: 0.3,
  roofRx: -0.35,
  roofScale: 0,
  roofY: 1.1,
  roofZ: -0.25,
  shellEmissive: 0.3,
  sparkLift: 1,
  sparkOpacity: 0,
}

export const buildLanternFrames = (): LanternFrame[] => {
  const durationMs = LANTERN_OPEN_DURATION_MS / LANTERN_FRAME_COUNT
  return Array.from({ length: LANTERN_FRAME_COUNT }, (_, index) => ({
    durationMs,
    index,
    sampleMs: durationMs * (index + 0.5),
    startMs: durationMs * index,
  }))
}

const calculateProgress = (elapsedMs: number, startMs: number, durationMs: number) => clamp01((elapsedMs - startMs) / durationMs)

/**
 * 開き始めからの経過時間での籠の形
 */
export const resolveLanternState = (elapsedMs: number): LanternState => {
  if (elapsedMs <= 0) return LANTERN_CLOSED
  if (elapsedMs >= LANTERN_OPEN_DURATION_MS) return LANTERN_OPENED
  const anticipation = calculateProgress(elapsedMs, 0, 180)
  const crouch = EASINGS.crouch(anticipation)
  const recover = EASINGS.back(calculateProgress(elapsedMs, 180, 280))
  const isSquashed = elapsedMs < 180
  const roofUp = EASINGS.outSoft(calculateProgress(elapsedMs, 180, 380))
  const roofAway = EASINGS.inOut(calculateProgress(elapsedMs, 600, 360))
  const ribK = EASINGS.back(calculateProgress(elapsedMs, 200, 420))
  const coreK = EASINGS.back(calculateProgress(elapsedMs, 220, 480))
  const lightK = EASINGS.outSoft(calculateProgress(elapsedMs, 220, 480))
  const settleK = EASINGS.inOut(calculateProgress(elapsedMs, 700, 400))
  const beamUp = EASINGS.outSoft(calculateProgress(elapsedMs, 240, 280))
  const beamDown = EASINGS.inOut(calculateProgress(elapsedMs, 700, 400))
  const sparkK = EASINGS.outSoft(calculateProgress(elapsedMs, 300, 400))
  const peakCoreEmissive = 2.2
  const peakLight = 1.2
  return {
    beamOpacity: LANTERN_PEAK.beamOpacity * beamUp * (1 - beamDown),
    bodyRoll: isSquashed ? Math.sin(anticipation * Math.PI * 3) * 0.05 * (1 - anticipation * 0.5) : 0,
    bodyScaleXZ: isSquashed ? lerp(1, 1.05, crouch) : lerp(1.05, 1, recover),
    bodyScaleY: isSquashed ? lerp(1, 0.92, crouch) : lerp(0.92, 1, recover),
    coreEmissive: lerp(lerp(lerp(0.6, 1.2, anticipation), peakCoreEmissive, lightK), LANTERN_OPENED.coreEmissive, settleK),
    coreScale: lerp(1, LANTERN_OPENED.coreScale, coreK),
    coreY: lerp(LANTERN_CLOSED.coreY, LANTERN_OPENED.coreY, coreK),
    lightIntensity: lerp(lerp(lerp(0.8, 1.6, anticipation), peakLight, lightK), LANTERN_OPENED.lightIntensity, settleK),
    ribAngle: lerp(0, LANTERN_OPENED.ribAngle, ribK),
    roofRx: lerp(0, LANTERN_PEAK.roofRx, roofUp),
    roofScale: 1 - roofAway,
    roofY: lerp(lerp(0, LANTERN_PEAK.roofY, roofUp), LANTERN_OPENED.roofY, roofAway),
    roofZ: lerp(0, LANTERN_PEAK.roofZ, roofUp),
    shellEmissive: lerp(0.05, LANTERN_OPENED.shellEmissive, lightK),
    sparkLift: sparkK,
    sparkOpacity: lerp(LANTERN_CLOSED.sparkOpacity, 0, sparkK),
  }
}

export const forTesting = {
  LANTERN_FRAME_COUNT,
  LANTERN_PEAK,
}
```

### `packages/character-3d/src/lantern/lantern-model.ts`（新規）

形と寸法は試作の `createLantern` と同じ（1 単位 = ルミと同じ尺度。台の底が原点）。

```typescript
import * as THREE from "three"

import { createRadialTexture, createSoftMaterial, type GlowUniforms } from "../model/materials"

import { LANTERN_BASE_TOP, LANTERN_BODY_HEIGHT, type LanternState } from "./lantern-frames"

const LANTERN_COLORS = {
  base: 0x45469f,
  primary: 0xcbe954,
  primaryBright: 0xe3f887,
  rib: 0xb4b8fb,
  roof: 0x5b5cb7,
  shell: 0xc9ccf7,
} as const

const RIB_COUNT = 10

const createBeamTexture = () => {
  const canvas = document.createElement("canvas")
  canvas.width = 4
  canvas.height = 128
  const g = canvas.getContext("2d")
  if (!g) throw new Error("2d context is not available")
  const gradient = g.createLinearGradient(0, 0, 0, 128)
  gradient.addColorStop(0, "rgba(203,233,84,0)")
  gradient.addColorStop(0.7, "rgba(203,233,84,0.25)")
  gradient.addColorStop(1, "rgba(227,248,135,0.7)")
  g.fillStyle = gradient
  g.fillRect(0, 0, 4, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/**
 * 台の底が原点、1 単位はルミと同じ尺度
 */
export const createLantern = () => {
  const C = LANTERN_COLORS
  const glowTexture = createRadialTexture([[0, "rgba(214,240,106,0.85)"], [0.22, "rgba(203,233,84,0.42)"], [0.55, "rgba(203,233,84,0.1)"], [1, "rgba(203,233,84,0)"]])
  const sparkTexture = createRadialTexture([[0, "rgba(255,255,240,1)"], [0.25, "rgba(227,248,135,0.75)"], [0.6, "rgba(203,233,84,0.15)"], [1, "rgba(203,233,84,0)"]])
  const glow: GlowUniforms = { amount: { value: 0 }, direction: { value: new THREE.Vector3(0, 1, 0) } }
  const M = {
    base: createSoftMaterial(C.base, glow, { rim: 0.25 }),
    core: new THREE.MeshStandardMaterial({ color: C.primaryBright, emissive: C.primary, emissiveIntensity: 0.6 }),
    gem: new THREE.MeshStandardMaterial({ color: C.primaryBright, emissive: C.primary, emissiveIntensity: 1.4 }),
    rib: createSoftMaterial(C.rib, glow, { rim: 0.35, roughness: 0.35 }),
    roof: createSoftMaterial(C.roof, glow, { rim: 0.3 }),
    shell: new THREE.MeshPhysicalMaterial({ color: C.shell, depthWrite: false, emissive: C.primary, emissiveIntensity: 0.05, opacity: 0.16, roughness: 0.5, side: THREE.DoubleSide, transparent: true }),
  }
  const createHalo = (size: number, opacity: number, map: THREE.Texture) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, map, opacity, toneMapped: false, transparent: true }))
    sprite.scale.setScalar(size)
    sprite.renderOrder = 5
    return sprite
  }
  const createProfile = (points: ReadonlyArray<readonly [number, number]>) => points.map(([x, y]) => new THREE.Vector2(x, y))
  /**
   * 胴の高さの割合 k（0 が台、1 が口）での半径。真ん中が膨らむ
   */
  const calculateShellRadius = (k: number) => 0.5 + 0.12 * Math.sin(Math.PI * k)

  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  body.add(new THREE.Mesh(new THREE.LatheGeometry(createProfile([[0, 0], [0.62, 0], [0.7, 0.03], [0.74, 0.1], [0.72, 0.17], [0.64, 0.21], [0.56, 0.22], [0, 0.22]]), 48), M.base))
  const shellPoints: [number, number][] = []
  for (let i = 0; i <= 16; i++) shellPoints.push([calculateShellRadius(i / 16) - 0.035, LANTERN_BASE_TOP + (i / 16) * LANTERN_BODY_HEIGHT])
  const shell = new THREE.Mesh(new THREE.LatheGeometry(createProfile(shellPoints), 40), M.shell)
  shell.renderOrder = 3
  body.add(shell)
  const ribs = Array.from({ length: RIB_COUNT }, (_, i) => {
    const a = (i / RIB_COUNT) * Math.PI * 2
    const pivot = new THREE.Group()
    /**
     * x の傾きを y の向きより先に当てる（YXZ）ので、どの骨も自分の向きのまま籠の外側へ開く
     */
    pivot.rotation.order = "YXZ"
    pivot.position.set(Math.sin(a) * calculateShellRadius(0), LANTERN_BASE_TOP, Math.cos(a) * calculateShellRadius(0))
    pivot.rotation.y = a
    const points: THREE.Vector3[] = []
    for (let j = 0; j <= 12; j++) points.push(new THREE.Vector3(0, (j / 12) * LANTERN_BODY_HEIGHT, calculateShellRadius(j / 12) - calculateShellRadius(0)))
    pivot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.032, 6, false), M.rib))
    body.add(pivot)
    return pivot
  })
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 48), M.base)
  band.rotation.x = Math.PI / 2
  band.position.y = LANTERN_BASE_TOP + 0.02
  body.add(band)
  const roof = new THREE.Group()
  body.add(roof)
  roof.add(new THREE.Mesh(new THREE.LatheGeometry(createProfile([[0, -0.03], [0.48, -0.03], [0.6, -0.03], [0.67, 0.02], [0.64, 0.07], [0.52, 0.18], [0.34, 0.32], [0.16, 0.4], [0, 0.42]]), 48), M.roof))
  const roofBand = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 10, 48), M.rib)
  roofBand.rotation.x = Math.PI / 2
  roof.add(roofBand)
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 10, 32), M.rib)
  handle.position.y = 0.56
  roof.add(handle)
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), M.gem)
  gem.position.y = 0.43
  roof.add(gem)
  const gemHalo = createHalo(0.4, 0.5, glowTexture)
  gemHalo.position.y = 0.43
  roof.add(gemHalo)
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 20), M.core)
  body.add(core)
  const coreHalo = createHalo(1.1, 0.35, glowTexture)
  core.add(coreHalo)
  const light = new THREE.PointLight(C.primary, 0.25, 4, 2)
  core.add(light)
  const sparks = [0, 1, 2].map((i) => {
    const halo = createHalo(0.16, 0.75, sparkTexture)
    body.add(halo)
    return { angle: (i * Math.PI * 2) / 3, halo, index: i }
  })
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.42, 2.4, 40, 1, true),
    new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, map: createBeamTexture(), opacity: 0, side: THREE.DoubleSide, toneMapped: false, transparent: true }),
  )
  beam.position.y = LANTERN_BASE_TOP + LANTERN_BODY_HEIGHT + 1.15
  beam.renderOrder = 6
  body.add(beam)

  const apply = (state: LanternState) => {
    body.scale.set(state.bodyScaleXZ, state.bodyScaleY, state.bodyScaleXZ)
    body.rotation.z = state.bodyRoll
    roof.position.set(0, LANTERN_BASE_TOP + LANTERN_BODY_HEIGHT + state.roofY, state.roofZ)
    roof.rotation.set(state.roofRx, 0, 0)
    roof.scale.setScalar(Math.max(state.roofScale, 0.0001))
    roof.visible = state.roofScale > 0
    ribs.forEach((pivot) => {
      pivot.rotation.x = state.ribAngle
    })
    core.position.y = state.coreY
    core.scale.setScalar(state.coreScale)
    M.core.emissiveIntensity = state.coreEmissive
    light.intensity = state.lightIntensity
    coreHalo.material.opacity = Math.min(0.9, 0.2 + state.coreEmissive * 0.22)
    beam.material.opacity = state.beamOpacity
    M.shell.emissiveIntensity = state.shellEmissive
    glow.amount.value = Math.min(1, state.lightIntensity / 4)
    sparks.forEach(({ angle, halo, index }) => {
      const radius = 0.28 + 0.47 * state.sparkLift
      const y = LANTERN_BASE_TOP + 0.45 + (LANTERN_BODY_HEIGHT + 0.1) * state.sparkLift + 0.12 * Math.sin(angle * 1.7 + index)
      halo.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius)
      halo.material.opacity = state.sparkOpacity
    })
  }

  return { apply, root }
}
```

### `packages/character-3d/src/lantern/lantern-targets.ts`（新規）

```typescript
import type { ExportFrame } from "../frame"

import { buildLanternFrames, LANTERN_BASE_TOP, LANTERN_BODY_HEIGHT, LANTERN_OPEN_DURATION_MS } from "./lantern-frames"

export const LANTERN_OUTPUT_DIR = "apps/web/public/characters/firefly-cage"

/**
 * 閉じた籠が枠いっぱいに入る大きさ。下端を原点より下にするのは、斜め上から見た台の手前の縁を切らないため
 */
export const LANTERN_STILL_FRAME: ExportFrame = { bottom: -0.14, size: 2.12 }

/**
 * 開く途中は屋根と光の柱が籠の上に出るので、静止画の枠より高くし、下端（台）は静止画とそろえる
 */
export const LANTERN_SHEET_FRAME: ExportFrame = { bottom: LANTERN_STILL_FRAME.bottom, size: 3.8 }

const LANTERN_MOUTH_Y = LANTERN_BASE_TOP + LANTERN_BODY_HEIGHT

const LANTERN_STILL_SIZES_PX = [240, 480] as const

const LANTERN_SHEET_FRAME_PX = 192

const LANTERN_MAX_BYTES = {
  sheet: 200 * 1024,
  still240: 12 * 1024,
  still480: 32 * 1024,
} as const

export const LANTERN_ONLY_KEY = "firefly-cage"

export type LanternShape = "closed" | "opened"

type LanternStillTarget = {
  file: string
  kind: "lantern-still"
  maxBytes: number
  shape: LanternShape
  sizePx: (typeof LANTERN_STILL_SIZES_PX)[number]
}

type LanternSheetTarget = {
  file: string
  framePx: number
  kind: "lantern-sheet"
  maxBytes: number
}

export type LanternTarget = LanternSheetTarget | LanternStillTarget

const LANTERN_SHEET_NAME = "firefly-cage-open-sheet.webp"

export const LANTERN_TABLE_FILE = "firefly-cage-open.json"

export const buildLanternTargets = (only: readonly string[] = []): LanternTarget[] => {
  if (only.length > 0 && !only.includes(LANTERN_ONLY_KEY)) return []
  const stills: LanternStillTarget[] = (["closed", "opened"] as const).flatMap((shape) => LANTERN_STILL_SIZES_PX.map((sizePx) => ({
    file: `firefly-cage-${shape}-${sizePx}.webp`,
    kind: "lantern-still" as const,
    maxBytes: sizePx === 240 ? LANTERN_MAX_BYTES.still240 : LANTERN_MAX_BYTES.still480,
    shape,
    sizePx,
  })))
  return [...stills, { file: LANTERN_SHEET_NAME, framePx: LANTERN_SHEET_FRAME_PX, kind: "lantern-sheet", maxBytes: LANTERN_MAX_BYTES.sheet }]
}

export type LanternTable = {
  boxScale: number
  durationMs: number
  frameCount: number
  frameSize: number
  frames: { index: number, startMs: number }[]
  mouthRatio: number
  sheet: string
  sheetMouthRatio: number
}

const roundToThousandths = (value: number) => Math.round(value * 1000) / 1000

const calculateRatioFromTop = (frame: ExportFrame, y: number) => (frame.size + frame.bottom - y) / frame.size

export const buildLanternTable = (): LanternTable => {
  const frames = buildLanternFrames()
  return {
    boxScale: roundToThousandths(LANTERN_SHEET_FRAME.size / LANTERN_STILL_FRAME.size),
    durationMs: LANTERN_OPEN_DURATION_MS,
    frameCount: frames.length,
    frameSize: LANTERN_SHEET_FRAME_PX,
    frames: frames.map((frame) => ({ index: frame.index, startMs: Math.round(frame.startMs) })),
    mouthRatio: roundToThousandths(calculateRatioFromTop(LANTERN_STILL_FRAME, LANTERN_MOUTH_Y)),
    sheet: LANTERN_SHEET_NAME,
    sheetMouthRatio: roundToThousandths(calculateRatioFromTop(LANTERN_SHEET_FRAME, LANTERN_MOUTH_Y)),
  }
}
```

### `packages/character-3d/src/easing.ts`

籠の動きで使う 2 つを足す：`EASINGS` に `back`（`cubic-bezier(0.34, 1.56, 0.64, 1)`。戻りすぎて止まる）、`lerp` を export する（`interpolateKeyframes` の中だけで使っていたもの）。

```typescript
export const EASINGS = {
  back: createCubicBezier(0.34, 1.56, 0.64, 1),
  crouch: createCubicBezier(0.3, 0, 0.6, 1),
  inOut: createCubicBezier(0.42, 0, 0.58, 1),
  outSoft: createCubicBezier(0.2, 0.8, 0.2, 1),
} as const
```

```typescript
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
```

### `packages/character-3d/src/page/export-page.ts`（全文を置き換える）

M1-13 からの差分は、籠のモデルとカメラを足す、`showOnly` でルミと籠を切り替える、`exportLanternStill`・`exportLanternSheet` を足す、の 3 つ。

```typescript
import { createExportCamera } from "../camera"
import { SHEET_FRAME, STILL_FRAME } from "../frame"
import { buildJumpFrames, resolveJumpFrameState } from "../jump-frames"
import { buildLanternFrames, LANTERN_CLOSED, LANTERN_OPENED, resolveLanternState } from "../lantern/lantern-frames"
import { createLantern } from "../lantern/lantern-model"
import { LANTERN_SHEET_FRAME, LANTERN_STILL_FRAME, type LanternShape } from "../lantern/lantern-targets"
import { createLumi } from "../model/lumi"
import { LUMI_POSES, type LumiPoseName } from "../poses"

import { drawSymbols } from "./draw-symbols"
import { createStage, readRendererName } from "./stage"

export type EncodedImage = {
  base64: string
  opaqueBottomPx: number
}

type LumiExporter = {
  exportJumpSheet: (framePx: number, quality: number) => Promise<EncodedImage>
  exportLanternSheet: (framePx: number, quality: number) => Promise<EncodedImage>
  exportLanternStill: (shape: LanternShape, sizePx: number, quality: number) => Promise<EncodedImage>
  exportStill: (pose: LumiPoseName, sizePx: number, quality: number) => Promise<EncodedImage>
  readRendererName: () => string
}

declare global {
  interface Window {
    lumiExporter: LumiExporter
  }
}

const canvas = document.createElement("canvas")
const { renderer, scene } = createStage(canvas)
const lumi = createLumi()
scene.add(lumi.root)
const lantern = createLantern()
scene.add(lantern.root)
const stillCamera = createExportCamera(STILL_FRAME)
const sheetCamera = createExportCamera(SHEET_FRAME)
const lanternStillCamera = createExportCamera(LANTERN_STILL_FRAME)
const lanternSheetCamera = createExportCamera(LANTERN_SHEET_FRAME)

/**
 * ルミと籠を同じ舞台に置くので、描く方だけを見せる（もう片方の光や光の輪が絵に入らないように）
 */
const showOnly = (target: "lantern" | "lumi") => {
  lumi.root.visible = target === "lumi"
  lantern.root.visible = target === "lantern"
}

const createCanvas2d = (width: number, height: number) => {
  const out = document.createElement("canvas")
  out.width = width
  out.height = height
  const g = out.getContext("2d", { willReadFrequently: true })
  if (!g) throw new Error("2d context is not available")
  return { g, out }
}

/**
 * アルファが半分を超える画素がある一番下の行の、下端の y（px）
 */
const measureOpaqueBottom = (g: CanvasRenderingContext2D, width: number, height: number) => {
  const data = g.getImageData(0, 0, width, height).data
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 128) return y + 1
    }
  }
  return 0
}

const encodeWebp = async (target: HTMLCanvasElement, quality: number) => {
  const blob = await new Promise<Blob | null>((resolve) => target.toBlob(resolve, "image/webp", quality))
  if (!blob) throw new Error("toBlob returned null")
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

const exportStill = async (poseName: LumiPoseName, sizePx: number, quality: number): Promise<EncodedImage> => {
  const pose = LUMI_POSES[poseName]
  showOnly("lumi")
  renderer.setSize(sizePx, sizePx, false)
  lumi.apply({ camera: stillCamera, pose, squash: [1, 1], wingFlap: 0 })
  renderer.render(scene, stillCamera)
  const { g, out } = createCanvas2d(sizePx, sizePx)
  g.drawImage(canvas, 0, 0)
  drawSymbols(g, pose, sizePx)
  return { base64: await encodeWebp(out, quality), opaqueBottomPx: measureOpaqueBottom(g, sizePx, sizePx) }
}

const exportJumpSheet = async (framePx: number, quality: number): Promise<EncodedImage> => {
  const frames = buildJumpFrames()
  const { g, out } = createCanvas2d(framePx * frames.length, framePx)
  showOnly("lumi")
  renderer.setSize(framePx, framePx, false)
  for (const frame of frames) {
    const state = resolveJumpFrameState(frame)
    lumi.apply({ camera: sheetCamera, pose: state.pose, squash: state.squash, wingFlap: state.wingFlap })
    renderer.render(scene, sheetCamera)
    g.drawImage(canvas, frame.index * framePx, 0)
  }
  return { base64: await encodeWebp(out, quality), opaqueBottomPx: measureOpaqueBottom(g, framePx, framePx) }
}

const exportLanternStill = async (shape: LanternShape, sizePx: number, quality: number): Promise<EncodedImage> => {
  showOnly("lantern")
  renderer.setSize(sizePx, sizePx, false)
  lantern.apply(shape === "closed" ? LANTERN_CLOSED : LANTERN_OPENED)
  renderer.render(scene, lanternStillCamera)
  const { g, out } = createCanvas2d(sizePx, sizePx)
  g.drawImage(canvas, 0, 0)
  return { base64: await encodeWebp(out, quality), opaqueBottomPx: measureOpaqueBottom(g, sizePx, sizePx) }
}

const exportLanternSheet = async (framePx: number, quality: number): Promise<EncodedImage> => {
  const frames = buildLanternFrames()
  const { g, out } = createCanvas2d(framePx * frames.length, framePx)
  showOnly("lantern")
  renderer.setSize(framePx, framePx, false)
  for (const frame of frames) {
    lantern.apply(resolveLanternState(frame.sampleMs))
    renderer.render(scene, lanternSheetCamera)
    g.drawImage(canvas, frame.index * framePx, 0)
  }
  return { base64: await encodeWebp(out, quality), opaqueBottomPx: measureOpaqueBottom(g, framePx, framePx) }
}

window.lumiExporter = {
  exportJumpSheet,
  exportLanternSheet,
  exportLanternStill,
  exportStill,
  readRendererName: () => readRendererName(renderer),
}
```

### `packages/character-3d/scripts/export.ts`（全文を置き換える）

M1-13 からの差分は、`buildLanternTargets` の書き出し先を足し、`firefly-cage-open.json` を書くこと。`--only` の `firefly-cage` はルミの書き出し先の判定（`buildExportTargets` の知らない名前で止める判定）に渡さない。`targets.ts` は M1-14 が全文を置き換えるので、この step では触らない。

```typescript
/* eslint-disable no-console */
import { createHash } from "node:crypto"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { parseArgs } from "node:util"

import { chromium, type Page } from "playwright"

import { buildJumpTable } from "../src/jump-table"
import { buildLanternTable, buildLanternTargets, LANTERN_ONLY_KEY, LANTERN_OUTPUT_DIR, LANTERN_TABLE_FILE, type LanternTarget } from "../src/lantern/lantern-targets"
import type { EncodedImage } from "../src/page/export-page"
import { buildExportTargets, type ExportTarget, JUMP_TABLE_FILE, LUMI_OUTPUT_DIR, WEBP_QUALITY } from "../src/targets"

import { buildHtml, bundlePage } from "./bundle-page"

/**
 * GPU で描くと機械やドライバで画素が変わり、書き出すたびにファイルが変わるので、ソフトウェア描画に固定する
 */
const SWIFTSHADER_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]

const lumiOutputDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR)
const lanternOutputDir = path.resolve(__dirname, "../../..", LANTERN_OUTPUT_DIR)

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

const renderLanternTarget = async (page: Page, target: LanternTarget): Promise<EncodedImage> => {
  if (target.kind === "lantern-still") {
    return page.evaluate(async ([shape, sizePx, quality]) => window.lumiExporter.exportLanternStill(shape, sizePx, quality), [target.shape, target.sizePx, WEBP_QUALITY] as const)
  }
  return page.evaluate(async ([framePx, quality]) => window.lumiExporter.exportLanternSheet(framePx, quality), [target.framePx, WEBP_QUALITY] as const)
}

type RenderJob = {
  dir: string
  file: string
  maxBytes: number
  render: (page: Page) => Promise<EncodedImage>
}

const main = async () => {
  const only = parseOnlyOption(process.argv.slice(2))
  const lumiOnly = only.filter((name) => name !== LANTERN_ONLY_KEY)
  /**
   * `buildExportTargets` は空の一覧をルミの全部とみなすので、`--only` が蛍籠だけのときはルミを呼ばない
   */
  const targets = only.length > 0 && lumiOnly.length === 0 ? [] : buildExportTargets(lumiOnly)
  const lanternTargets = buildLanternTargets(only)
  const jobs: RenderJob[] = [
    ...targets.map((target) => ({ dir: lumiOutputDir, file: target.file, maxBytes: target.maxBytes, render: async (page: Page) => renderTarget(page, target) })),
    ...lanternTargets.map((target) => ({ dir: lanternOutputDir, file: target.file, maxBytes: target.maxBytes, render: async (page: Page) => renderLanternTarget(page, target) })),
  ]
  const html = buildHtml(await bundlePage("export-page"))
  const browser = await chromium.launch({ args: SWIFTSHADER_ARGS })
  const results: { bytes: number, file: string, maxBytes: number, opaqueBottomPx: number, sha256: string }[] = []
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
    for (const job of jobs) {
      const { base64, opaqueBottomPx } = await job.render(page)
      assertNoPageErrors()
      const buffer = Buffer.from(base64, "base64")
      const file = path.join(job.dir, job.file)
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, buffer)
      results.push({ bytes: buffer.length, file: job.file, maxBytes: job.maxBytes, opaqueBottomPx, sha256: createHash("sha256").update(buffer).digest("hex").slice(0, 12) })
    }
    if (targets.some((target) => target.kind === "jump-sheet")) {
      await writeFile(path.join(lumiOutputDir, JUMP_TABLE_FILE), `${JSON.stringify(buildJumpTable(), null, 2)}\n`)
    }
    if (lanternTargets.some((target) => target.kind === "lantern-sheet")) {
      await writeFile(path.join(lanternOutputDir, LANTERN_TABLE_FILE), `${JSON.stringify(buildLanternTable(), null, 2)}\n`)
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

### `packages/character-3d/src/page/lantern-preview.ts`（新規）

見本のページに、籠を直に描いた 3D と書き出したシートを並べ、「蛍籠を開く」で同じ時計で動かす。

```typescript
import { createExportCamera } from "../camera"
import { buildLanternFrames, LANTERN_CLOSED, LANTERN_OPEN_DURATION_MS, resolveLanternState } from "../lantern/lantern-frames"
import { createLantern } from "../lantern/lantern-model"
import { LANTERN_SHEET_FRAME, LANTERN_TABLE_FILE, type LanternTable } from "../lantern/lantern-targets"

import { createStage } from "./stage"

const VIEW_PX = 240

export const startLanternPreview = async () => {
  const canvas = document.querySelector<HTMLCanvasElement>("#lantern")
  const sprite = document.querySelector<HTMLDivElement>("#lantern-sprite")
  const openButton = document.querySelector<HTMLButtonElement>("#open")
  if (!canvas || !sprite || !openButton) throw new Error("蛍籠の preview の要素が足りない")
  const { renderer, scene } = createStage(canvas)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(VIEW_PX, VIEW_PX)
  const lantern = createLantern()
  scene.add(lantern.root)
  const camera = createExportCamera(LANTERN_SHEET_FRAME)
  const table = await fetch(`/characters/firefly-cage/${LANTERN_TABLE_FILE}`).then(async (res) => res.json() as Promise<LanternTable>)
  sprite.style.backgroundImage = `url(/characters/firefly-cage/${table.sheet})`
  sprite.style.backgroundSize = `${table.frameCount * 100}% 100%`
  const frames = buildLanternFrames()
  let openedAt: number | null = null
  openButton.addEventListener("click", () => {
    openedAt = performance.now()
  })
  const draw = (now: number) => {
    const elapsed = openedAt === null ? null : now - openedAt
    lantern.apply(elapsed === null ? LANTERN_CLOSED : resolveLanternState(elapsed))
    const frame = elapsed === null ? frames[0] : ([...frames].reverse().find((f) => f.startMs <= elapsed) ?? frames[0])
    const index = elapsed !== null && elapsed >= LANTERN_OPEN_DURATION_MS ? frames.length - 1 : frame.index
    sprite.style.backgroundPosition = `${(index / (table.frameCount - 1)) * 100}% 0`
    renderer.render(scene, camera)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}
```

### `packages/character-3d/src/page/preview-page.ts`

`startLanternPreview` を呼ぶ 2 行を足す。

```typescript
import { startLanternPreview } from "./lantern-preview"
```

```typescript
startPreview().catch((error: unknown) => console.error(error))
startLanternPreview().catch((error: unknown) => console.error(error))
```

### `packages/character-3d/scripts/preview.ts`

`BODY` の最後の `<p>` の後に、籠の canvas とシートの箱とボタンを足す。

```html
<div class="row"><canvas id="lantern"></canvas><div id="lantern-sprite" style="background-repeat:no-repeat;height:240px;width:240px" title="書き出したシート"></div></div>
<p><button id="open" type="button">蛍籠を開く（3D と書き出したシート）</button></p>
```

### `packages/character-3d/README.md`

````markdown
# @repo/character-3d

ルミ（キャラクター）と蛍籠（報酬の箱）の 3D のモデルと、それを透明の WebP に書き出す道具。アプリからは読まない（`apps/web` は書き出したファイルを `public/` から読むだけで、Three.js を同梱しない）。

## 使い方

```bash
pnpm --filter @repo/character-3d install-browser   # 初回だけ。Playwright の Chromium を入れる
pnpm --filter @repo/character-3d export            # 全部を apps/web/public/characters/lumi/ と firefly-cage/ に書き出す
pnpm --filter @repo/character-3d export -- --only idle,jump-sheet   # 一部だけ（蛍籠は firefly-cage）
pnpm --filter @repo/character-3d preview           # http://127.0.0.1:3990/ でモデルを回して見る
```

- 書き出しは手で流し、書き出したファイルをコミットする。`build` の script は持たない（turbo の `build`・`test` で書き出しが走らない）
- 描画は SwiftShader（ソフトウェア）に固定する。GPU の違いで画素が変わらず、同じ機械で 2 回流すと同じバイト列になる。別の機械では少し変わることがあるので、PR では変えたポーズだけを `--only` で書き出す
- ポーズの値を変えたら、変えたポーズを書き出し直し、`pnpm --filter @repo/character-3d test` で大きさの上限とコマの表を確かめる。ジャンプのシートは `idle` と `jump` から描くので、どちらかを変えたら `jump-sheet` も書き出す（`--only jump,jump-sheet`）。test は画像が古いままかを見ない
- 見本のページのポートは `CHARACTER_3D_PREVIEW_PORT` で変える（worktree ごとに別の値にする）。見本のページは GPU で描いてよく、出力を作らない
- Playwright の Chromium は、ほかの版の Playwright の `install` が古い版として消すことがある。書き出しが「Executable doesn't exist」で止まったら `install-browser` を流し直す
- 48px 以下で使う SVG（`apps/web/public/characters/lumi/*.svg`）は手で描いたもので、この道具は書かない。モデルの形や色を変えたら SVG も合わせて直す
````

### `packages/character-3d/test/lantern-frames.test.ts`（新規）

```typescript
import { buildLanternFrames, forTesting, LANTERN_CLOSED, LANTERN_OPEN_DURATION_MS, LANTERN_OPENED, resolveLanternState } from "../src/lantern/lantern-frames"

const { LANTERN_FRAME_COUNT, LANTERN_PEAK } = forTesting

describe("buildLanternFrames", () => {
  const frames = buildLanternFrames()

  describe("正常系", () => {
    it("18 コマ・15 コマ / 秒で、1200ms で開き切る", () => {
      expect(LANTERN_FRAME_COUNT).toBe(18)
      expect(LANTERN_OPEN_DURATION_MS).toBe(1200)
      expect(frames).toHaveLength(18)
      frames.forEach((frame) => expect(frame.durationMs).toBeCloseTo(1000 / 15))
    })

    it("各コマを区間の真ん中の時刻で描く", () => {
      expect(frames[0].sampleMs).toBeCloseTo(33.3, 1)
      expect(frames[17].sampleMs).toBeCloseTo(1166.7, 1)
    })
  })
})

describe("resolveLanternState", () => {
  describe("正常系", () => {
    it("始まる前は閉じた形、1200ms 以降は開いた形（静止画と同じ）", () => {
      expect(resolveLanternState(0)).toEqual(LANTERN_CLOSED)
      expect(resolveLanternState(1200)).toEqual(LANTERN_OPENED)
    })

    it("ため（0〜180ms）の間は屋根が外れず、本体が縦につぶれる", () => {
      const state = resolveLanternState(150)
      expect(state.roofY).toBe(0)
      expect(state.bodyScaleY).toBeLessThan(1)
    })

    it("屋根は 560ms に一番上まで外れ、光の柱が出ている", () => {
      const state = resolveLanternState(560)
      expect(state.roofY).toBeCloseTo(LANTERN_PEAK.roofY)
      expect(state.beamOpacity).toBeCloseTo(LANTERN_PEAK.beamOpacity)
    })

    it("骨は 620ms、中の光は 700ms までに開いた形になる", () => {
      expect(resolveLanternState(620).ribAngle).toBeCloseTo(LANTERN_OPENED.ribAngle)
      expect(resolveLanternState(700).coreY).toBeCloseTo(LANTERN_OPENED.coreY)
    })

    it("屋根は光の柱の中を上がりながら 960ms までに縮んで消える", () => {
      expect(resolveLanternState(600).roofScale).toBe(1)
      expect(resolveLanternState(960).roofScale).toBe(0)
    })

    it("最後のコマは開いた形の静止画とほぼ同じ（シートから静止画に替えても跳ばない）", () => {
      const last = resolveLanternState(buildLanternFrames()[17].sampleMs)
      expect(last.roofScale).toBe(0)
      expect(last.beamOpacity).toBeCloseTo(0, 2)
      expect(last.coreY).toBeCloseTo(LANTERN_OPENED.coreY)
    })

    it("屋根は上と奥へ外れ、左右には動かない（籠が左右どちらのマスでも同じシートを使う）", () => {
      expect(LANTERN_PEAK.roofY).toBeGreaterThan(0)
      expect(LANTERN_PEAK.roofZ).toBeLessThan(0)
      expect(Object.keys(LANTERN_OPENED)).not.toContain("roofX")
    })
  })
})
```

### `packages/character-3d/test/lantern-targets.test.ts`（新規）

```typescript
import { buildLanternTable, buildLanternTargets, LANTERN_SHEET_FRAME, LANTERN_STILL_FRAME } from "../src/lantern/lantern-targets"

describe("buildLanternTargets", () => {
  describe("正常系", () => {
    it("閉じた籠と開いた籠の 240px・480px と、開くシートを書き出す", () => {
      expect(buildLanternTargets().map((target) => target.file)).toEqual([
        "firefly-cage-closed-240.webp",
        "firefly-cage-closed-480.webp",
        "firefly-cage-opened-240.webp",
        "firefly-cage-opened-480.webp",
        "firefly-cage-open-sheet.webp",
      ])
    })

    it("--only に firefly-cage が無ければ書き出さない", () => {
      expect(buildLanternTargets(["idle"])).toEqual([])
      expect(buildLanternTargets(["firefly-cage"])).toHaveLength(5)
    })

    it("240px の静止画は 12KB、480px は 32KB、シートは 200KB を上限にする", () => {
      const targets = buildLanternTargets()
      expect(targets.find((target) => target.file === "firefly-cage-opened-240.webp")?.maxBytes).toBe(12 * 1024)
      expect(targets.find((target) => target.file === "firefly-cage-opened-480.webp")?.maxBytes).toBe(32 * 1024)
      expect(targets.find((target) => target.kind === "lantern-sheet")?.maxBytes).toBe(200 * 1024)
    })
  })
})

describe("buildLanternTable", () => {
  const table = buildLanternTable()

  describe("正常系", () => {
    it("シートの枠と静止画の枠は下端（台）がそろい、倍率を boxScale で渡す", () => {
      expect(LANTERN_SHEET_FRAME.bottom).toBe(LANTERN_STILL_FRAME.bottom)
      expect(table.boxScale).toBeCloseTo(LANTERN_SHEET_FRAME.size / LANTERN_STILL_FRAME.size, 3)
    })

    it("籠の口の高さを、静止画とシートの枠の上からの割合で渡す", () => {
      expect(table.mouthRatio).toBe(0.358)
      expect(table.sheetMouthRatio).toBe(0.642)
    })

    it("M2-6 が読むキーがある", () => {
      expect(Object.keys(table)).toEqual(expect.arrayContaining(["boxScale", "durationMs", "frameCount", "frameSize", "mouthRatio", "sheetMouthRatio"]))
    })
  })
})
```

### `packages/character-3d/test/lantern-exported-files.test.ts`（新規）

```typescript
import { readFileSync, statSync } from "node:fs"
import path from "node:path"

import { buildLanternTable, buildLanternTargets, LANTERN_OUTPUT_DIR, LANTERN_TABLE_FILE } from "../src/lantern/lantern-targets"

const outputDir = path.resolve(__dirname, "../../..", LANTERN_OUTPUT_DIR)

describe("リポジトリに入れた蛍籠のファイル", () => {
  describe("正常系", () => {
    it.each(buildLanternTargets())("$file があり、上限を超えない", (target) => {
      const { size } = statSync(path.join(outputDir, target.file))
      expect(size).toBeGreaterThan(0)
      expect(size).toBeLessThanOrEqual(target.maxBytes)
    })

    it("コマの表がコードの表と一致する（書き出し直し忘れを止める）", () => {
      const written = JSON.parse(readFileSync(path.join(outputDir, LANTERN_TABLE_FILE), "utf8"))
      expect(written).toEqual(buildLanternTable())
    })
  })
})
```

### `turbo.json`

`@repo/character-3d#test` の inputs を、ルミだけ（`characters/lumi/**`）から `characters/**` に広げる。蛍籠の書き出したファイルを見る `lantern-exported-files.test.ts` が、手元の `pnpm test` で turbo のキャッシュを返して流れないことが無いように（CI の `test.yml` は `apps/web/public/characters/` の変更で全部を流すので、そのままでよい）。

```json
"inputs": [
  "$TURBO_DEFAULT$",
  "$TURBO_ROOT$/apps/web/package.json",
  "$TURBO_ROOT$/apps/web/public/characters/**"
]
```

### `apps/web/public/characters/firefly-cage/`（書き出したファイル）

`pnpm --filter @repo/character-3d export -- --only firefly-cage` で 5 つの WebP と `firefly-cage-open.json` を作ってコミットする。ルミのファイル（`apps/web/public/characters/lumi/`）に差分が出ないこと。

## 動作確認

| 区分 | 内容 |
| --- | --- |
| 単体テスト | `pnpm --filter @repo/character-3d test`。18 コマ・15 コマ / 秒・1200ms、ため・屋根・骨・光の玉の時刻、最後のコマが開いた形と同じ、屋根が左右に動かない、書き出し先と `--only`、表のキー（step6 が読むもの）と枠の倍率、コミットしたファイルの大きさと表 |
| 型と lint | `pnpm --filter @repo/character-3d typecheck`・`lint`（デザイナの試しでは 0 件） |
| 書き出し | `export -- --only firefly-cage` を 2 回流して `git status` に差が出ない。全部を書き出してもルミのファイルに差分が出ない |
| 見本のページ | `preview` で「蛍籠を開く」を押し、3D とシートが同じ時計で開く。屋根が真上に外れて縮んで消え、開いた形で止まる。コンソールにエラーが無い |
| 見た目 | 下の [PR に載せるもの](#pr-に載せるもの) の画像で、ディレクタが「宝箱（木・金具・蝶番）と HTB の立方体に見えない」を確かめる |

テストの抜粋（全文は対応内容）：

```typescript
it("最後のコマは開いた形の静止画とほぼ同じ（シートから静止画に替えても跳ばない）", () => {
  const last = resolveLanternState(buildLanternFrames()[17].sampleMs)
  expect(last.roofScale).toBe(0)
  expect(last.beamOpacity).toBeCloseTo(0, 2)
  expect(last.coreY).toBeCloseTo(LANTERN_OPENED.coreY)
})

it("M2-6 が読むキーがある", () => {
  expect(Object.keys(table)).toEqual(expect.arrayContaining(["boxScale", "durationMs", "frameCount", "frameSize", "mouthRatio"]))
})
```

## 完了条件

ロードマップの M2-11 の完了条件を、この設計で確かめる形に直したもの。

- 開くシートが 200KB 以下（`lantern-exported-files.test.ts`。試しの値は 88KB）
- 報酬のマスの上面（96 × 80px）の外側の奥に閉じた籠（高さ 52px）を置き、内側の手前にルミ（84px）を立たせた合成の画像（左のマス・右のマス、375px と 1280px の幅）で、籠とルミが重ならない（[参考モック](#参考モック) の合成と同じ形を PR に載せる）
- 宝箱（木・金具・蝶番）と HTB の立方体に見えないことをディレクタが確かめる
- `firefly-cage-open.json` に step6 が読むキーがあり、コードの表と一致する
- ルミのファイルと web のコードに差分が無い

## PR に載せるもの

アプリの画面は変えないので、D4 の画面録画は M2-6 で撮る。この step では次を載せる。

| もの | 撮り方 |
| --- | --- |
| 開く全コマを並べた画像 | 18 コマを暗い地に並べ、コマの番号と始まりの時刻を添える。閉じた・開いた静止画も並べる（[参考モック](#参考モック) の画像と同じ形） |
| 報酬のマスの合成 | 書き出した `firefly-cage-closed-480.webp` を 52 × 52px に、`lumi-idle-240.webp` を 84px にして、step5 の値で上面に置く。左のマス・右のマス × 343px・480px のボード |
| 見本のページの画面録画 | `preview` で「蛍籠を開く」を 2 回押すまでを実時間で（webm か mp4） |
| 書き出しの表 | `export` の出力を 2 回分（sha256 が一致） |

## 未決事項

| # | 問い | 推奨 | 決める人 |
| --- | --- | --- | --- |
| 1 | step6（M2-6）の `FireflyCage` は、静止画のときもコマ送りのときも `mouthRatio` で光の粒の高さを決めているが、コマ送りの間は箱がシートの枠（静止画の 1.792 倍）なので、同じ割合では口より下に出る | この step で `sheetMouthRatio`（シートの枠の上からの割合）も書き出す。step6 のコマ送りの分岐（`top: boxSize * cageOpen.mouthRatio`）を `boxSize * cageOpen.sheetMouthRatio` に直す（step6 の設計書の持ち主が直す） | ディレクタ |
| 2 | `learning-path-motion.md` の「開く間は籠の枠（160 × 160px）がマスからはみ出してよい」は、この step の枠（52px の籠で約 93px）より大きい | 93px に直した（デザイナ。`learning-path-motion.md` は同じ push で直す） | ― |
| 3 | 屋根が消える動き（光の柱の中を上がりながら縮む）が「屋根が外れる」と読めるか | このまま進め、M2-6 の画面録画でディレクタが判断する。読めなければ、屋根を籠の後ろに置いて残す案に替える（その場合は静止画の枠に収まる位置と角度をデザイナが決め直す） | ディレクタ（M2-6 の録画で） |

## 次の step での利用

- **step5（M2-5）**：報酬のマスの外側の奥に `firefly-cage-closed-240.webp`、完了後は `firefly-cage-opened-240.webp` を 52 × 52px で置く（`FireflyCage`）
- **step6（M2-6）**：ユニットの完了の着地で `firefly-cage-open-sheet.webp` を 1.2 秒で送り（`firefly-cage-open.json`）、終わったら開いた籠の静止画に替える。200ms 後に籠の口から CSS の光の粒（`LightBurst`）を出す。動きを減らす設定ではシートを使わず、開いた籠の静止画に 200ms で替える
- **意図的に省いたもの**：ホタル（光の粒。web の CSS）、床の影（置く側）、開いた後のゆらぎ（試作の `settle`。静止画にする）、SNS 用の大きい画像
