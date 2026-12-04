# step15: ルミの画像を 3D の WebP に差し替える（M1-15）

48px を超えて表示するルミを、3D のモデルから書き出した WebP（M1-13・M1-14）にする（O12・D47 (1)）。`components/ui/Lumi.tsx` が、`size`（width / height の属性。読み込む前に取る場所）で絵のファイルを選ぶ。48 以下は今の SVG、120 以下は `lumi-{ポーズ}-240.webp`、それより大きければ `lumi-{ポーズ}-480.webp`。あわせて `LumiPose` を、M1-13・M1-14 が書き出した 11 のポーズに広げ、後の step（M2-5・M2-6・M2-7・M2-10・M3）がポーズを選ぶだけで使えるようにする。

この step で画面の構成は変えない。今ルミが出る 3 か所（ホームのボードの場所・単語帳が空・問題が 0 件）の絵が、手書きの SVG から 3D の絵に替わる。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 今ルミが出る場所（main、2026-12-04）

| 場所 | 部品 | `size`（属性） | 表示の大きさ | この step の後の絵 |
| --- | --- | --- | --- | --- |
| ホームのボードの場所 | `BoardPlaceholder` → `Lumi`（`isEager`・`isFloating`、`idle`） | 96 | 96px | `lumi-idle-240.webp` |
| 単語帳が空 | `VocabularySummaryPanel` → `EmptyStateLumi`（`read`） | 120 | 640px 未満 64px（`size-16`）、以上 120px（`sm:size-30`） | `lumi-read-240.webp` |
| 問題が 0 件（絞り込みあり・なし） | `PassageList` → `EmptyStateLumi`（`think`・`read`） | 120 | 同上 | `lumi-think-240.webp`・`lumi-read-240.webp` |

48px 以下で出す場所は今は無い。今ある 3 つの SVG（`idle`・`read`・`think`）は消さずに残し、48px 以下で使う（O12）。

### 呼び出す API

なし。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/components/ui/lumi-src.ts`（新規） | `LUMI_POSES`・`LumiPose`・`LUMI_SVG_POSES`・`resolveLumiSrc(pose, size)` |
| `apps/web/src/components/ui/Lumi.tsx` | `LUMI_SRC` の SVG の表をやめ、`resolveLumiSrc` で選ぶ。`LumiPose` は `lumi-src.ts` から読む |
| `apps/web/test/components/ui/lumi-src.test.ts`（新規） | `resolveLumiSrc` の境目（48・49・120・121）と、SVG の無いポーズの 48 以下 |
| `apps/web/test/components/ui/Lumi.test.tsx` | ポーズごとに 240・480 の WebP があり大きさの上限以内、48 以下で使うポーズに SVG がある、空の状態が WebP を指す、を確かめる形に変える |
| `docs/screenshots/web-lumi-3d-images/` | before / after と画面録画 |

`apps/web/public/characters/lumi/` の WebP は M1-13・M1-14 が書き出したものをそのまま使う。この step では書き出さない（ロードマップの「ぶつかりやすい場所」。書き出しの道具だけが書く）。

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ルミの見た目 | M1-14 の PR の比較の画像（暗い地・黄緑の地・紙の地 × 64 / 96 / 160px） | 3D の絵と SVG が「同じキャラクターに見える」とデザイナとディレクタが確かめた絵を使う |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-13（#184） | `lumi-{idle,jump,cheer}-{240,480}.webp` | 前提（マージの後に着手） |
| M1-14 | `lumi-{read,think,sleepy,oops,celebrate,proud,look-up-left,look-up-right}-{240,480}.webp` | 前提（マージの後に着手）。`wave` は M1-14 に無い（D64 (7)）ので `LumiPose` に入れない |
| M1-8（#170） | `Lumi`・`EmptyStateLumi`・`Lumi.test.tsx` | 変える |
| M2-5・M2-6・M2-7・M2-10 | `Lumi.tsx` | この step を先にマージする（ロードマップの「ぶつかりやすい場所」）。後の step はポーズを選ぶだけ |

## 処理フロー

```mermaid
flowchart LR
    caller["Lumi を使う部品<br/>pose・size"] --> resolve["resolveLumiSrc(pose, size)"]
    resolve --> small{"size ≤ 48"}
    small -- "はい・SVG がある" --> svg["/characters/lumi/lumi-{pose}.svg"]
    small -- "はい・SVG が無い" --> webp240["lumi-{pose}-240.webp"]
    small -- "いいえ" --> mid{"size ≤ 120"}
    mid -- "はい" --> webp240
    mid -- "いいえ" --> webp480["lumi-{pose}-480.webp"]
    svg & webp240 & webp480 --> image["next/image（unoptimized）<br/>width・height = size"]
