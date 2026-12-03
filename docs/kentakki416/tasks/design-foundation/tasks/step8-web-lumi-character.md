# step8: キャラクターの部品（M1-8）

ホタルのキャラクター「ルミ」（O1）を、どの画面にも同じ作法で置ける部品 `Lumi` にし、空の状態 2 か所（単語帳が空・問題が 0 件）とホームのボードの場所に置く。素材はデザイナの手書きの SVG（D10）を `apps/web/public/characters/lumi/` に置く。使っていないロボットの Lottie（`kenttaki-bot.lottie`）を消す（decisions.md の Q2 は未回答なので、推奨で着手）。

ロードマップの範囲の「dotLottie か静止画を出す部品」のうち、dotLottie の再生は M1 で使う動きが無いので作らない（[未決 3](../README.md#未決事項)）。ホームのボードの場所は step7（M1-7）が作る。step7 が先にマージされていればこの step で置き、まだならこの step では置かずに step7 が置く（後からマージする方が置く）。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面

| Route | 場面 | ポーズ | 大きさ |
| --- | --- | --- | --- |
| `/vocabulary` | まだ単語が無い | `read` | 120px |
| `/passages` | 公開中の問題が無い | `read` | 120px |
| `/passages` | 絞り込みの結果が 0 件 | `think` | 120px |
| `/`（step7 が先にマージされていれば） | ボードの場所 | `idle`（上下に揺れる） | 96px |
| `/mock/ui` | 部品の一覧に「ルミ」を足す | 3 つ | 120px |

### 呼び出す API

なし。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/public/characters/lumi/lumi-idle.svg`（新規） | 試作の `lumi-idle.svg`。`<title>` の `id` を直す |
| `apps/web/public/characters/lumi/lumi-read.svg`・`lumi-think.svg`（新規） | デザイナが描く（[未決 4](../README.md#未決事項)） |
| `apps/web/public/kenttaki-bot.lottie` | 消す |
| `apps/web/src/components/ui/Lumi.tsx`（新規） | ルミの部品 |
| `apps/web/src/components/features/vocabulary/VocabularySummaryPanel.tsx` | まだ単語が無いときにルミ |
| `apps/web/src/components/features/passage/PassageList.tsx` | 0 件のときにルミ |
| `apps/web/src/components/features/home/BoardPlaceholder.tsx` | step7 が先にマージされていれば、ルミを置く |
| `apps/web/src/app/mock/ui/UiCatalog.tsx` | 「ルミ」の欄 |
| `docs/screenshots/web-lumi-character/` | before / after |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ルミ | `docs/kentakki416/relaunch/design/prototypes/index.html` の「キャラクター『ルミ』」、`prototypes/character/*.svg` | 大きさごとの見え方（96px・48px・32px）、暗い地・黄緑のマス・紙の上 |
| 空の状態 | screens.md の「問題の一覧」（0 件のときはルミの `think` と「条件を外す」） | ルミ・文・ボタンの並び |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M1-2） | `animate-bob`（待機の揺れ）・黄緑の面（ルミの色に合う） | 前提 |
| step3（M1-3） | `VocabularySummaryPanel.tsx`・`PassageList.tsx` のボタンの置き換えが済んでいる、`/mock/ui` | 前提（同じファイルを触るので、step3 のマージの後に始める） |
| デザイナの素材 | `lumi-read.svg`・`lumi-think.svg` | 間に合わなければ 3 か所とも `idle` で出し、届いたら `pose` を変える小さな PR |
| step7（M1-7） | `BoardPlaceholder.tsx` | 先にマージされていれば置く。まだなら step7 が置く |

## 処理フロー

```mermaid
flowchart TD
    asset["SVG を public/characters/lumi/ に置く<br/>id を直し、gzip 後 3KB 以下を確かめる"] --> part["Lumi.tsx<br/>next/image の unoptimized・遅れて読み込む"]
    part --> vocab["単語帳のトップ：まだ単語が無い → read"]
    part --> list["問題一覧：公開中が無い → read / 絞り込みで 0 件 → think"]
    part --> home{"step7 がマージ済み"}
    home -- はい --> board["ボードの場所 → idle（揺れる）"]
    home -- いいえ --> skip["置かない（step7 が置く）"]
    part --> catalog["/mock/ui に 3 つのポーズ"]
    vocab & list & board & skip & catalog --> lottie["kenttaki-bot.lottie を消す"]
    lottie --> check["reduced motion・LCP・空の状態の画面"]
```

### 処理の流れ

1. 試作の `lumi-idle.svg` を `apps/web/public/characters/lumi/` に写し、`<title id="title">` を `lumi-idle-title` にする（`aria-labelledby` も）。デザイナから受け取った `lumi-read.svg`・`lumi-think.svg` も置き、`id` の頭と大きさを確かめる
2. `components/ui/Lumi.tsx` を作る（ポーズから SVG の URL を決め、`next/image` の `unoptimized` で遅れて読み込む。`isFloating` のときだけ `motion-safe:animate-bob`）
3. 単語帳のトップの「まだ単語がありません」に `read` を置く
4. 問題一覧の 0 件に、絞り込みがあれば `think`、無ければ `read` を置く
5. step7 がマージ済みなら、ホームの `BoardPlaceholder` に `idle` を `isFloating` で置く
6. `/mock/ui` に「ルミ」の欄を足す
7. `kenttaki-bot.lottie` を消す
8. reduced motion で揺れないこと、LCP が悪くならないことを確かめる

## 設計方針

- **正本は SVG（D10）**。1 枚 2KB 前後で、自作なので権利がきれい。`<img>`（`next/image`）で読むので、SVG の中の文字・スクリプトは使わない（character.md の「書き出しの仕様」）
- **`next/image` の `unoptimized` で読む**。SVG は画像の最適化（リサイズ・形式の変換）が効かず、`unoptimized` で SVG をそのまま返す。`width` / `height` で場所を先に取るので、読み込みでレイアウトがずれない。既定の `loading="lazy"` で遅れて読み込み、ファーストビューの表示（LCP）を遅らせない
- **ルミは飾りにする**（`alt=""`）。M1 で置く場所は、どれも文（「まだ単語がありません」など）で意味が伝わる。ルミの表情だけで何かを伝える場所（結果の画面の喜ぶ・励ます）は M2-7 で `alt` を付ける
- **動きは部品の外側の CSS だけ**。待機の上下の揺れ（`animate-bob`、2.4s で 3px）を `motion-safe:` で付け、`prefers-reduced-motion` では止まる。しっぽの明滅は SVG を `<img>` で読むと外から止められない（SVG の中の動きは OS の設定を読めない場合がある）ので、M1 ではやらない
- **dotLottie の再生は作らない**（[未決 3](../README.md#未決事項)）。M1 で使う dotLottie が無く、使われない仕組みを作ると確かめられないため。紙吹雪を出す M2-6 で、`@lottiefiles/dotlottie-react` を遅れて読む・reduced motion で静止画・読み込めないときは静止画、を作る
- **`kenttaki-bot.lottie` を消す**（Q2 の推奨）。`apps/web/src` から使われておらず、キャラクターがルミに決まった（O1）。PR の本文に「Q2 の推奨で消した。オーナーが使うと決めたら git から戻す」と書く。`celebration.lottie` はライセンスを確かめていないので使わず、消しもしない
- **素材の置き場所は `apps/web/public/characters/lumi/`**（character.md）。`proxy.ts` は `.svg` を認証の対象から外しているので、ログインしていない画面（ランディング、M7-1）からも読める
- ポーズは M1 で使う 3 つ（`idle`・`read`・`think`）だけを置く。`jump`（M2-6）・`sleepy`（ホームの夜の表示）は使う step で置く（使われないファイルを置かない）

## 対応内容

### `apps/web/public/characters/lumi/lumi-idle.svg`（新規）

```bash
git fetch origin kentakki416
mkdir -p apps/web/public/characters/lumi
git show origin/kentakki416:docs/kentakki416/relaunch/design/prototypes/character/lumi-idle.svg > apps/web/public/characters/lumi/lumi-idle.svg
perl -pi -e 's/id="title"/id="lumi-idle-title"/; s/aria-labelledby="title"/aria-labelledby="lumi-idle-title"/' apps/web/public/characters/lumi/lumi-idle.svg
```

`lumi-read.svg`・`lumi-think.svg` も、`<title>` を含むすべての `id` が `lumi-{ポーズ}-` で始まることを確かめる。

### `apps/web/src/components/ui/Lumi.tsx`（新規）

```tsx
import Image from "next/image"

export type LumiPose = "idle" | "read" | "think"

const LUMI_SRC: Record<LumiPose, string> = {
  idle: "/characters/lumi/lumi-idle.svg",
  read: "/characters/lumi/lumi-read.svg",
  think: "/characters/lumi/lumi-think.svg",
}

export function Lumi({
  alt = "",
  className = "",
  isFloating = false,
  pose,
  size,
}: {
  alt?: string
  className?: string
  isFloating?: boolean
  pose: LumiPose
  size: number
}) {
  return (
    <Image
      unoptimized
      alt={alt}
      className={`shrink-0 select-none ${isFloating ? "motion-safe:animate-bob" : ""} ${className}`}
      draggable={false}
      height={size}
      src={LUMI_SRC[pose]}
      width={size}
    />
  )
}
```

### `VocabularySummaryPanel.tsx`（まだ単語が無いとき）

```tsx
  if (!hasAnyWord) {
    return (
      <section className="mt-8 flex flex-col items-center gap-6 rounded-xl border border-primary/40 bg-primary-wash px-6 py-6 text-center sm:flex-row sm:text-left">
        <Lumi pose="read" size={120} />
        <div>
          <h2 className="text-base font-semibold text-fg">まだ単語がありません</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            問題を解くと、読んだ本文の単語と調べた単語がここに並びます。
            <br />
            解答中に単語をタップして意味を調べると、その単語から先に出ます。
          </p>
          <ButtonLink className="mt-5" href="/passages">問題一覧へ</ButtonLink>
        </div>
      </section>
    )
  }
```

### `PassageList.tsx`（0 件のとき）

```tsx
      <div className={`mt-6 rounded-xl border border-dashed border-line-strong px-6 py-12 text-center transition-opacity ${isClearing ? "opacity-60" : ""}`}>
        <Lumi className="mx-auto" pose={isFiltered ? "think" : "read"} size={120} />
        <p className="mt-4 text-base font-medium text-fg">{isFiltered ? "条件に合う問題がありません" : "公開中の問題はまだありません"}</p>
```

（その下の説明の文と「絞り込みを解除する」は step3 の後のまま。）

### `components/features/home/BoardPlaceholder.tsx`（step7 が先にマージされているときだけ）

step7 の `BoardPlaceholder` の、ルミを置く場所（`<div className="grid size-24 place-items-center" />`）を次にする。

```tsx
        <Lumi isFloating pose="idle" size={96} />
```

### `app/mock/ui/UiCatalog.tsx`（「ルミ」の欄）

最後の `Panel` の後に足す。

```tsx
      <Panel>
        <h2 className="text-base font-semibold text-fg">ルミ</h2>
        <div className="mt-5 flex flex-wrap items-end gap-6">
          <Lumi isFloating pose="idle" size={120} />
          <Lumi pose="read" size={120} />
          <Lumi pose="think" size={120} />
          <Lumi pose="idle" size={48} />
          <Lumi pose="idle" size={32} />
        </div>
      </Panel>
```

### `kenttaki-bot.lottie` を消す

```bash
git rm apps/web/public/kenttaki-bot.lottie
```

## 動作確認

```bash
for f in apps/web/public/characters/lumi/*.svg; do printf "%s %s\n" "$(gzip -c "$f" | wc -c)" "$f"; done
grep -ho 'id="[^"]*"' apps/web/public/characters/lumi/*.svg | grep -v 'id="lumi-'
grep -rn "kenttaki-bot" apps/web
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

- 1 つめ：どれも 3072 バイト以下（gzip 後 3KB 以下）
- 2 つめ・3 つめ：何も返さない（`id` がすべて `lumi-` で始まる、ロボットの参照が無い）

表示の計算を足さないので、テストは足さない。

before / after を `docs/screenshots/web-lumi-character/{before,after}-{番号}-{画面}-{1280,375}.png` に撮る。

| 番号 | 画面 | 状態 |
| --- | --- | --- |
| 01 | `/vocabulary` | bob（まだ単語が無い） |
| 02 | `/passages` | 絞り込みの結果が 0 件 |
| 03 | `/passages` | 公開中の問題が無い（dev DB の公開中を 0 件にした状態） |
| 04 | `/` | ボードの場所（step7 がマージ済みのときだけ） |
| 05 | `/mock/ui` | 「ルミ」の欄（after だけ） |

Lighthouse（モバイル、本番ビルド）で `/vocabulary`（bob）と `/passages` の LCP を、置く前（main）と置いた後で比べて PR に載せる。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | bob、何もしない | `/vocabulary` を開く | 本を読むルミ（120px）と「まだ単語がありません」「問題一覧へ」 |
| 正常 | alice | `/passages` で、どの問題にも当たらない絞り込み（例：Hard と、公開中の問題に無いタグ） | 考えるルミと「条件に合う問題がありません」「絞り込みを解除する」 |
| 空 | alice、`passages` テーブルの公開中を 0 件にした dev DB | `/passages` | 本を読むルミと「公開中の問題はまだありません」（解除のボタンは出ない） |
| reduced motion | alice | OS の「視差効果を減らす」をオンにして、`/mock/ui`（とホーム）を開く | 待機のルミが揺れない。オフに戻すと 2.4s で上下に揺れる |
| エラー（読み込めない） | alice | 開発ツールで `/characters/lumi/lumi-read.svg` の通信を止めて `/vocabulary`（bob） | ルミの場所が空いたまま（`alt` が空なので文字は出ない）で、文とボタンは崩れない |
| 出さない画面 | alice | 解答・単語帳の 1 回分・設定・開始確認 | ルミが出ない（B8） |

データの戻し方：公開中を 0 件にした場合は `pnpm --filter api db:seed:sample-passages` で戻す。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 3 か所でキャラクターが出る。reduced motion で動かない | 上のスクリーンショットと D3 の「reduced motion」。ホームのボードの場所は、step7 との後先で置いた方の PR で確かめる |
| キャラクターの素材がファーストビューの読み込みを遅らせない（Lighthouse の LCP が置く前より悪くならない） | Lighthouse の比較を PR に載せる |
| ★ SVG が 1 枚 gzip 後 3KB 以下で、`id` がすべて `lumi-` で始まる | 上のコマンド |
| ★ `kenttaki-bot.lottie` が無い | 上の grep と `git status` |

## 次の step での利用

- **step7（M1-7 ホームの器）**: この step が先にマージされていれば、`BoardPlaceholder` に `<Lumi isFloating pose="idle" size={96} />` を置く
- **M2-5（ホームのボード）**: 現在地のマスの上にルミ（`idle`、84〜96px）。`sleepy`（今日まだ学習していない夜）を足す
- **M2-6（ジャンプの演出）**: `lumi-jump.svg` を足し、`idle` と差し替えて跳ぶ。紙吹雪の dotLottie の再生の仕組み（遅れて読む・reduced motion・失敗で静止画）をここで作る
- **M2-7（結果・ふりかえり）**: `cheer`・`oops` を足し、表情に意味があるので `alt` を付ける
- **M5-2（上限の案内）**: 励ますルミ
- **意図的に省いたもの**: dotLottie の再生、しっぽの明滅、顔だけの版（`lumi-face-*`）、`jump`・`sleepy` の配置
