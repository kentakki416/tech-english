# step13: 3D のルミの書き出しの仕組み（M1-13）

> **閉じた（O17・D67、2026-12-05）**：ルミは 2D の SVG を正本にすることになり、#184 はマージせずに閉じた。この設計書は記録として残し、使わない。ルミの部品は step14（M1-14）、`Lumi.tsx` は step15（M1-15）、ジャンプは learning-path の step6（M2-6）、蛍籠は learning-path の step11（M2-11）が 2D で作る。

ルミの正本を 3D のモデルにし（O12）、ポーズとジャンプのコマ送りを透明の WebP に書き出す道具 `packages/character-3d`（`@repo/character-3d`、private）を作る。試作（[`relaunch/design/prototypes/3d/index.html`](../../../relaunch/design/prototypes/3d/index.html) の `createLumi`）のモデルを TypeScript に移し、ヘッドレスの Chromium をソフトウェア描画（SwiftShader）で動かして、`idle`・`jump`・`cheer` の静止画（240px・480px）と、ジャンプの 15 コマのスプライトシートとコマの表（O14）を `apps/web/public/characters/lumi/` に書き出してリポジトリに入れる。

web のコードは変えない。書き出したファイルを使うのは M1-15（`Lumi.tsx` が 48px を超える表示で WebP を選ぶ）と M2-6（ジャンプのシートとコマの表）。この step の後に M1-14（残りのポーズ）と M2-11（蛍籠）が同じ package に足す。