```

### 処理の流れ

1. `lumi-src.ts` に、書き出したポーズの一覧 `LUMI_POSES`（11 個）と、SVG がある `LUMI_SVG_POSES`（`idle`・`read`・`think`）を置く
2. `resolveLumiSrc(pose, size)` が、`size` とポーズから絵のパスを 1 つ返す
3. `Lumi` は今と同じく `next/image`（`unoptimized`）で描き、`src` だけを `resolveLumiSrc` から取る。`alt`・`isEager`・`isFloating`・`className` の扱いは変えない
4. テストで、11 のポーズの 240・480 の WebP がリポジトリにあり大きさの上限以内であること、48 以下で SVG を選ぶポーズの SVG があることを確かめる

## 設計方針

- **選ぶ基準は `size`（属性）にする**。表示の大きさは `className` の `size-*` で画面の幅ごとに変わる（空の状態は 64px と 120px）が、属性の `size` はその上限なので、上限で選べばどの幅でも足りる。`size` を 2 倍の密度の画面で足りる大きさ（120 以下なら 240px の絵）にそろえる（ロードマップの M1-15・D47 (1)）
- **48 以下は SVG、48 を超えれば WebP**（D47 (1)。O12 の「96px 以上」を、ボードの 84px・進捗の 72px・解説書の 64px も含めるように広げた）。ボードのルミは M2-6 で 3D のジャンプのコマ送りと並ぶので、跳ぶ前後で絵が替わらないように 48 を超えるものは 3D にそろえる
- **SVG の無いポーズを 48 以下で使ったら、240 の WebP を縮めて出す**。型で禁じる方法（`size` の範囲とポーズの組を型にする）は呼び出しが読みにくくなるので採らない。今 48 以下で使う場所は無く、使うときに SVG を足すかを決める
- **3 倍の密度の画面では 96〜120px の表示が少しぼける**（240px の絵を最大 1.5 倍に広げる）。`next/image` の `unoptimized` では `srcSet` を渡せず、`<img>` を直接書くと lint（`@next/next/no-img-element`）に当たるので、この step ではロードマップの選び方のままにする。375px の 3 倍の密度（`deviceScaleFactor: 3`）で撮ったスクリーンショットで、デザイナとディレクタがぼけを許せるかを見る。許せなければ、120 以下でも 2.5 倍を超える密度の画面では 480 を選ぶ形を別の step で考える
- **ポーズの一覧は 1 か所（`lumi-src.ts`）に置き、`LumiPose` はそこから作る**。M1-8 の「ポーズを足すとテストに足すまで型エラーになる作り」（D31 (3)）は、テストが `LUMI_POSES` を回す形に変える（一覧に足せばテストが自動で全部のポーズを見る）
- **空の状態の LCP を悪くしない**。640px 以上では空の状態のルミが LCP の要素で、SVG（2〜6KB）から WebP（10〜11KB）に替わる。`isEager`（`loading="eager"`）は今のまま。Lighthouse で main より悪くなったら、`EmptyStateLumi` に `fetchPriority="high"` を足して測り直す
- **書き出したファイルを手で直さない**。絵がおかしければ M1-13・M1-14 の書き出しの道具（`packages/character-3d`）を直して、そのポーズだけを `--only` で書き出し直す（D64 (4)）

## 対応内容

### `apps/web/src/components/ui/lumi-src.ts`（新規）

```ts
export const LUMI_POSES = [
  "celebrate",
  "cheer",
  "idle",
  "jump",
  "look-up-left",
  "look-up-right",
  "oops",
  "proud",
  "read",
  "sleepy",
  "think",
] as const

export type LumiPose = (typeof LUMI_POSES)[number]

/**
 * 手書きの SVG があるポーズ。48px 以下ではこれを使う（O12）
 */
const LUMI_SVG_POSES: readonly LumiPose[] = ["idle", "read", "think"]

const SVG_MAX_SIZE = 48

const WEBP_240_MAX_SIZE = 120

export const resolveLumiSrc = (pose: LumiPose, size: number): string => {
  if (size <= SVG_MAX_SIZE && LUMI_SVG_POSES.includes(pose)) return `/characters/lumi/lumi-${pose}.svg`
  return `/characters/lumi/lumi-${pose}-${size <= WEBP_240_MAX_SIZE ? 240 : 480}.webp`
}

