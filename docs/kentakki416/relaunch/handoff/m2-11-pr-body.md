**M2-11**。設計書は `kentakki416` ブランチの `docs/kentakki416/tasks/learning-path/tasks/step11-package-firefly-lantern.md`（デザイナが書いた）。実装でリポジトリの規約に合わせて違えた所は、先に設計書を直した（`acbc7b39`）。**#184（M1-13）の上に積んでいるので、base は `feat/character-3d-export`**。#184 がマージされたら main を取り込んで base を main に替える。

## step

M2-11 蛍籠（報酬の箱）の素材（O13・D64 (5)）

## 概要・背景

ユニットを終えたときに開く報酬の箱「蛍籠」（O13）を、ルミと同じく 3D から書き出して web で使えるようにする。M1-13 の `packages/character-3d` に籠のモデルと開く動き（1.2 秒・18 コマ）を足し、閉じた籠と開いた籠の静止画（240px・480px）、開くシート、コマの表を `apps/web/public/characters/firefly-cage/` に書き出した。web のコードは変えない（使うのは M2-5 の報酬のマスと M2-6 の開くコマ送り）。

| 書き出したファイル（`apps/web/public/characters/firefly-cage/`） | 大きさ | 上限 |
| --- | --- | --- |
| `firefly-cage-closed-240.webp` / `-480.webp` | 8.2KB / 17.6KB | 12KB / 32KB |
| `firefly-cage-opened-240.webp` / `-480.webp` | 11.3KB / 27.1KB | 12KB / 32KB |
| `firefly-cage-open-sheet.webp`（18 コマ × 192px） | 88.1KB | 200KB |
| `firefly-cage-open.json`（コマの表。M2-6 の web が import する） | ― | ― |

## 設計

- 蛍籠のものは `src/lantern/`（`lantern-frames.ts`・`lantern-model.ts`・`lantern-targets.ts`）に分ける
  - M1-14 が全文を置き換える `targets.ts`・`poses.ts`・`model/palette.ts` を触らないため。共有のファイルで触るのは `easing.ts`（`EASINGS.back` を足し `lerp` を export）・`page/export-page.ts`・`scripts/export.ts`・見本のページ・README だけ
- ルミと同じ舞台（`createStage`）・同じカメラ（`createExportCamera`）・SwiftShader・WebP 0.8 で描き、描くときに片方だけを見せる（`showOnly`）
  - 籠の点光源や光の輪がルミの絵に入らないように。ルミの 7 ファイルの sha256 は #184 と同じ
- 開く形は時刻の純関数 `resolveLanternState(elapsedMs)` で決め、モデルは当てるだけ
  - ため・屋根・骨・光の玉・最後の形の時刻をテストで確かめられるように
- 屋根は真上と奥へ外れ、光の柱の中で縮んで消える（D64 (5)）。`LanternState` に屋根の横の位置を持たせない
  - 籠は左右どちらのマスにも置くので、1 枚のシートで両方に使う。開いた籠は完了したマスに残るので、浮いた屋根を残さない。最後のコマ（1167ms）を開いた形の静止画とほぼ同じにし、M2-6 が 1200ms で静止画に替えても跳ばない
- ホタル（光の粒）はシートに焼き込まない（O13・ロードマップ）。コマの表に M2-6 が読むキー（`frameCount`・`durationMs`・`frameSize`・`boxScale`・`mouthRatio`・`sheetMouthRatio`）を書く
- `--only firefly-cage` で蛍籠だけを書き出す。`--only` にルミの名前が無ければルミは書き出さない
- **設計書と違えた所（設計書を先に直した。`acbc7b39`）**:
  - テストのためだけの `LANTERN_FRAME_COUNT`・`LANTERN_PEAK` を `forTesting` に移し、中だけで使う定数・型（`LANTERN_COLORS`・`LANTERN_MOUTH_Y`・`LanternFrame` など）を export しない
  - 関数名を動詞にした（`progress` → `calculateProgress`、`toPoints` → `createProfile`、`radiusAt` → `calculateShellRadius`、`round3` → `roundToThousandths`）。上限とシートのファイル名を定数（`LANTERN_MAX_BYTES`・`LANTERN_SHEET_NAME`）にした
  - `export.ts` は #184 の最後の形（`parseArgs`・ページの error で止める）に載せ、ルミと籠の書き出しの繰り返しを 1 つ（`RenderJob`）にまとめた
  - `turbo.json` の `@repo/character-3d#test` の inputs を `characters/lumi/**` から `characters/**` に広げた（蛍籠の書き出したファイルを見るテストが手元の turbo のキャッシュで飛ばされないように）