この設計書のコードは、デザイナが scratchpad で同じ構成の package を組んで実際に流したものを、M1-13 の実装でリポジトリの規約（テストのためだけの export を `forTesting` にまとめる・中だけで使うものを export しない・コメントは理由だけ・lint）に合わせて直したもの。どちらも同じ機械で 2 回書き出して全ファイルのバイト列が一致し、直した後の出力はデザイナの出力とバイト列まで同じだった。モデルと見た目の値はデザイナが決めた値で、試作から変えた値は [試作から変えた値](#試作から変えた値) に理由と並べた画像を残した。

## 目次

- [対象 package と書き出すファイル](#対象-package-と書き出すファイル)
  - [作る package](#作る-package)
  - [書き出すファイル](#書き出すファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [コマの表](#コマの表)
- [試作から変えた値](#試作から変えた値)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
- [完了条件](#完了条件)
- [PR に載せるもの](#pr-に載せるもの)
- [未決事項](#未決事項)
- [次の step での利用](#次の-step-での利用)

## 対象 package と書き出すファイル

画面と API は無い。作るのは package 1 つと、書き出した 7 つのファイルとコマの表。

### 作る package

| 項目 | 値 |
| --- | --- |
| 場所 | `packages/character-3d`（`@repo/character-3d`、`"private": true`） |
| 依存 | **devDependencies だけ**。`three@0.186.1`・`@types/three@0.186.0`・`playwright@1.60.0`・`esbuild@0.28.2`・`tsx`・`vitest`・`typescript`・`eslint`・`@repo/eslint-config`・`@repo/typescript-config`。`three`・`playwright`・`esbuild` は版を固定する（`^` を付けない） |
| script | `export`（書き出し）・`preview`（見本のページ）・`install-browser`（Playwright の Chromium を入れる）・`lint`・`lint:fix`・`test`・`test:ci`・`test:watch`・`typecheck`。**`build` は作らない** |
| アプリとの関係 | `apps/web` はこの package に依存しない。web は書き出した WebP と JSON を `public/` から読むだけ |

### 書き出すファイル

置き場所は `apps/web/public/characters/lumi/`。手で編集しない（ロードマップの「ぶつかりやすい場所と約束」）。

| ファイル | 中身 | 大きさの上限 | 試しに流した値 |
| --- | --- | --- | --- |
| `lumi-idle-240.webp` / `lumi-idle-480.webp` | 待機 | 12KB / 32KB | 10.1KB / 24.8KB |
| `lumi-jump-240.webp` / `lumi-jump-480.webp` | ジャンプ（静止画。読めないときの差し替え用） | 12KB / 32KB | 10.5KB / 25.2KB |
| `lumi-cheer-240.webp` / `lumi-cheer-480.webp` | 喜ぶ | 12KB / 32KB | 10.8KB / 26.0KB |
| `motion/lumi-jump-sheet.webp` | ジャンプの 15 コマを横に並べたシート（1 コマ 208 × 208px、全体 3120 × 208px） | 130KB | 102.1KB |
| `motion/lumi-jump.json` | コマの表（下の [コマの表](#コマの表)）。M2-6 の web が import する | ― | ― |

- 静止画の枠は SVG と同じ 240 四方で、**足の裏（モデルの原点）が y = 208**。240px の表示に 1 倍、480px は 2 倍の画素（120px と 240px の表示まで）
- シートの 1 コマの枠は静止画の枠の 1.0833 倍（伸びたときに触角が切れないように）で、足の裏は上から 87.7%
- 透明の背景。床の影は描かない（置く側で描く。`character.md` の「やらないこと」）
- 既にある `lumi-idle.svg`・`lumi-read.svg`・`lumi-think.svg`（48px 以下で使う）はそのまま残す

## 参考モック

web の画面は変えないので `docs/mocks/` のモックは無い。見た目の正本は次のとおり。

| 正本 | 反映すること |
| --- | --- |
| 試作 [`prototypes/3d/index.html`](../../../relaunch/design/prototypes/3d/index.html) の `createLumi`・`makeSoft`・`makeWingMaterial`・`createStage`・`getExporter` | モデルの部品・寸法・色・質感・光・環境。この設計書の `src/model/` と `src/page/stage.ts` は、ここから試作専用の切り替え（bloom・トゥーン・瞬き・待機の揺れ・WebGL が無いとき）を外して移したもの |
| [`character.md` の「造形の決まり」「書き出しの仕様」](../../../relaunch/design/character.md#書き出しの仕様) | 枠（240 四方・足の裏 y = 208）、ファイル名、置き場所、透明、影を描かない |
| [`learning-path-motion.md` の「コマ送り」](../../../relaunch/design/learning-path-motion.md#コマ送りo14) | 15 コマの始まりの時刻、踏み切り = コマ 3 = 160ms、着地 = コマ 11 = 680ms、960ms で終わる、コマの表を JSON で書き出す |
| [`3d-feasibility.md` の「(b) 書き出して使う」「書き出しの道具の置き場所」](../../../relaunch/design/3d-feasibility.md#書き出しの道具の置き場所) | SwiftShader で描く理由、package に置く理由、書き出しを手で流す理由 |
| 書き出しの見本 [`prototypes/3d/screenshots/export/`](../../../relaunch/design/prototypes/3d/screenshots/export/) | 試作で書き出した画像（30 コマのシートなど）。この step の出力と並べて見比べる |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-8（マージ済み） | `apps/web/public/characters/lumi/` と `lumi-idle.svg` | SVG はそのまま。同じ置き場所に WebP を足す |
| ほかの step | ― | 無い。web のコードを触らないので、どの web の step とも並行できる |

## 処理フロー

```mermaid
sequenceDiagram
    participant Dev as 開発者
    participant Script as scripts/export.ts（Node）
    participant Esb as esbuild
    participant Chr as Chromium（SwiftShader）
    participant Page as export-page.ts（ブラウザ）
    participant FS as apps/web/public/characters/lumi

    Dev->>Script: pnpm --filter @repo/character-3d export [-- --only ...]
    Script->>Script: buildExportTargets(only) で書き出すファイルを決める
    Script->>Esb: src/page/export-page.ts を 1 つの JS に束ねる
    Esb-->>Script: JS の文字列
    Script->>Chr: chromium.launch(--use-angle=swiftshader ほか)
    Script->>Chr: page.setContent(束ねた JS を埋めた HTML)
    Chr->>Page: モデルと舞台を組み、window.lumiExporter を置く
    Script->>Page: readRendererName()
    Page-->>Script: "ANGLE (... SwiftShader ...)"（違えば止める）
    loop 書き出すファイルごと
        Script->>Page: exportStill(pose, size, 0.8) / exportJumpSheet(208, 0.8)
        Page->>Page: ポーズを当てて描く → 2D の canvas に写す → 記号を重ねる → toBlob(WebP)
        Page-->>Script: base64 と不透明な一番下の行
        Script->>FS: WebP を書く
    end
    Script->>FS: motion/lumi-jump.json を書く（シートを書き出したときだけ）
    Script-->>Dev: ファイル・大きさ・上限・sha256 の表（上限を超えたら終了コード 1）
```

### 処理の流れ

1. `process.argv` の `--only` を `parseArgs`（`strict`）で読み（知らないオプション・値の無い `--only` は止める）、`buildExportTargets` で書き出すファイル（静止画のポーズ × 240・480px と、ジャンプのシート）を決める（書き出し先に無い名前があれば止める）
2. esbuild で `src/page/export-page.ts` を 1 つの IIFE に束ね、HTML に埋める（ファイルの配信や開発サーバーを使わない）
3. Playwright の Chromium を `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` で起動し、`deviceScaleFactor: 1` のページに HTML を入れる
4. ページの中で、舞台（`createStage`：WebGL の描画・環境・光）とルミのモデル（`createLumi`）と、静止画用・シート用の 2 つの正射影のカメラ（`createExportCamera`）を作る
5. `readRendererName` で描画の名前を読み、`SwiftShader` を含まなければ止める（GPU で描くとファイルが機械ごとに変わるため）
6. 静止画は、ポーズ（`LUMI_POSES`）を当てて描き、2D の canvas に写してから記号（`cheer` の手の先の線）を SVG の座標で重ね、`canvas.toBlob("image/webp", 0.8)` で書き出す
7. シートは、`buildJumpFrames` の 15 コマを `resolveJumpFrameState` で 1 コマずつ描いて横に並べ、同じく WebP にする
8. 書いたファイルの大きさを上限（`MAX_BYTES`）と比べ、表を出す。超えていたら終了コード 1 で止める。ページの `pageerror` と console の error（three はシェーダーのコンパイルの失敗を console.error に出すだけ）が 1 つでもあれば、そのファイルを書く前に止める
9. シートを書き出したときは、`buildJumpTable` のコマの表を `motion/lumi-jump.json` に書く

## コマの表

`motion/lumi-jump.json` の中身（書き出しの道具が書き、web はこれを import する。同じ値を web に書かない）。

```json
{
  "durationMs": 960,
  "footRatio": 0.877,
  "frameCount": 15,
  "framePx": 208,
  "frameScale": 1.0833,
  "frames": [
    {
      "index": 0,
      "phase": "crouch",
      "startMs": 0
    },
    {
      "index": 1,
      "phase": "crouch",
      "startMs": 53
    },
    {
      "index": 2,
      "phase": "crouch",
      "startMs": 107
    },
    {
      "index": 3,
      "phase": "fly",
      "startMs": 160
    },
    {
      "index": 4,
      "phase": "fly",
      "startMs": 225
    },
    {
      "index": 5,
      "phase": "fly",
      "startMs": 290
    },
    {
      "index": 6,
      "phase": "fly",
      "startMs": 355
    },
    {
      "index": 7,
      "phase": "fly",
      "startMs": 420
    },
    {
      "index": 8,
      "phase": "fly",
      "startMs": 485
    },
    {
      "index": 9,
      "phase": "fly",
      "startMs": 550
    },
    {
      "index": 10,
      "phase": "fly",
      "startMs": 615
    },
    {
      "index": 11,
      "phase": "land",
      "startMs": 680
    },
    {
      "index": 12,
      "phase": "land",
      "startMs": 750
    },
    {
      "index": 13,
      "phase": "land",
      "startMs": 820
    },
    {
      "index": 14,
      "phase": "land",
      "startMs": 890
    }
  ],
  "landingFrame": 11,
  "sheet": "lumi-jump-sheet.webp",
  "takeoffFrame": 3
}
```

（`startMs` は `0, 53, 107, 160, 225, 290, 355, 420, 485, 550, 615, 680, 750, 820, 890`、`phase` は 0〜2 が `crouch`・3〜10 が `fly`・11〜14 が `land`）

| キー | 意味 | web での使い方（M2-6） |
| --- | --- | --- |
| `frameCount` / `framePx` | コマの数と 1 コマの画素 | `background-size: {frameCount × 表示の幅}px {表示の高さ}px` |
| `frames[].startMs` | コマの始まりの時刻 | 経過時間から表示するコマを決める |
| `takeoffFrame` / `landingFrame` | 踏み切り・着地のコマ | マスの塗り替え・着地の処理をこのコマの始まりに合わせる |
| `durationMs` | 全体の長さ | 960ms で静止画の `idle` に戻す |
| `frameScale` / `footRatio` | 静止画の枠に対するコマの枠の倍率、足の裏の位置 | 静止画からシートに差し替えるとき、足の位置で合わせる |

![ジャンプの 15 コマ](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m1-13-jump-frames.png)

各コマは、区間（ため 3 コマ・飛ぶ 8 コマ・着地 4 コマ）を等分した長さの**真ん中の時刻**のモデルを描く。羽はコマごとに上げ下げを交互にする（15 コマ / 秒では、試作の連続の羽ばたきを時刻で拾うと見た目が揃わないため）。

## 試作から変えた値

モデルの寸法・色・質感・光は試作のまま。次の値だけ変えた（デザイナの判断）。

![試作の値と直した値](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m1-13-before-after.png)

| 何 | 試作 | この step | 理由 |
| --- | --- | --- | --- |
| 上げた腕の前後（`jump`・`cheer` の `armFwdL`・`armFwdR`） | `+0.2` / `+0.3` | `-0.15` | 腕は肩の z の回転の後に x で回るので、上げた腕では正の値が「後ろ」になる。試作では上げた腕が頭の後ろに隠れ、喜んでいるのが小さい表示で読めなかった |
| 上げた腕の長さ（`armReachL`・`armReachR`。新しい値） | 1（固定） | `jump` 1.25・`cheer` 1.45 | SVG の `cheer` は腕の先を頭の輪郭の外に出している（`lumi-cheer.svg` の注記）。3D でも腕の先が頭の外に出る長さにした |
| `cheer` の腕の角度 | `±1.95` | `±2.27` | 同上（SVG の腕の傾き 50° に合わせた） |
| `jump` の腕の角度 | `±1.85` | `±2.2` | 前後の向きを直して腕が前に出た分、`±1.85` では腕が横に寝て見えた。`cheer`（`±2.27`）に近い角度まで上げ、跳ぶ間も腕を上げているのが読めるようにした（#184 の指摘で表に足した。値は実装のまま） |
| `cheer` の頭の傾き（試作の `tilt`） | `0.07` | なし（`headRoll` 0） | 試作の `tilt` は時刻の `sin` を掛けて首を左右に揺らす値で、書き出した静止画（時刻 0）では 0 になっていた。揺れは書き出す絵に要らないので、傾かない値にそろえた（見た目は試作の静止画と同じ。#184 の指摘で表に足した） |
| `cheer` の飾り | 両脇の光の点（`sparkTex` の光の輪） | SVG と同じ手の先の短い黄緑の線 6 本（`symbols.ts` の `cheer-lines`） | `character.md` の `cheer` の定め（手の先の短い線。`jump` のきらめきと区別する）に合わせる。光の点は小さく出すと汚れに見えた。この step では SVG の座標のまま重ねるので、3D の手の先から少し上に離れて見える。線を 3D の手の先に合わせて動かすのは M1-14（`cheer` を書き出し直す） |
| 静止画の枠 | 2.6 単位（シートと同じ 1.08 倍の枠）・カメラは枠の中心を見る | 2.4 単位（SVG と同じ 240 四方）・カメラは原点を見て、上下の幅を足の裏 y = 208 に合わせる | `character.md` の「静止画の枠は SVG と同じ」。試作は枠の中心を見ていたので、斜め上からの正射影で足の裏が 1px ほどずれていた |
| シートのコマ | 30 コマ / 秒で 0ms から 29 コマ | 15 コマ（区間の真ん中の時刻）、羽はコマごとに交互 | O14 と `learning-path-motion.md` の「コマ送り」 |
| 踏み切りでポーズを替える時間 | 90ms かけて `idle` → `jump` | 踏み切りは 60ms・着地は 90ms | 90ms だとコマ 3（真ん中の時刻 192.5ms）がまだ待機の顔になる。表の「コマ 3 からポーズが `jump`」に合わせる |
| WebP の品質 | 0.85（`toDataURL`） | 0.8（`toBlob`） | 240 四方は試作の 208 四方より面積が 1.33 倍で、0.85 では `cheer` が 12KB を超えた。0.85 と 0.8 を 2 倍に拡大して並べても違いは見えなかった |
| 試作だけの機能 | bloom・トゥーン・瞬き・待機の揺れ・描き続ける | 外す | 書き出す絵に要らない。待機の揺れは web の CSS（`animate-bob`）で付ける |

足の裏の位置は、SVG と重ねて確かめた（赤の線が y = 208。3D の足の一番下の画素は y = 211、SVG は 214 で、3px の差）。

![SVG と 3D の idle を重ねた](../../../relaunch/design/prototypes/3d/screenshots/character-3d/m1-13-foot-line.png)

## 設計方針

- **`packages/` に置き、`build` の script を持たない**：`pnpm-workspace.yaml` は `apps/*` と `packages/*` だけを持つので、`tools/` を作ると workspace と turbo の設定を足すことになる（D47 (2)）。turbo の `build` と CI の `pnpm --filter "./packages/*" build` は script の無い package を飛ばすので、書き出しは走らない。`test` は純粋な関数と書き出したファイルの検査だけで、ブラウザを起動しない。`package-boundary.test.ts` で「`build` が無い」「`test` が `vitest run`」を確かめ、後から誰かが `build` に書き出しをつなぐのを止める
- **依存は devDependencies だけ、`apps/web` に入れない**：アプリで WebGL を動かさない（O12）。`package-boundary.test.ts` で web の `package.json` に `three`・`@types/three`・`playwright`・`esbuild`・`@repo/character-3d` が無いことを確かめる。`playwright` の npm package は install でブラウザを落とさないので、CI の `pnpm install` は重くならない。書き出す人だけが `install-browser` で入れる
- **SwiftShader に固定し、版を固定する**：GPU で描くと機械や GPU のドライバで画素が変わり、書き出すたびにファイルが変わる。ソフトウェア描画なら同じ機械で 2 回流して同じバイト列になる（デザイナが確かめた）。`three`・`playwright`（Chromium の版が決まる）・`esbuild` は `^` を付けずに固定する。描画の名前に `SwiftShader` が無ければ止める
- **決定的な出力の作り方**：時刻・乱数・瞬き・揺れを描画に入れない（ポーズとコマの値だけで絵が決まる）。`deviceScaleFactor: 1`・`renderer.setPixelRatio(1)`・`preserveDrawingBuffer: true` にし、2D の canvas に写してから `toBlob` する。コマの表の JSON はキーの順を固定し、時刻は整数に丸める
- **別の機械では少し変わりうる**：SwiftShader は CPU の命令で丸めが変わることがあり、Intel と Apple silicon で同じバイト列になるとは確かめていない。そこで PR では変えたポーズだけを `--only` で書き出す（同じポーズを 2 つの PR で書き出さない約束とも合う）。[未決 2](#未決事項)
- **記号は SVG の座標で 2D に重ねる**：`cheer` の手の先の線のような記号は、3D の形ではなく、SVG の `d` をそのまま `Path2D` で描く（文字を使わない線の形。M1-14 の `?`・`z` も同じ仕組み）。SVG と同じ位置・太さになり、SVG を直すときに値を写すだけで済む
- **足の裏を原点に固定する**：正射影のカメラを原点に向け、上下の幅を `top = size + bottom`・`bottom = -0.32` にする。原点が必ず y = 208（シートは 87.7%）に来ることを `camera.test.ts` で確かめる（three の数学の部分は Node で動く）
- **コマの表は道具が書き、web は読むだけ**：コマの番号・時刻・枠は `buildJumpTable` が正で、`exported-files.test.ts` が「書き出した JSON = コードの表」を確かめる。表を変えて書き出し直し忘れると test が落ちる
- **大きさの上限を書き出しと test の両方で見る**：書き出しは超えたら終了コード 1、test はコミットしたファイルが上限以内かを見る。480px の上限（32KB）はロードマップに無いが、重くなりすぎたことに気付けるよう足した
- **見本のページは GPU で動かしてよい**：`preview` はモデルを回す・ジャンプを実時間で動かす確認用で、出力を作らない。書き出したシートを同じ時計で並べて流し、3D とシートの動きが同じかを見る（記号の重ねは静止画の書き出しだけで行い、見本のページでは出さない）

## 対応内容

### `packages/character-3d/package.json`（新規）

```json
{
  "name": "@repo/character-3d",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "export": "tsx scripts/export.ts",
    "install-browser": "playwright install chromium",
    "lint": "eslint 'src/**/*.ts' 'scripts/**/*.ts' 'test/**/*.ts' vitest.config.ts",
    "lint:fix": "eslint 'src/**/*.ts' 'scripts/**/*.ts' 'test/**/*.ts' vitest.config.ts --fix",
    "preview": "tsx scripts/preview.ts",
    "test": "vitest run",
    "test:ci": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@repo/eslint-config": "workspace:^",
    "@repo/typescript-config": "workspace:^",
    "@types/node": "^24.10.1",
    "@types/three": "0.186.0",
    "esbuild": "0.28.2",
    "eslint": "^9.39.1",
    "playwright": "1.60.0",
    "three": "0.186.1",
    "tsx": "^4.21.0",
    "typescript": "^5.9.3",
    "vitest": "^4.1.5"
  }
}
```

### `packages/character-3d/tsconfig.json`（新規）

ブラウザで動く `src/page/` と Node で動く `scripts/` を 1 つの tsconfig で見る。出力しない（`noEmit`）ので、`module` は esbuild と tsx に任せる `preserve`・`bundler` にする。`scripts/` と `vitest.config.ts` も最初から typecheck と lint の対象に入れる（D49 (11)(12)）。

```json
{
  "extends": "@repo/typescript-config/base.json",
  "compilerOptions": {
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "preserve",
    "moduleResolution": "bundler",
    "noEmit": true,
    "target": "ES2022",
    "types": ["node", "vitest/globals"]
  },
  "include": ["${configDir}/src/**/*", "${configDir}/scripts/**/*", "${configDir}/test/**/*", "${configDir}/vitest.config.ts"]
}
```

### `packages/character-3d/eslint.config.js`（新規）

```js
module.exports = require("@repo/eslint-config")
```

### `packages/character-3d/vitest.config.ts`（新規）

```typescript
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["test/**/*.test.ts"],
  },
})
```

### `packages/character-3d/README.md`（新規）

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
- ポーズの値を変えたら、変えたポーズを書き出し直し、`pnpm --filter @repo/character-3d test` で大きさの上限とコマの表を確かめる。ジャンプのシートは `idle` と `jump` から描くので、どちらかを変えたら `jump-sheet` も書き出す（`--only jump,jump-sheet`）。test は画像が古いままかを見ない
- 見本のページのポートは `CHARACTER_3D_PREVIEW_PORT` で変える（worktree ごとに別の値にする）。見本のページは GPU で描いてよく、出力を作らない
- 48px 以下で使う SVG（`apps/web/public/characters/lumi/*.svg`）は手で描いたもので、この道具は書かない。モデルの形や色を変えたら SVG も合わせて直す
````

### `packages/character-3d/src/frame.ts`（新規）

```typescript
export const SVG_FRAME_PX = 240
const SVG_FOOT_Y_PX = 208
const UNITS_PER_SVG_PX = 0.01

export type ExportFrame = {
  bottom: number
  size: number
}

export const STILL_FRAME: ExportFrame = {
  bottom: -(SVG_FRAME_PX - SVG_FOOT_Y_PX) * UNITS_PER_SVG_PX,
  size: SVG_FRAME_PX * UNITS_PER_SVG_PX,
}

/**
 * ジャンプで縦に伸びたコマでも触角の先が枠の上で切れないよう、静止画の枠より広げる
 */
export const SHEET_FRAME_SCALE = 1.0833

export const SHEET_FRAME: ExportFrame = {
  bottom: STILL_FRAME.bottom,
  size: Math.round(STILL_FRAME.size * SHEET_FRAME_SCALE * 1000) / 1000,
}

export const CAMERA_ANGLE = { pitch: 0.16, yaw: 0.14 } as const

export const calculateFootRatio = (frame: ExportFrame) => (frame.size + frame.bottom) / frame.size

export const forTesting = {
  SVG_FOOT_Y_PX,
}
```

### `packages/character-3d/src/camera.ts`（新規）

```typescript
import { OrthographicCamera } from "three"

import { CAMERA_ANGLE, type ExportFrame } from "./frame"

/**
 * 原点（足の裏）を見て、上下の幅を原点からの距離で決める。
 * 枠の中心を見ると、斜め上から見下ろす角度の分だけ足の裏の高さがずれるため
 */
export const createExportCamera = (frame: ExportFrame) => {
  const half = frame.size / 2
  const camera = new OrthographicCamera(-half, half, frame.size + frame.bottom, frame.bottom, 0.1, 50)
  const { pitch, yaw } = CAMERA_ANGLE
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * 10, Math.sin(pitch) * 10, Math.cos(yaw) * Math.cos(pitch) * 10)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  return camera
}
```

### `packages/character-3d/src/easing.ts`（新規）

```typescript
export type Easing = (x: number) => number

/**
 * CSS の `cubic-bezier()` と同じ曲線
 */
const createCubicBezier = (x1: number, y1: number, x2: number, y2: number): Easing => {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t
  return (x) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let lo = 0
    let hi = 1
    let t = x
    for (let i = 0; i < 48; i++) {
      const v = sampleX(t)
      if (Math.abs(v - x) < 1e-7) break
      if (v < x) lo = t
      else hi = t
      t = (lo + hi) / 2
    }
    return sampleY(t)
  }
}

export const EASINGS = {
  crouch: createCubicBezier(0.3, 0, 0.6, 1),
  inOut: createCubicBezier(0.42, 0, 0.58, 1),
  outSoft: createCubicBezier(0.2, 0.8, 0.2, 1),
} as const

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

const lerp = (a: number, b: number, k: number) => a + (b - a) * k

export const interpolateKeyframes = (p: number, frames: ReadonlyArray<readonly [number, readonly [number, number]]>, ease: Easing = EASINGS.inOut): [number, number] => {
  const first = frames[0]
  const last = frames[frames.length - 1]
  if (p <= first[0]) return [first[1][0], first[1][1]]
  for (let i = 1; i < frames.length; i++) {
    const [p1, v1] = frames[i]
    const [p0, v0] = frames[i - 1]
    if (p <= p1) {
      const k = ease((p - p0) / (p1 - p0))
      return [lerp(v0[0], v1[0], k), lerp(v0[1], v1[1], k)]
    }
  }
  return [last[1][0], last[1][1]]
}
```

### `packages/character-3d/src/poses.ts`（新規）

M1-14 で `LumiEyes`・`LumiMouth`・`LumiProp` の値と、`antennaDroop`・`lantern` のキーとポーズを足す。

```typescript
export type LumiEyes = "happy" | "open"
export type LumiMouth = "open" | "smile"
export type LumiProp = "cheer-lines"

export type LumiPoseValues = {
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
  mouth: LumiMouth
  props: readonly LumiProp[]
  tuck: number
  wing: number
}

const BASE: LumiPoseValues = {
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
  mouth: "smile",
  props: [],
  tuck: 0,
  wing: 0,
}

export const LUMI_POSES = {
  cheer: { ...BASE, armFwdL: -0.15, armFwdR: -0.15, armL: -2.27, armR: 2.27, armReachL: 1.45, armReachR: 1.45, eyes: "happy", glow: 1.6, mouth: "open", props: ["cheer-lines"], wing: 0.7 },
  idle: BASE,
  jump: { ...BASE, armFwdL: -0.15, armFwdR: -0.15, armL: -2.2, armR: 2.2, armReachL: 1.25, armReachR: 1.25, eyes: "happy", glow: 1.4, mouth: "open", tuck: 1, wing: 1 },
} as const satisfies Record<string, LumiPoseValues>

export type LumiPoseName = keyof typeof LUMI_POSES

export const mixLumiPoses = (from: LumiPoseValues, to: LumiPoseValues, k: number): LumiPoseValues => {
  /**
   * 目・口・小物は間の形が無いので、半分を過ぎたら to に替える
   */
  const picked = k >= 0.5 ? to : from
  const mix = (a: number, b: number) => a + (b - a) * k
  return {
    ...picked,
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
```

### `packages/character-3d/src/jump-frames.ts`（新規）

```typescript
import { clamp01, EASINGS, interpolateKeyframes } from "./easing"
import { LUMI_POSES, type LumiPoseValues, mixLumiPoses } from "./poses"

const JUMP_PHASES = [
  { durationMs: 160, frameCount: 3, name: "crouch" },
  { durationMs: 520, frameCount: 8, name: "fly" },
  { durationMs: 280, frameCount: 4, name: "land" },
] as const

export type JumpPhaseName = (typeof JUMP_PHASES)[number]["name"]

export type JumpFrame = {
  durationMs: number
  index: number
  phase: JumpPhaseName
  sampleMs: number
  startMs: number
}

const [CROUCH_PHASE, FLY_PHASE] = JUMP_PHASES
export const JUMP_TAKEOFF_FRAME = CROUCH_PHASE.frameCount
export const JUMP_LANDING_FRAME = CROUCH_PHASE.frameCount + FLY_PHASE.frameCount
export const JUMP_DURATION_MS = JUMP_PHASES.reduce((sum, phase) => sum + phase.durationMs, 0)

/**
 * 踏み切りで 90ms かけて混ぜると、コマ 3 を描く時刻（192.5ms）でまだ待機の顔になるので短くする
 */
const POSE_BLEND_MS = { land: 90, takeoff: 60 } as const
const WING_FLAP = 0.38

export const buildJumpFrames = (): JumpFrame[] => {
  const frames: JumpFrame[] = []
  let phaseStartMs = 0
  for (const phase of JUMP_PHASES) {
    const stepMs = phase.durationMs / phase.frameCount
    for (let i = 0; i < phase.frameCount; i++) {
      const startMs = phaseStartMs + stepMs * i
      frames.push({ durationMs: stepMs, index: frames.length, phase: phase.name, sampleMs: startMs + stepMs / 2, startMs })
    }
    phaseStartMs += phase.durationMs
  }
  return frames
}

export type LumiFrameState = {
  pose: LumiPoseValues
  squash: readonly [number, number]
  wingFlap: number
}

export const resolveJumpFrameState = (frame: JumpFrame): LumiFrameState => {
  const [crouch, fly, land] = JUMP_PHASES
  const e = frame.sampleMs
  if (frame.phase === "crouch") {
    const k = EASINGS.crouch(e / crouch.durationMs)
    return { pose: LUMI_POSES.idle, squash: [1 + 0.12 * k, 1 - 0.16 * k], wingFlap: 0 }
  }
  if (frame.phase === "fly") {
    const p = (e - crouch.durationMs) / fly.durationMs
    return {
      pose: mixLumiPoses(LUMI_POSES.idle, LUMI_POSES.jump, clamp01((e - crouch.durationMs) / POSE_BLEND_MS.takeoff)),
      squash: interpolateKeyframes(p, [[0, [1.12, 0.84]], [0.25, [0.92, 1.1]], [0.6, [1, 1]], [1, [0.96, 1.05]]]),
      /**
       * 15 コマ / 秒で連続の羽ばたきを時刻で拾うと上げ下げが揃わないので、コマごとに交互にする
       */
      wingFlap: (frame.index - JUMP_TAKEOFF_FRAME) % 2 === 0 ? WING_FLAP : -WING_FLAP,
    }
  }
  const landedMs = e - crouch.durationMs - fly.durationMs
  return {
    pose: mixLumiPoses(LUMI_POSES.jump, LUMI_POSES.idle, clamp01(landedMs / POSE_BLEND_MS.land)),
    squash: interpolateKeyframes(landedMs / land.durationMs, [[0, [0.96, 1.05]], [0.25, [1.12, 0.86]], [0.62, [0.98, 1.04]], [1, [1, 1]]], EASINGS.outSoft),
    wingFlap: 0,
  }
}
```

### `packages/character-3d/src/symbols.ts`（新規）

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
 * 座標は SVG と同じ 240 四方。SVG を直したときに `d` をそのまま写せるよう、3D の形にせず SVG の線の形で持つ
 */
export const LUMI_SYMBOLS: Partial<Record<LumiProp, readonly SymbolPath[]>> = {
  "cheer-lines": [
    { d: "M34 124 l-9 -2", stroke: "#e3f887", width: 3 },
    { d: "M38 112 l-7 -7", stroke: "#e3f887", width: 3 },
    { d: "M48 104 l-2 -9", stroke: "#e3f887", width: 3 },
    { d: "M206 120 l9 -2", stroke: "#e3f887", width: 3 },
    { d: "M202 108 l7 -7", stroke: "#e3f887", width: 3 },
    { d: "M192 100 l2 -9", stroke: "#e3f887", width: 3 },
  ],
}
```

### `packages/character-3d/src/targets.ts`（新規）

```typescript
import type { LumiPoseName } from "./poses"

/**
 * 0.85 では `cheer` の 240px が 12KB を超えた。0.8 と並べて 2 倍に拡大しても違いは見えなかった
 */
export const WEBP_QUALITY = 0.8
const STILL_SIZES_PX = [240, 480] as const
export const SHEET_FRAME_PX = 208

export const LUMI_OUTPUT_DIR = "apps/web/public/characters/lumi"

const STILL_POSES: readonly LumiPoseName[] = ["cheer", "idle", "jump"]

const MAX_BYTES = {
  sheet: 130 * 1024,
  still240: 12 * 1024,
  still480: 32 * 1024,
} as const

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
  maxBytes: sizePx === 240 ? MAX_BYTES.still240 : MAX_BYTES.still480,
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
```

### `packages/character-3d/src/jump-table.ts`（新規）

```typescript
import { calculateFootRatio, SHEET_FRAME, SHEET_FRAME_SCALE } from "./frame"
import { buildJumpFrames, JUMP_DURATION_MS, JUMP_LANDING_FRAME, JUMP_TAKEOFF_FRAME, type JumpPhaseName } from "./jump-frames"
import { JUMP_SHEET_NAME, SHEET_FRAME_PX } from "./targets"

export type JumpTable = {
  durationMs: number
  footRatio: number
  frameCount: number
  framePx: number
  frameScale: number
  frames: { index: number, phase: JumpPhaseName, startMs: number }[]
  landingFrame: number
  sheet: string
  takeoffFrame: number
}

export const buildJumpTable = (): JumpTable => {
  const frames = buildJumpFrames()
  return {
    durationMs: JUMP_DURATION_MS,
    footRatio: Math.round(calculateFootRatio(SHEET_FRAME) * 1000) / 1000,
    frameCount: frames.length,
    framePx: SHEET_FRAME_PX,
    frameScale: SHEET_FRAME_SCALE,
    frames: frames.map((frame) => ({ index: frame.index, phase: frame.phase, startMs: Math.round(frame.startMs) })),
    landingFrame: JUMP_LANDING_FRAME,
    sheet: JUMP_SHEET_NAME,
    takeoffFrame: JUMP_TAKEOFF_FRAME,
  }
}
```

### `packages/character-3d/src/model/palette.ts`（新規）

```typescript
export const LUMI_COLORS = {
  belly: 0xf3f3ff,
  body: 0x7d81ea,
  cheek: 0xff8fb0,
  dark: 0x37348e,
  head: 0x8b8ff3,
  lantern: 0xd6f06a,
  lanternEmissive: 0xcbe954,
  limb: 0x7276e2,
  line: 0x1d1a45,
  mouth: 0x2a1238,
  primary: 0xcbe954,
  primaryBright: 0xe3f887,
  rim: 0xc9ccff,
  sheen: 0xd9dcff,
  stripe: 0x7f9f16,
  tongue: 0xff7fa3,
  wing: 0xeef0ff,
} as const
```

### `packages/character-3d/src/model/materials.ts`（新規）

`onBeforeCompile` の GLSL は試作の `makeSoft` と同じ（お腹の塗り分け・縁の光・明かりの側の照り返し）。置き換える目印（`#include <color_fragment>` など）が無ければ止める（three の版で目印の名前が変わると、置き換えが何もせずに絵だけが変わるため）。

```typescript
import * as THREE from "three"

import { LUMI_COLORS } from "./palette"

export type GlowUniforms = {
  amount: { value: number }
  direction: { value: THREE.Vector3 }
}

type BellyPatch = {
  color: number
  direction: THREE.Vector3
  edge: number
}

export const createRadialTexture = (stops: ReadonlyArray<readonly [number, string]>, size = 128) => {
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const g = canvas.getContext("2d")
  if (!g) throw new Error("2d context is not available")
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color))
  g.fillStyle = gradient
  g.fillRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/**
 * three の版で目印の名前が変わると、置き換えが何もせずに絵だけが変わるので、目印が無ければ止める
 */
const replaceShaderChunks = (source: string, replacements: ReadonlyArray<readonly [string, string]>) => replacements.reduce((out, [chunk, replacement]) => {
  if (!out.includes(chunk)) throw new Error(`シェーダーに ${chunk} が無い`)
  return out.replace(chunk, replacement)
}, source)

/**
 * 標準の質感に、お腹の塗り分け（`patch` の向きの側だけ色を替える）・縁の光・提灯の側の照り返し（`glow`）をシェーダーで足す
 */
export const createSoftMaterial = (color: number, glow: GlowUniforms, { clearcoat = 0.5, patch, rim = 0.28, roughness = 0.45 }: { clearcoat?: number, patch?: BellyPatch, rim?: number, roughness?: number } = {}) => {
  const material = new THREE.MeshPhysicalMaterial({
    clearcoat,
    clearcoatRoughness: 0.3,
    color,
    metalness: 0,
    roughness,
    sheen: 0.5,
    sheenColor: new THREE.Color(LUMI_COLORS.sheen),
    sheenRoughness: 0.6,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPatchDir = { value: patch ? patch.direction.clone().normalize() : new THREE.Vector3(0, 0, 1) }
    shader.uniforms.uPatchColor = { value: new THREE.Color(patch ? patch.color : 0xffffff) }
    shader.uniforms.uPatchAmt = { value: patch ? 1 : 0 }
    shader.uniforms.uPatchEdge = { value: new THREE.Vector2(patch ? patch.edge : 0.8, patch ? patch.edge + 0.05 : 0.85) }
    shader.uniforms.uRimColor = { value: new THREE.Color(LUMI_COLORS.rim) }
    shader.uniforms.uRim = { value: rim }
    shader.uniforms.uGlowDir = glow.direction
    shader.uniforms.uGlowColor = { value: new THREE.Color(LUMI_COLORS.primaryBright) }
    shader.uniforms.uGlow = glow.amount
    shader.vertexShader = replaceShaderChunks(shader.vertexShader, [
      ["#include <common>", "#include <common>\nvarying vec3 vLocalPos;"],
      ["#include <begin_vertex>", "#include <begin_vertex>\nvLocalPos = position;"],
    ])
    shader.fragmentShader = replaceShaderChunks(shader.fragmentShader, [
      ["#include <common>", `#include <common>
varying vec3 vLocalPos;
uniform vec3 uPatchDir; uniform vec3 uPatchColor; uniform float uPatchAmt; uniform vec2 uPatchEdge;
uniform vec3 uRimColor; uniform float uRim; uniform vec3 uGlowDir; uniform vec3 uGlowColor; uniform float uGlow;`],
      ["#include <color_fragment>", `#include <color_fragment>
float patchM = uPatchAmt * smoothstep(uPatchEdge.x, uPatchEdge.y, dot(normalize(vLocalPos), uPatchDir));
diffuseColor.rgb = mix(diffuseColor.rgb, uPatchColor, patchM);`],
      ["#include <emissivemap_fragment>", `#include <emissivemap_fragment>
float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.2);
totalEmissiveRadiance += uRimColor * fres * uRim;
totalEmissiveRadiance += uGlowColor * pow(fres, 0.7) * uGlow * smoothstep(0.05, 0.75, dot(normal, uGlowDir));`],
    ])
  }
  return material
}

/**
 * 正面から見る所ほど透かし、縁を濃くして薄い膜に見せる
 */
export const createWingMaterial = () => {
  const material = new THREE.MeshPhysicalMaterial({ clearcoat: 1, color: LUMI_COLORS.wing, depthWrite: false, opacity: 1, roughness: 0.15, side: THREE.DoubleSide, transparent: true })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = replaceShaderChunks(shader.fragmentShader, [
      ["#include <opaque_fragment>", `float wingF = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.4);
diffuseColor.a *= mix(0.32, 0.9, wingF);
#include <opaque_fragment>`],
    ])
  }
  return material
}
```

### `packages/character-3d/src/model/lumi.ts`（新規）

原点は足の裏、1 単位 = SVG の 100px。部品の寸法と位置は試作の `createLumi` と同じ。

```typescript
import * as THREE from "three"

import type { LumiPoseValues } from "../poses"

import { createRadialTexture, createSoftMaterial, createWingMaterial, type GlowUniforms } from "./materials"
import { LUMI_COLORS as C } from "./palette"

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
  const pupils = ([-1, 1] as const).map((side) => {
    const eye = new THREE.Group()
    eye.position.set(side * 0.225, -0.04, 0.445)
    eye.rotation.set(0.04, side * 0.27, 0)
    eye.add(createEllipsoid(M.eye, 0.15, 0.18, 0.075))
    const pupil = new THREE.Group()
    eye.add(pupil)
    pupil.add(createEllipsoid(M.pupil, 0.106, 0.132, 0.06, 0.02, -0.03, 0.035))
    pupil.add(createEllipsoid(M.shine, 0.045, 0.045, 0.02, -0.022, 0.034, 0.095))
    pupil.add(createEllipsoid(M.shine, 0.02, 0.02, 0.01, 0.048, -0.09, 0.09))
    eyesOpen.add(eye)
    return pupil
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

  for (const side of [-1, 1] as const) {
    const group = new THREE.Group()
    group.position.set(side * 0.17, 0.44, 0.03)
    head.add(group)
    const points = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.025, 0.17, 0.02), new THREE.Vector3(side * 0.1, 0.31, 0.04), new THREE.Vector3(side * 0.24, 0.38, 0.05)]
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.023, 8, false), M.dark))
    group.add(createEllipsoid(M.tip, 0.066, 0.066, 0.066, points[3].x, points[3].y, points[3].z))
    const halo = createHalo(0.38, 0.6)
    halo.position.copy(points[3])
    group.add(halo)
  }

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
    eyesOpen.visible = pose.eyes === "open"
    eyesHappy.visible = pose.eyes === "happy"
    pupils.forEach((pupil) => pupil.position.set(pose.gazeX, pose.gazeY, 0))
    smile.visible = pose.mouth === "smile"
    mouthOpen.visible = pose.mouth === "open"
    neck.rotation.set(-pose.headPitch, 0, pose.headRoll)
    M.lantern.emissiveIntensity = pose.glow
    lanternLight.intensity = 0.35 * pose.glow
    lanternHalo.material.opacity = Math.min(0.75, 0.42 * pose.glow)
    lanternHalo.scale.setScalar(1.15 * (0.9 + 0.1 * pose.glow))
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

### `packages/character-3d/src/page/stage.ts`（新規）

```typescript
import * as THREE from "three"

const createEnvironmentScene = () => {
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    fragmentShader: `varying vec3 vDir;
void main() {
  float h = normalize(vDir).y;
  vec3 top = vec3(0.85, 0.87, 1.0);
  vec3 mid = vec3(0.22, 0.22, 0.42);
  vec3 bot = vec3(0.03, 0.03, 0.07);
  vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.9, h)) : mix(mid, bot, smoothstep(0.0, 0.5, -h));
  gl_FragColor = vec4(c, 1.0);
}`,
    side: THREE.BackSide,
    vertexShader: `varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  })))
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.4) }))
  panel.position.set(-5, 6, 5)
  panel.lookAt(0, 0, 0)
  scene.add(panel)
  return scene
}

