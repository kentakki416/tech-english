# #184（M1-13 3D のルミの書き出しの仕組み）相互レビュー：エンジニア P

- 対象：`feat/character-3d-export` の head `092c5589`（レビュー用の worktree `.claude/worktrees/review-p-184` を detached で作って確かめた）
- 照らしたもの：origin/kentakki416 の step13 の設計書（`d25f06ec` 時点）、roadmap.md の M1-13 の完了条件、decisions.md の O12・O14・D47・D64、quality-gate.md
- 結論：**must 0**。imo 1 件・nits 4 件。作者が判断を求めている 2 点（`test.yml` の変更・ルートの `CLAUDE.md` の 1 行）は範囲の内で、異論なし

## 自分の環境で再現した完了条件

| 完了条件 | 結果 | 確かめたこと |
| --- | --- | --- |
| `export` を 2 回流して `git status` に差が出ない | ✅ | `pnpm --filter @repo/character-3d export` を 2 回。2 回とも 7 ファイルの sha256（先頭 12 桁）が作者の表と完全に一致（`18c9b0434cbf`・`0ebadef65351`・`e5b80bb20c48`・`bff1c2062977`・`f6be02d7ec72`・`fbbd6160c499`・`fc990b4a00a4`）。2 回目の後の `git status --porcelain apps/web/public/characters/lumi` は空。`bottom` は 240px が 211、480px が 421、シートが 184 で作者と同じ |
| 240px ≤ 12KB・480px ≤ 32KB・シート ≤ 130KB | ✅ | 240px 10,352〜11,012 B、480px 25,348〜26,626 B、シート 104,522 B（PIL で読んだ実寸。全部 RGBA・角は透明・240/480 四方・シート 3120×208） |
| コマの表のテスト（15 コマ・コマ 3 = 160ms・コマ 11 = 680ms・960ms） | ✅ | `pnpm --filter @repo/character-3d test`：5 ファイル・25 件成功。`jump-frames.test.ts` の「15 コマで、960ms で終わる」「踏み切りがコマ 3 の始まり（160ms）、着地がコマ 11 の始まり（680ms）」「始まりの時刻が学習パスの演出の表と一致する」 |
| `pnpm --filter web why three` が空、`apps/web/package.json` に `three` が無い | ✅ | 出力は空（終了コード 0）。`grep three apps/web/package.json` も 0 行。`git diff origin/main...HEAD -- apps/web ':!apps/web/public/characters'` も空。`pnpm-lock.yaml` の `apps/web` の importer は変わらない |
| `pnpm turbo run build --force` で書き出しが走らない | ✅ | 書き出したファイルの更新時刻を 2020 年に戻してから流し、16 タスク成功・`@repo/character-3d:` のタスクの行 0・更新時刻の変わったファイル 0・`git status` 空。dry-run で `@repo/character-3d#build` の command は `<NONEXISTENT>`、`#test` は `vitest run`。1 回目は `web#build` が `next/font/google` の取得で落ちた（この PR と関係ない一時的な失敗。web だけ流し直して成功、全体をもう一度流して 16 タスク成功） |
| 見本のページを実時間で動かして録画 | ✅ | `CHARACTER_3D_PREVIEW_PORT=3997` で起動し、自分の Playwright のスクリプト（`channel: "chromium"`、Metal、120fps）で録画：ジャンプ 2 回 → 「回す」を有効にして回したままジャンプ → 1 周 → `cheer`・`jump`・`idle` を選ぶ。コンソールの error 0 件、200 以外の応答 0 件。1 回目のジャンプで、シートの `background-position` が変わった時刻を押してからの ms で記録：8・58・108・168・233・292・358・425・492・558・623・682・758・823・898 でコマ 0〜14、966 で待機に戻る（表の `startMs` から 1 描画分以内） |
| 書き出した WebP を目で見る（静止画 3 つとシートの全コマ） | ✅ | 下の画像。足の裏が 3 つとも y = 416（480px）の線の上、触角は枠の上で切れていない（全コマで上端のアルファ 0）。ためは 0〜2・踏み切り 3 で `jump` の顔・飛ぶ 4〜10 で羽が交互・着地 11 はまだ `jump` の顔・12〜14 で待機の顔 |
| 足の裏が SVG と同じ枠か | ✅ | `lumi-idle.svg` と `lumi-idle-480.webp` を 480px で並べて 50% で重ねた。不透明な一番下の行は SVG 214（240 の枠）・3D 211 で、作者とデザイナの記録（3px の差）と同じ。枠と足の線の位置は一致 |
| `--only` の打ち間違いで何も書かずに止まる | ✅ | 書き出したファイルの更新時刻を戻してから、`--only idel`・`--olny idle`・`--only`（値なし）・`--only ,`・`--only=idle,chear`・`--only jump-sheets`・`idle`（`--only` なし）・`--only Idle`・`--only idle --only jupm` を流し、全部が終了コード 1 で、更新時刻の変わったファイル 0。`export --only jump`（`--` なし）は `jump` の 2 枚だけを書き、バイト列は同じ |