## 注意点・考慮外

- **リリース順**: #184 の上に積んでいる。#184 のマージの後にマージする（main を取り込み、base を main に替える）
- **M1-14 とぶつかる所**: `scripts/export.ts`（M1-14 は書き出しの記録 `export-manifest.json` を足す）。後からマージする方が両方の差分を足す（設計書の「依存」）
- **合意していない判断**: 見本のページの画面録画は、#184 と同じく Playwright の Chromium の新しいヘッドレス（GPU）で撮った
- **考慮外**: 屋根が消える動きが「外れる」と読めるかは、M2-6 の録画でディレクタが見る（D64 (5)・設計書の未決 3）。ホタルの光の粒・床の影・開いた後のゆらぎ・SNS 用の大きい画像は描かない

## 変更内容

- `packages/character-3d/src/lantern/`（新規）：籠のモデル・開く 18 コマの形・書き出し先とコマの表
- `packages/character-3d/src/page/export-page.ts`・`scripts/export.ts`：籠の静止画とシートを書き出す（`--only firefly-cage`）
- `packages/character-3d/src/page/lantern-preview.ts`（新規）・`preview-page.ts`・`scripts/preview.ts`：見本のページに「蛍籠を開く」（3D と書き出したシートを同じ時計で動かす）
- `packages/character-3d/src/easing.ts`：`EASINGS.back` を足し、`lerp` を export。README：蛍籠の書き出し
- テスト 3 ファイル・21 件（コマと形の時刻・書き出し先と上限・コマの表・入れたファイル）
- `apps/web/public/characters/firefly-cage/`：書き出した WebP 5 枚と `firefly-cage-open.json`
- `turbo.json`：test の inputs を `apps/web/public/characters/**` に広げた
- `docs/screenshots/firefly-cage-export/`：開く全コマと静止画・報酬のマスの合成の画像と、見本のページの画面録画（mp4 と GIF）

## 完了条件の確認

| 完了条件 | 結果 | 証跡 |
| --- | --- | --- |
| 開くシートが 200KB 以下 | ✅ | 88.1KB。`lantern-exported-files.test.ts`「firefly-cage-open-sheet.webp があり、上限を超えない」 |
| 報酬のマスの上面（96 × 80px）の外側の奥に閉じた籠（高さ 52px）、内側の手前にルミ（84px）を立たせた合成（左のマス・右のマス、375px と 1280px の幅）で、籠とルミが重ならない | ✅ | 下の「報酬のマスの合成」。step5 の値（籠は上面の中心から (∓22, −12)、ルミの足は (±24, +6)、マスのずれは一番端の ±104）で、4 通りとも重なる画素 0（アルファ 16 超）、同じ行での最小のすき間 7.0〜7.5px |
| 宝箱（木・金具・蝶番）と HTB の立方体に見えないことをディレクタが確かめる | ディレクタ | 下の「開く全コマ」「報酬のマスの合成」 |
| `pnpm --filter @repo/character-3d export` で作り直され、2 回流して差が出ない | ✅ | 下の「書き出しの表」。全部の書き出しと `--only firefly-cage` の 2 回で、5 ファイルとコマの表のバイト列が一致 |
| `firefly-cage-open.json` に M2-6 が読むキーがあり、コードの表と一致する | ✅ | `lantern-targets.test.ts`「M2-6 が読むキーがある」、`lantern-exported-files.test.ts`「コマの表がコードの表と一致する」 |
| ルミのファイルと web のコードに差分が無い | ✅ | 全部を書き出した後も `git status --porcelain apps/web/public/characters/lumi` は空（7 ファイルの sha256 が #184 と同じ）。`git diff origin/feat/character-3d-export...HEAD -- apps/web ':!apps/web/public/characters/firefly-cage'` は空 |
| 開く全コマを並べた画像と、見本のページを実時間で動かした画面録画を PR に載せる | ✅ | 下の「開く全コマ」「見本のページの画面録画」 |