export const createStage = (canvas: HTMLCanvasElement) => {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, canvas, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.setClearColor(0x000000, 0)
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(createEnvironmentScene(), 0.04).texture
  scene.environmentIntensity = 0.6
  pmrem.dispose()
  scene.add(new THREE.HemisphereLight(0xdfe1ff, 0x262650, 1.25))
  const key = new THREE.DirectionalLight(0xfff8f0, 2.3)
  key.position.set(-3, 5, 4)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0x9ca1f8, 0.5)
  fill.position.set(4, 1.5, 2)
  scene.add(fill)
  return { renderer, scene }
}

export const readRendererName = (renderer: THREE.WebGLRenderer) => {
  const gl = renderer.getContext()
  const info = gl.getExtension("WEBGL_debug_renderer_info")
  return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
}
```

### `packages/character-3d/src/page/draw-symbols.ts`（新規）

```typescript
import { SVG_FRAME_PX } from "../frame"
import type { LumiPoseValues } from "../poses"
import { LUMI_SYMBOLS } from "../symbols"

export const drawSymbols = (g: CanvasRenderingContext2D, pose: LumiPoseValues, sizePx: number) => {
  g.save()
  g.scale(sizePx / SVG_FRAME_PX, sizePx / SVG_FRAME_PX)
  g.lineCap = "round"
  g.lineJoin = "round"
  for (const prop of pose.props) {
    for (const symbol of LUMI_SYMBOLS[prop] ?? []) {
      const path = new Path2D(symbol.d)
      g.globalAlpha = symbol.opacity ?? 1
      if (symbol.fill) {
        g.fillStyle = symbol.fill
        g.fill(path)
      }
      if (symbol.stroke) {
        g.strokeStyle = symbol.stroke
        g.lineWidth = symbol.width ?? 1
        g.stroke(path)
      }
    }
  }
  g.restore()
}
```

### `packages/character-3d/src/page/export-page.ts`（新規）

```typescript
import { createExportCamera } from "../camera"
import { SHEET_FRAME, STILL_FRAME } from "../frame"
import { buildJumpFrames, resolveJumpFrameState } from "../jump-frames"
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
const stillCamera = createExportCamera(STILL_FRAME)
const sheetCamera = createExportCamera(SHEET_FRAME)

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
  renderer.setSize(framePx, framePx, false)
  for (const frame of frames) {
    const state = resolveJumpFrameState(frame)
    lumi.apply({ camera: sheetCamera, pose: state.pose, squash: state.squash, wingFlap: state.wingFlap })
    renderer.render(scene, sheetCamera)
    g.drawImage(canvas, frame.index * framePx, 0)
  }
  return { base64: await encodeWebp(out, quality), opaqueBottomPx: measureOpaqueBottom(g, framePx, framePx) }
}