ほかに確かめたこと：

- `pnpm --filter @repo/character-3d typecheck`・`lint`：0 件
- turbo の `@repo/character-3d#test` の inputs：test を 1 回流してキャッシュに入れた後、`apps/web/package.json` に一時的に `three` を足すと、キャッシュを返さずに流れて `package-boundary.test.ts` が落ちた（戻した）
- CI の影響範囲（`CI_SCOPE_DRY_RUN=1`）：`lumi-idle.svg` だけ → 全部、`packages/character-3d/src/poses.ts` だけ → 影響範囲、両方（M1-14 の形）→ 全部。`bash scripts/ci/turbo-scope.test.sh`：23 件成功
- 設計書（`d25f06ec` 時点）の「対応内容」のコード 28 ファイルを取り出して実装と比べ、全部が 1 文字も違わない（B3）
- 見本のページのパス：`/characters/../package.json`・`/characters/%2e%2e/%2e%2e/package.json`・`/characters/..%2f..%2fpackage.json`・`/etc/passwd` は 404。127.0.0.1 だけで待ち受ける
- F9 の grep（`kentakki416/tasks|設計書`）：0 行
- Docker：api・worker・cron の Dockerfile は `turbo prune` なので、`three`・`playwright` は入らない

画像と録画（scratchpad の `review-p-184/`）：

- 静止画 480px を暗い地・黄緑の地・紙の地で、y = 416 の線つき：`review-p-184/stills-480-on-3-bgs.png`
- 静止画 240px：`review-p-184/stills-240.png`
- シートの 15 コマを 2 倍で、番号・始まりの時刻・足の線つき：`review-p-184/sheet-frames-2x.png`
- SVG と重ねたもの（不透明な一番下の行の実測つき）：`review-p-184/idle-svg-overlay-review.png`
- 見本のページの録画（実時間、18 秒）：`review-p-184/preview-recording-review.mp4`（元の webm も同じ場所）、2fps のコマを並べたもの `review-p-184/preview-recording-contact.png`

## must

なし（**must 0**）。

## imo

1. **テストの `describe` を「正常系」「異常系」で分けていない**（`packages/character-3d/test/*.test.ts` の 5 ファイル。例：`test/targets.test.ts` L3 の直下に、異常系の「--only に書き出し先に無い名前があれば止める」（L21）が正常系と並んでいる）
   - 理由：ほかの package のテストは全部この分け方をしている（`content-extractor` 13/13・`db` 8/8・`domain` 15/15・`events` 3/3・`queue` 2/2・`data-warehouse` 7/8）。決まりは `apps/api/CLAUDE.md` のテスト戦略（web と cron もこれに従う）で、#181 の相互レビューでも同じ形に直した。品質ゲートの F の項目には無いので must にはしない
   - 直すなら：トップレベル（`buildExportTargets` など）の直下に「正常系」「異常系」を置く。`exported-files.test.ts`・`package-boundary.test.ts` は全部が正常系。設計書の「対応内容」のテストのコードも同じに直す（B3）

## nits