export const forTesting = { LUMI_SVG_POSES }
```

- `WEBP_240_MAX_SIZE` の上の `/** */` に「240px の絵が 2 倍の密度の画面で足りる表示の大きさの上限」を書く
- `LUMI_SVG_POSES` はテストで「48 以下で使うポーズに SVG がある」を確かめるためにだけ export するので、ファイルの末尾の `forTesting` にまとめる（ルートの `CLAUDE.md`）

### `apps/web/src/components/ui/Lumi.tsx`

```tsx
import Image from "next/image"

import { type LumiPose, resolveLumiSrc } from "./lumi-src"

export type { LumiPose }
```

```tsx
    <Image
      unoptimized
      alt={alt}
      className={`shrink-0 select-none ${isFloating ? "motion-safe:animate-bob" : ""} ${className}`}
      draggable={false}
      height={size}
      loading={isEager ? "eager" : "lazy"}
      src={resolveLumiSrc(pose, size)}
      width={size}
    />
```

`LUMI_SRC`（SVG の表）は消す。`EmptyStateLumi` は変えない（`size={120}` なので 240 の WebP を選ぶ）。

### `apps/web/test/components/ui/lumi-src.test.ts`（新規）

```ts
import { forTesting, LUMI_POSES, resolveLumiSrc } from "@/components/ui/lumi-src"

const { LUMI_SVG_POSES } = forTesting