window.lumiExporter = {
  exportJumpSheet,
  exportStill,
  readRendererName: () => readRendererName(renderer),
}
```

### `packages/character-3d/src/page/preview-page.ts`（新規）

```typescript
import { createExportCamera } from "../camera"
import { STILL_FRAME } from "../frame"
import { buildJumpFrames, JUMP_DURATION_MS, resolveJumpFrameState } from "../jump-frames"
import type { JumpTable } from "../jump-table"
import { createLumi } from "../model/lumi"
import { LUMI_POSES, type LumiPoseName, type LumiPoseValues } from "../poses"
import { JUMP_TABLE_FILE } from "../targets"

import { createStage } from "./stage"

const VIEW_PX = 360
const SPIN_PERIOD_MS = 6000

const startPreview = async () => {
  const canvas = document.querySelector<HTMLCanvasElement>("#model")
  const select = document.querySelector<HTMLSelectElement>("#pose")
  const spinToggle = document.querySelector<HTMLInputElement>("#spin")
  const jumpButton = document.querySelector<HTMLButtonElement>("#jump")
  const sprite = document.querySelector<HTMLDivElement>("#sprite")
  if (!canvas || !select || !spinToggle || !jumpButton || !sprite) throw new Error("preview の要素が足りない")
  const { renderer, scene } = createStage(canvas)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(VIEW_PX, VIEW_PX)
  const lumi = createLumi()
  scene.add(lumi.root)
  const camera = createExportCamera(STILL_FRAME)
  for (const name of Object.keys(LUMI_POSES)) select.add(new Option(name, name, false, name === "idle"))
  const table = await fetch(`/characters/lumi/${JUMP_TABLE_FILE}`).then(async (res) => res.json() as Promise<JumpTable>)
  sprite.style.backgroundImage = `url(/characters/lumi/motion/${table.sheet})`
  sprite.style.backgroundSize = `${table.frameCount * 100}% 100%`
  const frames = buildJumpFrames()
  let jumpStartedAt: number | null = null
  jumpButton.addEventListener("click", () => {
    jumpStartedAt = performance.now()
  })
  const resolveSpinningPose = (pose: LumiPoseValues, now: number): LumiPoseValues => (spinToggle.checked ? { ...pose, bodyYaw: ((now % SPIN_PERIOD_MS) / SPIN_PERIOD_MS) * Math.PI * 2 } : pose)
  const draw = (now: number) => {
    const elapsed = jumpStartedAt === null ? null : now - jumpStartedAt
    if (elapsed !== null && elapsed < JUMP_DURATION_MS) {
      const frame = [...frames].reverse().find((f) => f.startMs <= elapsed) ?? frames[0]
      const state = resolveJumpFrameState(frame)
      lumi.apply({ camera, pose: resolveSpinningPose(state.pose, now), squash: state.squash, wingFlap: state.wingFlap })
      sprite.style.backgroundPosition = `${(frame.index / (table.frameCount - 1)) * 100}% 0`
    } else {
      lumi.apply({ camera, pose: resolveSpinningPose(LUMI_POSES[select.value as LumiPoseName], now), squash: [1, 1], wingFlap: 0 })
      sprite.style.backgroundPosition = "0 0"
    }
    renderer.render(scene, camera)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}

startPreview().catch((error: unknown) => console.error(error))
```

### `packages/character-3d/scripts/bundle-page.ts`（新規）

```typescript
import path from "node:path"

import { build } from "esbuild"

export const bundlePage = async (entry: "export-page" | "preview-page") => {
  const result = await build({
    bundle: true,
    entryPoints: [path.resolve(__dirname, `../src/page/${entry}.ts`)],
    format: "iife",
    minify: true,
    platform: "browser",
    target: "chrome120",
    write: false,
  })
  return result.outputFiles[0].text
}

export const buildHtml = (script: string, body = "") => `<!doctype html><html lang="ja"><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>character-3d</title></head><body>${body}<script>${script.replace(/<\/script/gi, "<\\/script")}</script></body></html>`
```

### `packages/character-3d/scripts/export.ts`（新規）

```typescript
/* eslint-disable no-console */
import { createHash } from "node:crypto"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { parseArgs } from "node:util"

import { chromium, type Page } from "playwright"

import { buildJumpTable } from "../src/jump-table"
import type { EncodedImage } from "../src/page/export-page"
import { buildExportTargets, type ExportTarget, JUMP_TABLE_FILE, LUMI_OUTPUT_DIR, WEBP_QUALITY } from "../src/targets"

import { buildHtml, bundlePage } from "./bundle-page"

/**
 * GPU で描くと機械やドライバで画素が変わり、書き出すたびにファイルが変わるので、ソフトウェア描画に固定する
 */
const SWIFTSHADER_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]

const outputDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR)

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
      results.push({ bytes: buffer.length, file: target.file, maxBytes: target.maxBytes, opaqueBottomPx, sha256: createHash("sha256").update(buffer).digest("hex").slice(0, 12) })
    }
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

### `packages/character-3d/scripts/preview.ts`（新規）

ポートは `CHARACTER_3D_PREVIEW_PORT`（既定 3990）。worktree ごとに変える（手引きの「dev サーバのポートと DB の分け方」と重ならない値にする）。

```typescript
/* eslint-disable no-console */
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import path from "node:path"

import { LUMI_OUTPUT_DIR } from "../src/targets"

import { buildHtml, bundlePage } from "./bundle-page"

const CONTENT_TYPES: Record<string, string | undefined> = {
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
}

const PORT = Number(process.env.CHARACTER_3D_PREVIEW_PORT ?? 3990)
const charactersDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR, "..")

const BODY = `<style>
body { background: #161728; color: #c8cae0; font: 14px system-ui; margin: 24px; }
.row { align-items: flex-end; display: flex; gap: 24px; }
#sprite { background-repeat: no-repeat; height: 195px; width: 195px; }
</style>
<div class="row"><canvas id="model"></canvas><div id="sprite" title="書き出したシート"></div></div>
<p><select id="pose"></select> <label><input id="spin" type="checkbox"> 回す</label> <button id="jump" type="button">ジャンプ（3D と書き出したシート）</button></p>`

const main = async () => {
  const html = buildHtml(await bundlePage("preview-page"), BODY)
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost")
    if (url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
      return
    }
    const file = path.resolve(charactersDir, `.${url.pathname.replace(/^\/characters/, "")}`)
    if (!url.pathname.startsWith("/characters/") || !file.startsWith(`${charactersDir}${path.sep}`)) {
      res.writeHead(404).end()
      return
    }
    const contentType = CONTENT_TYPES[path.extname(file)]
    if (!contentType) {
      res.writeHead(404).end()
      return
    }
    readFile(file).then((body) => {
      res.writeHead(200, { "content-type": contentType }).end(body)
    }, () => res.writeHead(404).end())
  })
  server.listen(PORT, "127.0.0.1", () => console.log(`http://127.0.0.1:${PORT}/`))
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
```

### `packages/character-3d/test/jump-frames.test.ts`（新規）

```typescript
import { buildJumpFrames, JUMP_DURATION_MS, JUMP_LANDING_FRAME, JUMP_TAKEOFF_FRAME, resolveJumpFrameState } from "../src/jump-frames"

describe("buildJumpFrames", () => {
  const frames = buildJumpFrames()

  describe("正常系", () => {
    it("15 コマで、960ms で終わる", () => {
      expect(frames).toHaveLength(15)
      expect(JUMP_DURATION_MS).toBe(960)
      const last = frames[frames.length - 1]
      expect(last.startMs + last.durationMs).toBeCloseTo(960)
    })

    it("踏み切りがコマ 3 の始まり（160ms）、着地がコマ 11 の始まり（680ms）", () => {
      expect(JUMP_TAKEOFF_FRAME).toBe(3)
      expect(JUMP_LANDING_FRAME).toBe(11)
      expect(frames[JUMP_TAKEOFF_FRAME].startMs).toBe(160)
      expect(frames[JUMP_LANDING_FRAME].startMs).toBe(680)
    })

    it("始まりの時刻が学習パスの演出の表と一致する", () => {
      expect(frames.map((frame) => Math.round(frame.startMs))).toEqual([0, 53, 107, 160, 225, 290, 355, 420, 485, 550, 615, 680, 750, 820, 890])
    })

    it("各コマを区間の真ん中の時刻で描く", () => {
      frames.forEach((frame) => expect(frame.sampleMs).toBeCloseTo(frame.startMs + frame.durationMs / 2))
    })
  })
})

describe("resolveJumpFrameState", () => {
  const frames = buildJumpFrames()
  const states = frames.map(resolveJumpFrameState)

  describe("正常系", () => {
    it("ためのコマは待機の顔でつぶれる", () => {
      states.slice(0, JUMP_TAKEOFF_FRAME).forEach((state) => {
        expect(state.pose.eyes).toBe("open")
        expect(state.squash[1]).toBeLessThan(1)
      })
    })

    it("踏み切りのコマからジャンプの顔になる", () => {
      expect(states[JUMP_TAKEOFF_FRAME].pose.eyes).toBe("happy")
    })

    it("飛んでいる間は羽を交互に上げ下げする", () => {
      const flaps = states.slice(JUMP_TAKEOFF_FRAME, JUMP_LANDING_FRAME).map((state) => Math.sign(state.wingFlap))
      expect(flaps).toEqual([1, -1, 1, -1, 1, -1, 1, -1])
    })

    it("着地のコマはまだジャンプの顔で、その後は待機に戻る", () => {
      expect(states[JUMP_LANDING_FRAME].pose.eyes).toBe("happy")
      states.slice(JUMP_LANDING_FRAME + 1).forEach((state) => expect(state.pose.eyes).toBe("open"))
      expect(states[states.length - 1].squash[0]).toBeCloseTo(1, 1)
    })
  })
})
```

### `packages/character-3d/test/camera.test.ts`（新規）

```typescript
import { Vector3 } from "three"

import { createExportCamera } from "../src/camera"
import { calculateFootRatio, forTesting, SHEET_FRAME, STILL_FRAME, SVG_FRAME_PX } from "../src/frame"

const { SVG_FOOT_Y_PX } = forTesting

const projectToPixelY = (camera: ReturnType<typeof createExportCamera>, point: Vector3, sizePx: number) => ((1 - point.clone().project(camera).y) / 2) * sizePx

describe("createExportCamera", () => {
  describe("正常系", () => {
    it("静止画の枠では足の裏（原点）が SVG と同じ y = 208 に来る", () => {
      const camera = createExportCamera(STILL_FRAME)
      expect(projectToPixelY(camera, new Vector3(0, 0, 0), SVG_FRAME_PX)).toBeCloseTo(SVG_FOOT_Y_PX, 3)
    })

    it("ジャンプのコマの枠では足の裏が上から 87.7%", () => {
      const camera = createExportCamera(SHEET_FRAME)
      expect(projectToPixelY(camera, new Vector3(0, 0, 0), 1)).toBeCloseTo(0.877, 3)
      expect(calculateFootRatio(SHEET_FRAME)).toBeCloseTo(0.877, 3)
    })

    it("ジャンプのコマの枠は静止画の枠の 1.0833 倍", () => {
      expect(SHEET_FRAME.size / STILL_FRAME.size).toBeCloseTo(1.0833, 3)
    })
  })
})
```

### `packages/character-3d/test/targets.test.ts`（新規）

```typescript
import { buildExportTargets } from "../src/targets"

describe("buildExportTargets", () => {
  describe("正常系", () => {
    it("引数なしでは全部のポーズの 240px・480px とジャンプのシートを書き出す", () => {
      expect(buildExportTargets().map((target) => target.file)).toEqual([
        "lumi-cheer-240.webp",
        "lumi-cheer-480.webp",
        "lumi-idle-240.webp",
        "lumi-idle-480.webp",
        "lumi-jump-240.webp",
        "lumi-jump-480.webp",
        "motion/lumi-jump-sheet.webp",
      ])
    })

    it("--only で指定したポーズだけを書き出す", () => {
      expect(buildExportTargets(["idle"]).map((target) => target.file)).toEqual(["lumi-idle-240.webp", "lumi-idle-480.webp"])
      expect(buildExportTargets(["jump-sheet"]).map((target) => target.file)).toEqual(["motion/lumi-jump-sheet.webp"])
    })

    it("240px の静止画は 12KB、480px は 32KB、シートは 130KB を上限にする", () => {
      const targets = buildExportTargets()
      expect(targets.find((target) => target.file === "lumi-idle-240.webp")?.maxBytes).toBe(12 * 1024)
      expect(targets.find((target) => target.file === "lumi-idle-480.webp")?.maxBytes).toBe(32 * 1024)
      expect(targets.find((target) => target.file === "motion/lumi-jump-sheet.webp")?.maxBytes).toBe(130 * 1024)
    })
  })

  describe("異常系", () => {
    it("--only に書き出し先に無い名前があれば止める", () => {
      expect(() => buildExportTargets(["idle", "idel"])).toThrow()
    })
  })
})
```

### `packages/character-3d/test/exported-files.test.ts`（新規）

```typescript
import { readFileSync, statSync } from "node:fs"
import path from "node:path"

import { buildJumpTable } from "../src/jump-table"
import { buildExportTargets, JUMP_TABLE_FILE, LUMI_OUTPUT_DIR } from "../src/targets"

const outputDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR)