## 動作確認

アプリの画面は変えないので、D4 の画面録画は M2-6 で撮る（ロードマップ）。dev サーバは使っていない。

| シナリオ | データ | 手順 | 結果 |
| --- | --- | --- | --- |
| 正常（全部を書き出す） | なし | `pnpm --filter @repo/character-3d export` | ✅ ルミ 7 ファイル（#184 と同じ sha256）と蛍籠 5 ファイルとコマの表を書く。`git status` に出るのは `firefly-cage/` だけ |
| 正常（蛍籠だけ） | なし | `export -- --only firefly-cage` | ✅ 蛍籠の 5 ファイルとコマの表だけを書き、1 回目とバイト列が同じ |
| 正常（見本のページ） | なし | `CHARACTER_3D_PREVIEW_PORT=3995 pnpm --filter @repo/character-3d preview` を開き、「蛍籠を開く」を 2 回押す | ✅ 応答 200、コンソールの error 0 件。左の 3D と右の書き出したシートが同じコマで開き、屋根が真上に外れて光の中で縮んで消え、開いた形で止まる。2 回目は閉じた形から開き直す |
| 境界（turbo の build） | なし | `pnpm turbo run build --force` | ✅ BUILD_RESULT |

書き出しの表（`export` の出力。`bottom` は不透明な一番下の行の下端。シートは 1 コマ目）：

| ファイル | 大きさ | 上限 | bottom | sha256（全部を書き出し） | sha256（`--only firefly-cage`） |
| --- | --- | --- | --- | --- | --- |
| `firefly-cage-closed-240.webp` | 8.2KB | 12KB | 235 | `d1096bf2e86a` | `d1096bf2e86a` |
| `firefly-cage-closed-480.webp` | 17.6KB | 32KB | 471 | `f8b2d3bb6174` | `f8b2d3bb6174` |
| `firefly-cage-opened-240.webp` | 11.3KB | 12KB | 235 | `2b588a13af7d` | `2b588a13af7d` |
| `firefly-cage-opened-480.webp` | 27.1KB | 32KB | 471 | `e730f7add001` | `e730f7add001` |
| `firefly-cage-open-sheet.webp` | 88.1KB | 200KB | 190 | `5aec3deef3f4` | `5aec3deef3f4` |

開く全コマ（18 コマ。番号・始まりの時刻は `firefly-cage-open.json`。黄緑の点線が籠の口〈シートは `sheetMouthRatio` 0.642、静止画は `mouthRatio` 0.358〉）と、閉じた・開いた静止画：

