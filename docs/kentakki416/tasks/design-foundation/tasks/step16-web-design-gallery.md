# step16: ルミと演出の見本を見るデザインのページ（M1-16、一時的）

オーナーの依頼（2026-12-06）：「web 画面にデザインというサイドメニューを一時的に用意して、ルミのデザインやアニメーションなどをいつでも確認できるようにして」。

web のサイドメニューに「デザイン」を足し、`/design` の 1 ページで、ルミの全部のポーズ（動く版と静止画）と、main に入っている演出の部品を見られるようにする。公開の前（M7 のテンプレートの片付け）に外す一時的なページなので、本番のビルドでは出さない。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
  - [出す条件](#出す条件)
- [動作確認](#動作確認)
- [完了条件](#完了条件)
- [外すとき](#外すとき)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | 変化 |
| --- | --- |
| `/design`（新規、`(with-nav)` の下） | ルミのポーズの一覧と演出の部品の一覧。出す条件を満たさないときは 404 |
| サイドメニュー（640px 以上） | 末尾に「デザイン」（出す条件を満たすときだけ） |
| 下のタブ（640px 未満） | 変えない（推奨。下の「設計方針」） |

### 足すファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/app/(with-nav)/design/page.tsx` | ページ。出す条件を満たさなければ `notFound()` |
| `apps/web/src/features/design-gallery/design-gallery-visibility.ts` | `isDesignGalleryEnabled()`（`server-only`。env を読む） |
| `apps/web/src/components/features/design-gallery/LumiPoseGallery.tsx` | `LUMI_POSES` の全部を、動く版と静止画を並べて出す。大きさは 64 / 96 / 120 / 160px から選ぶ |
| `apps/web/src/components/features/design-gallery/EffectGallery.tsx` | 演出の部品を 1 つずつパネルに出し、「もう一度」で作り直して最初から動かす |
| `apps/web/src/components/features/design-gallery/effect-samples.tsx` | 演出の部品の一覧 `EFFECT_SAMPLES`（名前・説明・動きを減らす設定での見え方・描き方） |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/env.ts` | `SHOW_DESIGN_MENU`（`"true"` / `"false"` / 空、既定 `"false"`） |
| `apps/web/src/components/features/navigation/nav-items.ts` | `NavItemKey` に `design`、`DESIGN_GALLERY_NAV_ITEM` |
| `apps/web/src/components/features/navigation/NavIcon.tsx` | `design` のアイコン（きらめき） |
| `apps/web/src/components/features/navigation/NavLinks.tsx` | `isDesignGalleryShown` を受け、真なら末尾に足す |
| `apps/web/src/components/features/navigation/AppShell.tsx` | サイドメニューにだけ `isDesignGalleryShown={isDesignGalleryEnabled()}` を渡す |
| `turbo.json` | `start` の `passThroughEnv` に `SHOW_DESIGN_MENU`（turbo の strict の env で、ルートの `pnpm start` から web に届かないため） |

## 依存

- M1-15（`Lumi.tsx` の動く版と静止画。マージ済み）
- 蛍籠（#202、M2-11）：作業中に main に入ったので、この step で一覧に足した
- 読み込み中（M1-9d、#207）と完了の区画（M2-7、#206）はまだ main に無い。マージされたら `EFFECT_SAMPLES` に 1 行ずつ足す（下の「設計方針」）

## 処理フロー

```mermaid
flowchart TD
    req["/design を開く"] --> proxy{"ログインしている"}
    proxy -- いいえ --> signin["/sign-in へ"]
    proxy -- はい --> gate{"NODE_ENV が development<br/>または SHOW_DESIGN_MENU=true"}
    gate -- いいえ --> nf["404"]
    gate -- はい --> page["ルミのポーズの一覧と<br/>演出の部品の一覧"]
    shell["AppShell を描く"] --> gate2{"同じ条件"}
    gate2 -- はい --> side["サイドメニューの末尾に「デザイン」"]
    gate2 -- いいえ --> none["4 つの項目のまま"]
```

### 処理の流れ

1. `AppShell`（Server Component）が `isDesignGalleryEnabled()` を呼び、サイドメニューの `NavLinks` にだけ結果を渡す
2. `NavLinks` は真なら `NAV_ITEMS` の後ろに `DESIGN_GALLERY_NAV_ITEM` を足す。今いる印は他の項目と同じ前方一致
3. `/design` の `page.tsx` も同じ関数を呼び、偽なら `notFound()`
4. ページはダミーの値だけで描き、api を呼ばない

## 設計方針

- **ページは 1 つにまとめ、`(with-nav)` の下に置く**。オーナーが学習の画面と同じ地・同じナビの中で見られるようにするため。`/mock/lumi`・`/mock/ui` はナビの外（モックのレイアウト）で、地とフォントが違う
- **ルミは本物の `Lumi` を使う**。動く版の列は `isAnimated`（既定）、静止画の列は `isAnimated={false}`。静止画の列が「動きを減らす」設定のときの見え方で、その設定では動く版の列も `<picture>` で静止画に替わる（M1-15 の仕組みのまま）
- **大きさは 64 / 96 / 120 / 160px から選ぶ**。120px は空の状態（640px 以上）、96px はホームのボードの準備中、64px は空の状態（640px 未満）で使っている。160px は動きの細部を見るため。48px 以下は静止画だけを使う決まりなので選ばせない
- **演出の部品は `EFFECT_SAMPLES` の一覧から描く**。足すときは一覧に 1 行（`id`・`title`・`description`・`reducedMotion`・`render`）を足すだけ。いまは main にある完了の区画の札（読解・単語）・正誤のランプ・蛍籠（描いたら開き始める小さな部品 `OpeningFireflyCages` を一覧の中に置く。`FireflyCage` は時計を持たないため）
  - 完了の区画（#206）がマージされたら：`CompletionHero` を描く 1 行。#206 は `CompletionStatCard` に `order` を足すので、後から入る側が `effect-samples.tsx` の札に `order` を渡す。#206 で足す `encourage` のポーズは `LUMI_POSES` に入るので、ポーズの一覧には何もしなくても出る
  - 読み込み中（M1-9d）がマージされたら：`LoadingWait` を描く 1 行。M1-9d で足す `fly` のポーズは `LUMI_POSES` に入るので、ポーズの一覧には何もしなくても出る
- **「もう一度」で部品を作り直す**（`key` を変える）。数え上げと CSS のアニメーションは描いたときに 1 回だけ動くので、見直すには作り直すしかない
- **下のタブ（640px 未満）には出さない（推奨）**。下のタブは学習の 4 つの入口で、5 つにすると 375px で 1 つずつの幅が 94px から 75px に狭まり、開発中のほかの PR の 375px の画像と録画も変わる。スマホで見るときは `/design` を直接開く（ブックマーク）

### 出す条件

| 環境 | `SHOW_DESIGN_MENU` | ナビ | `/design` |
| --- | --- | --- | --- |
| `pnpm dev`（development） | 何でも | 出す | 出す |
| 本番のビルド（`next build` / `next start`、production） | 無い・空・`false` | 出さない | 404 |
| 本番のビルド | `true` | 出す | 出す |
| テスト（test） | 無い | 出さない | 404 |

- env の名前は `NEXT_PUBLIC_` を付けない。サーバー（`AppShell` と `page.tsx`）だけが読み、クライアントの JavaScript に値を埋め込まないため
- 値は `"true"` / `"false"` / 空のどれかで、それ以外は起動の検証で落とす（打ち間違いで出ない・出るを防ぐ）。空は設定の書き出しで値を空にしたときに来るので、無いのと同じに扱う（起動を止めない）
- ログインしていないときは、ほかの `(with-nav)` のページと同じく `/sign-in` へ移す（proxy）

## 動作確認

```bash
pnpm --filter web test test/components/features/navigation test/components/features/design-gallery test/features/design-gallery
pnpm --filter web typecheck
```

- `verify-web-page` skill で `/design` を 1280px・375px で開き、見出し・11 のポーズ・演出の部品が出て、コンソールの error が 0 件
- 768px（アイコンだけのサイドメニュー）でも「デザイン」のアイコンが出て、横スクロールが出ない
- `next build && next start`（production）で、`SHOW_DESIGN_MENU` が無ければナビに出ず `/design` が 404、`SHOW_DESIGN_MENU=true` で出る
- このページ自体の録画を 1 本（通常と動きを減らす設定。Chrome を `--force-prefers-reduced-motion` で起動して撮る）

## 完了条件

- [ ] development でサイドメニューの末尾に「デザイン」が出て、押すと `/design` が開き、今いる印が付く
- [ ] `/design` に `LUMI_POSES` の全部のポーズが、動く版と静止画を並べて出る。大きさを選ぶと全部が変わる
- [ ] 演出の部品（完了の区画の札・正誤のランプ・蛍籠）が出て、「もう一度」で最初から動く。各部品に動きを減らす設定での見え方が書いてある
- [ ] 本番のビルドで `SHOW_DESIGN_MENU` が無ければ、ナビに出ず `/design` が 404
- [ ] 375px・768px・1280px で横スクロールが出ず、押せるもの（大きさの切り替え・「もう一度」）が 44px 四方以上

## 外すとき

M7 のテンプレートの片付けで、次をまとめて消す。

- `apps/web/src/app/(with-nav)/design/`・`apps/web/src/components/features/design-gallery/`・`apps/web/src/features/design-gallery/` と、それぞれのテスト（`apps/web/test/` の同じ階層）
- `nav-items.ts` の `design` と `DESIGN_GALLERY_NAV_ITEM`、`NavIcon.tsx` の `design` のパス、`NavLinks.tsx` の `isDesignGalleryShown`、`AppShell.tsx` の呼び出しと下のタブの上のコメント、`NavLinks.test.tsx`・`nav-items.test.ts` のデザインの見本の行
- `env.ts` の `SHOW_DESIGN_MENU`、`turbo.json` の `start` の `passThroughEnv` の `SHOW_DESIGN_MENU`（デプロイの設定に足していたらそれも）
- 消した後に `grep -rn "design-gallery\|DesignGallery\|SHOW_DESIGN_MENU\|DESIGN_GALLERY" apps/web turbo.json` が何も返さないこと