describe("リポジトリに入れた書き出しのファイル", () => {
  describe("正常系", () => {
    it.each(buildExportTargets())("$file があり、上限を超えない", (target) => {
      const { size } = statSync(path.join(outputDir, target.file))
      expect(size).toBeGreaterThan(0)
      expect(size).toBeLessThanOrEqual(target.maxBytes)
    })

    it("コマの表がコードの表と一致する（書き出し直し忘れを止める）", () => {
      const written = JSON.parse(readFileSync(path.join(outputDir, JUMP_TABLE_FILE), "utf8"))
      expect(written).toEqual(buildJumpTable())
    })
  })
})
```

### `packages/character-3d/test/package-boundary.test.ts`（新規）

```typescript
import { readFileSync } from "node:fs"
import path from "node:path"

const readPackageJson = (dir: string) => JSON.parse(readFileSync(path.resolve(__dirname, dir, "package.json"), "utf8")) as { dependencies?: Record<string, string>, devDependencies?: Record<string, string>, scripts?: Record<string, string> }

describe("書き出しの道具の境界", () => {
  describe("正常系", () => {
    it("build の script を持たない（turbo の build で書き出しが走らない）", () => {
      const pkg = readPackageJson("..")
      expect(pkg.scripts?.build).toBeUndefined()
      expect(pkg.scripts?.test).toBe("vitest run")
    })

    it("web の依存に three・playwright・esbuild・この package が無い", () => {
      const web = readPackageJson("../../../apps/web")
      const names = Object.keys({ ...web.dependencies, ...web.devDependencies })
      expect(names).not.toContain("three")
      expect(names).not.toContain("@types/three")
      expect(names).not.toContain("playwright")
      expect(names).not.toContain("esbuild")
      expect(names).not.toContain("@repo/character-3d")
    })
  })
})
```

### `.github/workflows/test.yml`・`scripts/ci/turbo-scope.test.sh`

CI の test は、`turbo-scope.sh` が影響範囲（`--filter=...[base]`）だけを流す。`apps/web/public/characters/` だけを変えた web の PR では影響範囲に `@repo/character-3d` が入らず、書き出したファイルを見る `exported-files.test.ts` が流れないので、そのパスを test:ci の全部を流すパスに足す。`turbo-scope.test.sh` に、そのパスでは全部を流し、web の画面のコードでは影響範囲のままであることのケースを足す。

```yaml
      - name: Run tests
        run: scripts/ci/turbo-scope.sh test:ci 'docker-compose\.yaml' 'infra/' 'apps/web/public/characters/'
