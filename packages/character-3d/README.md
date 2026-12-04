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