![蛍籠が開く 18 コマと静止画](https://github.com/kentakki416/tech-english/raw/82d777d698db4f8cc3c3836be9a571be03aac77e/docs/screenshots/firefly-cage-export/open-frames.png)

報酬のマスの合成（`firefly-cage-closed-480.webp` を 52 × 52px、`lumi-idle-240.webp` を 84px。step5 の `PathRewardCage`・`PathLumi` と同じ置き方。マスの上面は 96 × 80px の角丸で近似した。左のマスは籠が左、右のマスは籠が右）：

![報酬のマスの合成](https://github.com/kentakki416/tech-english/raw/82d777d698db4f8cc3c3836be9a571be03aac77e/docs/screenshots/firefly-cage-export/reward-tile-composite.png)

試作から変えた値（デザイナの判断。設計書の表を写した）：

| 何 | 試作 | この PR | 理由 |
| --- | --- | --- | --- |
| 屋根の行き先 | 右（+0.34）と上へ外れ、開いた後も浮いたまま | 真上と奥へ外れ（左右に動かない）、600〜960ms で光の柱の中を上がりながら縮んで消える | 籠はマスが左なら左、右なら右に置く。左右に飛ぶとルミの側へ飛ぶことがあり、左右で 2 枚のシートが要る。真上なら 1 枚で両方に使える。開いた籠は完了したマスに残り続ける（D47 (3)）ので、浮いた屋根を 52px の箱に収められない |
| 開いた後の形 | 屋根が浮き、光の柱が残る | 屋根が無く、骨が開き、光の玉が口で光る。光の柱は 700〜1100ms で消える | 同上。M2-6 は 1200ms で開いた形の静止画に替えるので、最後のコマを静止画と同じにした |
| 中の 3 つの小さな光 | 開くと外へ広がって回り続ける | 300〜700ms で口から上へ出て消える | 外へ出るホタルは web の CSS の光の粒（M2-6）が受け持つ。シートに焼き込むと二重になる |
| 16 匹のホタル | 3D の光の輪で描く | 描かない | ホタル（光の粒）はシートに焼き込まず、web の CSS で出す（ロードマップ） |
| 床の影 | 描く | 描かない | ルミと同じく、置く側で描く |
| 光の玉の高さと明るさ（開いた形） | 原点から 1.34・発光 2.2 | 原点から 1.14（籠の口）・発光 1.8（開く途中は 2.2 まで上げてから落ち着かせる） | 屋根の無い口の位置に玉を収め、ボードに残ったときに明るすぎないように |
| 枠 | 書き出していない | 静止画は籠が枠いっぱいの 2.12 単位、シートは 1.792 倍で下端をそろえる | M2-5・M2-6 が静止画を 52 × 52px の箱に出し、シートの枠を `boxScale` 倍にして下端をそろえるため |

見本のページの画面録画（実時間。720×760、「蛍籠を開く」を 2 回押した。上の段は #184 のルミ、下の段が蛍籠〈左が 3D、右が書き出したシート〉。7 秒。GIF は 12fps に落とした。元の mp4 はリンク）：

![見本のページの画面録画](https://github.com/kentakki416/tech-english/raw/82d777d698db4f8cc3c3836be9a571be03aac77e/docs/screenshots/firefly-cage-export/preview-recording.gif)

[mp4](https://github.com/kentakki416/tech-english/raw/82d777d698db4f8cc3c3836be9a571be03aac77e/docs/screenshots/firefly-cage-export/preview-recording.mp4)

データの戻し方：該当なし（DB を使っていない）。

## 参考のサービスとの比較

該当なし。画面を作る・変える PR ではない。

## テスト

- 足したテスト：`lantern-frames.test.ts`（9 件）・`lantern-targets.test.ts`（6 件）・`lantern-exported-files.test.ts`（6 件）
- `pnpm --filter @repo/character-3d test`：8 ファイル・46 件すべて成功
- TEST_RESULT
- `pnpm turbo run typecheck --force`・`pnpm turbo run lint --force`：29 タスクすべて成功

## 規約の見直し

- `pnpm lint:fix`：済み（関係の無いファイルは変わっていない）
- `coding-style` skill：テストのためだけの export を `forTesting` に、中だけで使うものを export しないようにし、関数名を動詞にした（上の「設計書と違えた所」）。足したコメントは理由と名前から読めない挙動だけにした（開いた形に屋根を残さない理由・枠の大きさの理由・骨を YXZ で回す理由・`showOnly` の理由・`--only` が蛍籠だけのときの分岐）。確かめられない three の挙動を書いたコメント（大きさ 0 の行列）は消した
- F9（設計書の参照）の grep：0 行

## 直さなかったこと

- CodeRabbit：レビューの後にここに書く

## 相互レビューの記録

| レビュアー | 確かめたこと | 指摘と対応 |
| --- | --- | --- |
| （未） | | |

## セルフレビュー

- [ ] `pr-review` skill でセルフレビューし、指摘を対応した

## レビュー指摘の対応

| # | 出どころ | 指摘 | 対応 |
| --- | --- | --- | --- |
| ― | ― | （セルフレビューの後に書く） | ― |

🤖 Generated with [Claude Code](https://claude.com/claude-code)