```

### `turbo.json`

`@repo/character-3d#test` の inputs に、package の外で test が読むファイル（web の `package.json` と書き出したファイル）を足す。足さないと、package を変えずに web に `three` を足したときや、書き出したファイルだけを手で変えたときに、手元の `pnpm test` が turbo のキャッシュを返して `package-boundary.test.ts`・`exported-files.test.ts` を流さない（CI の `test:ci` はキャッシュしない。影響範囲の絞り込みで流れないことは上の `test.yml` で扱う）。`@repo/data-warehouse#test` と同じ形。

```json
"@repo/character-3d#test": {
  "dependsOn": [
    "^build"
  ],
  "inputs": [
    "$TURBO_DEFAULT$",
    "$TURBO_ROOT$/apps/web/package.json",
    "$TURBO_ROOT$/apps/web/public/characters/lumi/**"
  ]
},
```

### `CLAUDE.md`（ルート）

「Packages」の一覧に 1 行足す（新しい package を一覧に載せ、アプリから読まないことと書き出しを手で流すことを、ここを読む人に伝える）。

```markdown
- **packages/character-3d**: ルミ（キャラクター）の 3D のモデルと、透明の WebP への書き出しの道具 (`@repo/character-3d`)。依存は devDependencies だけで、アプリからは読まない（web は書き出した `apps/web/public/characters/lumi/` のファイルを読むだけ）。書き出しは手で流してファイルをコミットし、`build` の script を持たない（`packages/character-3d/README.md` 参照）
```