1. **`--only` の読み方（`parseOnlyOption`）にテストが無い**（`scripts/export.ts` L25-34）。`--` を除く・カンマで分ける・空を止める・2 回書いたら両方、の 4 つは手で確かめたが、`scripts/` は vitest の対象の外。純粋な関数なので `src/targets.ts` に移せばテストで止められる。M1-14 で `--only` に名前が増えるときでよい
2. **踏み切り・着地のコマの番号を区間から作っていない**（`src/jump-frames.ts` L20-21 の `JUMP_TAKEOFF_FRAME = 3`・`JUMP_LANDING_FRAME = 11`）。`JUMP_PHASES` の `frameCount`（3・8）から作れば 2 か所に同じ値を持たずに済む。今はテストが 160ms・680ms を見ているので、ずれたら落ちる
3. **見本のサーバが `.json` 以外を全部 `image/webp` で返す**（`scripts/preview.ts` L35）。`/characters/lumi/lumi-idle.svg` を取ると `content-type: image/webp` で返った。見本のページは SVG を読まないので害は無い
4. **PR 本文の「試作から変えた値」の表と「デザイナに決めてほしい点」が設計書より古い**（本文 L119-131・L164）。設計書は `d25f06ec` で `jump` の腕の角度（±1.85 → ±2.2）と `cheer` の頭の傾き（0.07 → 0）の 2 行を足し、(1)〜(4) を決めた（`cheer` の線は M1-14 で動かす・品質は 0.8 に合わせた・書き出しの記録は M1-14）。本文の表に 2 行を写し、(1)〜(4) を「決まった」に直すと、ディレクタが未決と読み違えない

## 作者が判断を求めている点への意見

- **`test.yml` の変更（`apps/web/public/characters/` が変わったら test を全部流す）**：範囲の内で、CI を壊さない（dry-run の 3 通りと `turbo-scope.test.sh` 23 件成功、#184 の CI も成功）。重さは、最近の test の CI の時間で、影響範囲だけ（web だけの PR）が 78〜97 秒、全部が 250〜376 秒なので、該当する PR は 1 回あたり 3〜4.5 分増える（`timeout-minutes: 10` には収まる）。該当するのは M1-14・M2-11 と SVG を直す PR くらいで、M2-11 の設計書もこの全部を流す形を前提にしているので、このまま受け入れてよい。なお M1-14・M2-11 は `packages/character-3d` も変えるので、影響範囲だけでも `@repo/character-3d` の test は流れる。全部を流して効くのは「書き出したファイルだけ」を変えた PR。重さが気になったら、`turbo-scope.sh` に「このパスが変わったら `--filter=@repo/character-3d` を足す」形を別の PR で足せばよい（今は不要）
- **ルートの `CLAUDE.md` の 1 行**：ほかの package の行と同じ形で、アプリから読まないこと・`build` を持たないことを伝えている。参照先は package の README で F9 にも当たらない。範囲の内で異論なし
- `turbo.json` の inputs が `characters/lumi/**` で `test.yml` が `characters/` と広さが違うのは、M2-11 の設計書が `characters/**` に広げると書いているので、今はこれでよい

## 見た目で気付いたこと（デザイナ向け。この PR では直さない）

- `cheer` の手の先の線は、3D の手の先から斜め上に離れて浮いて見える（`stills-480-on-3-bgs.png` の右の列）。紙の地と黄緑の地では線（`#e3f887`）がほとんど見えない。前者は `d25f06ec` で M1-14 で動かすと決まっている。後者は SVG の線と同じ色なので、M1-14 の比較の画像（紙の地）で一緒に見てほしい
- `idle` の 3D では羽が頭の後ろにほぼ隠れ、SVG（羽が両脇に見える）と印象が違う。試作のままの値なので、M1-14 の「同じキャラクターに見える」の判断で見てほしい
- 提灯の光の輪（スプライト）が、`jump`・`cheer` の静止画と飛ぶコマ（4〜10）で枠の下の端に当たっている（端のアルファは最大 3/255）。目では見えないので直さなくてよい

## 範囲の外で見つけたこと（#184 の指摘ではない）

- **`scripts/ci/turbo-scope.test.sh` を detached HEAD で流すと、一時の branch と「test fixture」のコミットが残る**（main からある不具合。#184 の L128-135、main では L124 から）。`ORIGINAL_BRANCH="$(git rev-parse --abbrev-ref HEAD)"` が detached では `HEAD` を返すので、`restore` の `git checkout -q HEAD` が元に戻れず、`git branch -D` も「checkout 中」で失敗して、`|| true` で黙って終わる。レビュー用の worktree は手引きのとおり `--detach` で作るので、相互レビューで流すと worktree が `tmp/ci-scope-test-<pid>` に乗ったままになる（自分の worktree で起き、`git checkout --detach 092c5589` と branch の削除で戻した）。直すなら、`git rev-parse HEAD` も覚えて detached のときは `git checkout --detach <sha>` で戻す（または detached では skip する）小さな PR を別に出す