describe("resolveLumiSrc", () => {
  describe("正常系", () => {
    it("48 以下で SVG があるポーズは SVG を選ぶ（境界値）", () => {
      expect(resolveLumiSrc("idle", 48)).toBe("/characters/lumi/lumi-idle.svg")
    })

    it("49〜120 は 240px の WebP を選ぶ（境界値）", () => {
      expect(resolveLumiSrc("idle", 49)).toBe("/characters/lumi/lumi-idle-240.webp")
      expect(resolveLumiSrc("read", 120)).toBe("/characters/lumi/lumi-read-240.webp")
    })

    it("121 以上は 480px の WebP を選ぶ（境界値）", () => {
      expect(resolveLumiSrc("celebrate", 121)).toBe("/characters/lumi/lumi-celebrate-480.webp")
    })

    it("SVG があるポーズは、M1-8 で SVG を描いた 3 つ", () => {
      expect([...LUMI_SVG_POSES].sort()).toEqual(["idle", "read", "think"])
      expect(LUMI_SVG_POSES.every(pose => LUMI_POSES.includes(pose))).toBe(true)
    })
  })

  describe("異常系", () => {
    it("SVG の無いポーズを 48 以下で使うと、240px の WebP を縮めて出す", () => {
      expect(resolveLumiSrc("sleepy", 32)).toBe("/characters/lumi/lumi-sleepy-240.webp")
    })
  })
})
```

### `apps/web/test/components/ui/Lumi.test.tsx`

今のテストのうち、次を変える。ほかの「alt」「遅れて読み込む」「isEager」「isFloating は motion-safe:」のテストはそのまま残す。

| 今のテスト | 変えた後 |
| --- | --- |
| `POSES`（`Record<LumiPose, true>` から作る） | `LUMI_POSES` を回す |
| 「%s は lumi-{ポーズ}.svg を指し、SVG の id はすべて lumi-{ポーズ}- で始まる」 | 対象を `LUMI_SVG_POSES` にし、`size={48}` で描いて SVG を指すことを確かめる。id と参照と gzip 3KB のテストも `LUMI_SVG_POSES` で回す |
| （新規） | `LUMI_POSES` の 11 のポーズすべてで、`public/characters/lumi/lumi-{ポーズ}-240.webp` と `-480.webp` があり、240 が 12KB・480 が 32KB 以下（紙吹雪のある `celebrate` は 14KB・38KB。D64 (3)）。上限の値は M1-13 の `packages/character-3d` の上限と同じにし、テストのファイルに値を写す理由（web は character-3d の package に依存しない）を `/** */` に書く |
| 「空の状態のルミは、遅らせずに読み込み…」の `src` | `/characters/lumi/lumi-think-240.webp` |

```ts
it.each(LUMI_POSES)("%s の 240px と 480px の WebP があり、大きさの上限以内", (pose) => {
  const limits = pose === "celebrate" ? { 240: 14 * 1024, 480: 38 * 1024 } : { 240: 12 * 1024, 480: 32 * 1024 }
  for (const width of [240, 480] as const) {
    const file = path.join(PUBLIC_DIR, `characters/lumi/lumi-${pose}-${width}.webp`)
    expect(fs.statSync(file).size).toBeLessThanOrEqual(limits[width])
  }
})
```

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `apps/web/test/components/ui/lumi-src.test.ts` | 48・49・120・121 の境目、SVG の無いポーズの 48 以下 |
| `apps/web/test/components/ui/Lumi.test.tsx` | 11 のポーズの WebP の有無と大きさ、SVG の 3 つの id・参照・gzip、空の状態の `src`・`loading`、alt、揺れが `motion-safe:` だけ |

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（ホーム） | bob（初めて） | 375×667 と 1280×800 で `/` | ボードの場所に 3D の `idle`（96px）。揺れる。コンソールの error 0、通信で `lumi-idle-240.webp` を 1 回読む |
| 正常（単語帳が空） | bob | 375×667 と 1280×800 で `/vocabulary` | 3D の `read`。375px で 64px、1280px で 120px。主要ボタンがファーストビューに入る（D31 (1)） |
| 正常（問題が 0 件） | alice | `/passages?tag=<無いタグ>` | 3D の `think` と「絞り込みを解除する」 |
| 境界（3 倍の密度） | bob | `deviceScaleFactor: 3` の 375×667 で `/vocabulary` と `/` | 絵のぼけを、SVG の before と並べてデザイナとディレクタが見る（設計方針） |
| 境界（reduced motion） | bob | `prefers-reduced-motion: reduce` で `/` | ホームのルミが揺れない |
| 境界（読み込めない） | bob | 開発ツールで `*.webp` の通信を止めて `/vocabulary` | 壊れた画像の枠が出る（D31 (2) と同じく、静的なファイルなのでそのままにする）。ほかの文字とボタンは出る |

データの戻し方：DB を変えない。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 今ルミが出る全部の場所（上の表の 3 か所）で、48px を超えるものが 3D の絵になる。48px 以下で出す場所は今は無く、`resolveLumiSrc` のテストで SVG を選ぶことを確かめる | D3 の「正常」3 つのスクリーンショット（375px・1280px、before / after）と `lumi-src.test.ts` |
| 11 のポーズの 240・480 の WebP があり、上限（12KB・32KB、`celebrate` は 14KB・38KB）以内 | `Lumi.test.tsx` |
| 空の状態とホームの LCP が main より悪くならない（640px 以上では空の状態のルミが LCP の要素） | 本番ビルドの Lighthouse（モバイル）を main と PR で 3 回ずつ、`/`・`/vocabulary`（bob）・`/passages?tag=<無いタグ>` の中央値を PR に載せる（C11 の測り方） |
| **D4（D44）**：本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、ルミの出る画面（ホームの待機の揺れを含む）を通常と reduced motion の両方、375px と 1280px で画面録画（mp4 / webm / GIF）して PR に載せる。相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる | 録画と、PR 本文の「相互レビューの記録」・ディレクタの判定 |
| 3 倍の密度の画面のぼけを、デザイナとディレクタが見て許せる | 境界（3 倍の密度）のスクリーンショット |
| ★ `apps/web` の依存に `three` が無い（O12） | `pnpm --filter web why three` が何も返さない |
| ★ 書き出したファイルを手で変えていない | `git diff main -- apps/web/public/characters/` が空 |

## 次の step での利用

- **M2-5（ボード）**: 現在地のルミ（84px）に `idle`、夜は `sleepy`（240 の WebP）
- **M2-6（ジャンプ）**: 跳ぶ前後の静止画は `idle`、シートが読めないときの差し替えは `jump`。報酬のマスで `look-up-left`・`look-up-right`、ユニットを終えた後に `celebrate`
- **M2-7（結果・ふりかえり）**: `celebrate`（全問正解）・`cheer`（半分以上）・`oops`（半分未満）。結果画面で 120px を超えて出すなら 480 の WebP
- **M2-10（節目）**: `proud`
- **M3（文法）**: 章の扉の `read`、絞り込みが 0 件の `think`
- **意図的に省いたもの**: `wave` ほか、M1-14 に無いポーズ（使う step で書き出してから `LUMI_POSES` に足す）。48px 以下の SVG を 3D の見た目に描き直すこと（O12 で SVG を残す）。3 倍の密度の画面のために 480 を選ぶ形（設計方針）