### `apps/web/public/characters/lumi/`（書き出したファイル）

`pnpm --filter @repo/character-3d export` で作り、そのままコミットする（[書き出すファイル](#書き出すファイル) の 7 つと `motion/lumi-jump.json`）。

### `pnpm-lock.yaml`

`pnpm install` で更新する。`apps/web` の importer に新しい依存が入っていないことを差分で確かめる。

## 動作確認

| 区分 | 内容 |
| --- | --- |
| 単体テスト | `pnpm --filter @repo/character-3d test`。コマの表（15 コマ・160ms・680ms・960ms・始まりの時刻・真ん中の時刻・顔の切り替え・羽の交互）、カメラ（原点が y = 208、シートは 87.7%）、書き出し先の一覧と `--only`（知らない名前で止まる）・大きさの上限（240px・480px・シート）、コミットしたファイルの大きさと JSON、package の境界 |
| 型と lint | `pnpm --filter @repo/character-3d typecheck`・`lint`。ルートの `pnpm typecheck --force` と `pnpm lint --force` でも、この package が対象に入っていること（turbo のキャッシュに頼らない） |
| 書き出し | `pnpm --filter @repo/character-3d install-browser` の後、`export` を 2 回流し、2 回目の後に `git status --porcelain apps/web/public/characters/lumi` が空（= 1 回目と同じバイト列）。表の `bottom`（不透明な一番下の行）が、240px の `idle`・`jump`・`cheer` で 211 前後 |
| 境界 | `pnpm --filter web why three` が何も返さない。`apps/web/package.json` の差分が無い。`pnpm build --force` で書き出しが走らない（`apps/web/public/characters/lumi` に変更が出ない） |
| 見本のページ | `pnpm --filter @repo/character-3d preview` を開き、ポーズを選ぶ・回す・ジャンプを押す。ジャンプは左の 3D と右の書き出したシートが同じ時計で動く。コンソールにエラーが無い |
| 見た目 | 書き出した静止画を SVG と重ねた画像、全コマを並べた画像（下の [PR に載せるもの](#pr-に載せるもの)）で、デザイナが「同じキャラクターに見える」を確かめる |

テストの抜粋（全文は対応内容）：

```typescript
it("踏み切りがコマ 3 の始まり（160ms）、着地がコマ 11 の始まり（680ms）", () => {
  expect(JUMP_TAKEOFF_FRAME).toBe(3)
  expect(JUMP_LANDING_FRAME).toBe(11)
  expect(frames[JUMP_TAKEOFF_FRAME].startMs).toBe(160)
  expect(frames[JUMP_LANDING_FRAME].startMs).toBe(680)
})

it("静止画の枠では足の裏（原点）が SVG と同じ y = 208 に来る", () => {
  const camera = createExportCamera(STILL_FRAME)
  expect(projectToPixelY(camera, new Vector3(0, 0, 0), SVG_FRAME_PX)).toBeCloseTo(SVG_FOOT_Y_PX, 3)
})

it("コマの表がコードの表と一致する（書き出し直し忘れを止める）", () => {
  const written = JSON.parse(readFileSync(path.join(outputDir, JUMP_TABLE_FILE), "utf8"))
  expect(written).toEqual(buildJumpTable())
})

it("web の依存に three・playwright・esbuild・この package が無い", () => {
  const web = readPackageJson("../../../apps/web")
  const names = Object.keys({ ...web.dependencies, ...web.devDependencies })
  expect(names).not.toContain("three")
})
```

## 完了条件

ロードマップの M1-13 の完了条件を、この設計で確かめる形に直したもの。

- `pnpm --filter @repo/character-3d export` で [書き出すファイル](#書き出すファイル) が作り直され、2 回流して `git status` に差が出ない
- 静止画が SVG と同じ枠で、足の裏が y = 208（`camera.test.ts` と、SVG と重ねた画像）。240px の静止画が 1 枚 12KB 以下、480px が 1 枚 32KB 以下（未決 1 で入れた）、シートが 130KB 以下（`exported-files.test.ts`）
- コマの表（15 コマ、踏み切り = コマ 3 = 160ms、着地 = コマ 11 = 680ms、960ms で終わる）にテストがある（`jump-frames.test.ts`）
- `apps/web/package.json` に `three` が無く、`pnpm --filter web why three` が何も返さない（`package-boundary.test.ts` と手で 1 回）
- turbo の `build` と `test` で書き出しが走らない（`package-boundary.test.ts`、`pnpm build --force` の後に書き出し先に差が無い）
- web のコードに差分が無い

## PR に載せるもの

アプリの画面は変えないので、D4 の画面録画は M1-15・M2-6 で撮る。この step では次を載せる（品質ゲートの D4 の代わり）。

| もの | 撮り方 |
| --- | --- |
| 書き出した全コマを並べた画像 | シートの 15 コマを暗い地に並べ、コマの番号・始まりの時刻・足の裏の線を添える（[コマの表](#コマの表) の画像と同じ形） |
| SVG と重ねた画像 | `lumi-idle.svg` と `lumi-idle-480.webp` を 480px で並べ、半透明で重ね、y = 208（480px では 416）に線を引く |
| 試作との比較 | 試作の書き出し（`prototypes/3d/screenshots/export/`）と、この step の `idle`・`jump`・`cheer` を暗い地・黄緑の地・紙の地で並べる。値を変えた所は [試作から変えた値](#試作から変えた値) の表を PR 本文に写す |
| 見本のページの画面録画 | `preview` を開き、ジャンプを 2 回押し、「回す」で 1 周させるまでを実時間で録画（webm か mp4）。Playwright の `recordVideo` でよい |
| 書き出しの表 | `export` が出す表（ファイル・大きさ・上限・sha256）を 2 回分貼り、sha256 が一致していることを示す |

## 未決事項

| # | 問い | 推奨 | 決める人 |
| --- | --- | --- | --- |
| 1 | 480px の静止画の上限（32KB）を完了条件に入れるか。ロードマップは 240px とシートだけ | 入れる（試しの値は 25〜26KB）。M1-15 で 120px を超える表示（結果画面の 160〜200px）に使うので、重くなったら気付けるように | ディレクタ。**推奨どおりに決めた（統括、2026-12-04）** |
| 2 | 別の機械で書き出すとバイト列が変わるか。デザイナは Apple silicon の mac で 2 回流して一致を確かめただけ | PR では変えたポーズだけを `--only` で書き出す。M1-13 の作者が自分の機械で 2 回流して一致すればよく、機械をまたいだ一致は求めない。変わったファイルが意図しないものなら、そのファイルはコミットしない | ディレクタ。**推奨どおりに決めた（統括、2026-12-04）** |
| 3 | シートの最初のコマ（コマ 0）は、ためが始まって 27ms のつぶれ（横 1.03・縦 0.96 ほど）で描く。静止画の `idle` からシートに替えた瞬間に少しつぶれる | このままにする。ためは 0ms から始まるので、つぶれ始めの絵で正しい。気になれば M2-6 の録画で判断する | デザイナ（M2-6 の録画で） |

## 次の step での利用

- **M1-14（step14）**：`poses.ts` にポーズと表情・小物のキーを足し、`model/` に表情と小物、`symbols.ts` に `?`・`z`・光の筋などを足し、`STILL_POSES` に 8 つのポーズを足して書き出す
- **M1-15**：`Lumi.tsx` が `size` で SVG（48 以下）と `lumi-{ポーズ}-240.webp`（120 以下）・`-480.webp` を選ぶ。この step の 3 つのポーズのファイルを使う
- **M2-6**：`motion/lumi-jump.json` を import し、`motion/lumi-jump-sheet.webp` を演出待ちのマスがあるときだけ読む。踏み切り・着地の処理を `takeoffFrame`・`landingFrame` の始まりに合わせる。読めないときは `lumi-jump-240.webp` の差し替えで跳ぶ
- **M2-11**：同じ package に蛍籠のモデル（試作の `createLantern`）と開く動きを足し、`apps/web/public/characters/firefly-cage/` に書き出す。`createStage`・`createExportCamera`・`bundle-page.ts`・`export.ts` の流れをそのまま使う
- **意図的に省いたもの**：CI で書き出す仕組み（ブラウザを入れる手間に比べて書き出す回数が少ない）、SNS 用の 1024px の PNG（リポジトリに入れない。必要になったら `--only` と大きさの引数を足す）、48px 以下の小さい版（O12 で SVG を残す）
