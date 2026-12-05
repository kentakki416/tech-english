# step9: 読み込み中の表示（M1-9）

API を待つ間に反応が無い状態をなくす。ホーム・読解の一覧・開始確認・結果・単語帳のトップ・進捗の 6 画面に `loading.tsx`（画面と同じ形の骨組み）を置き、読み込み後にレイアウトがずれない（CLS 0.1 以下）ようにする。骨組みが別のページに漏れないように、読解の一覧と進捗のページはルートグループ `(list)`・`(overview)` に入れ、「続きから」の行き先の `/passages/random` と `/progress/history` にもそれぞれの骨組みを置く（[README の「loading.tsx の置き方」](../README.md#loadingtsx-の置き方)）。

ナビは step5 のグループのレイアウトにあり、ページを移っても描き直されないので、骨組みは本文の場所だけに出る。2 秒遅らせて確かめるために、開発のときだけ効く API の遅延（`DEV_API_DELAY_MS`）を足す。

品質ゲートの B4 の 3 つの状態のうち、この step は「読み込み中」だけを作る。「エラー」（root の `error.tsx` の「再読み込み」がデータを取り直さない件と、既定のパレットの残り。D18 (3)・D50 (2)・D55 (3)）は M1-9a で直す（decisions.md の D57）。この step では `error.tsx` を触らない。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
  - [骨組みの部品と開発の遅延](#骨組みの部品と開発の遅延)
  - [各画面の loading.tsx](#各画面の-loadingtsx)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | 置く場所 | 骨組みの形 |
| --- | --- | --- |
| `/` | `app/(with-nav)/(home)/loading.tsx` | 今日のパネル（見出し・主要ボタン・下の文 1 行・行 3 つ〈連続学習日数・週の目標・今日の単語の復習〉）とボードの場所 |
| `/passages` | `app/(with-nav)/passages/(list)/loading.tsx` | 見出しとボタン・絞り込みの列（難易度と並べ替え・タグ）・件数・行 6 つ |
| `/passages/[id]` | `app/(with-nav)/passages/[id]/loading.tsx` | 戻るリンク・題のカード・4 つの数・説明・開始のボタン（640px 未満は張り付いた区画 `BottomActionBar` の中） |
| `/passages/random` | `app/(with-nav)/passages/random/loading.tsx` | 開始確認と同じ（再び export する） |
| `/attempts/[id]/result` | `app/attempts/[id]/result/loading.tsx` | 上部バー（1024px 以上はボタン 3 つ）・本文の列・結果のパネル（スコアの四角・数・時間・設問の行）・1024px 未満の下のボタンの区画 |
| `/vocabulary` | `app/(with-nav)/vocabulary/loading.tsx` | 見出し・今日の分のパネル（数 2 つ・ボタン・カード）・下の数と説明 |
| `/progress` | `app/(with-nav)/progress/(overview)/loading.tsx` | 名前の行とボタン 2 つ・カレンダー・下の 2 枠・右のパネル |
| `/progress/history` | `app/(with-nav)/progress/history/loading.tsx` | 見出し・日付の見出しと行 3 つの塊 2 つ |

### 呼び出す API

なし（骨組みは API を呼ばない）。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/components/ui/Skeleton.tsx`（新規） | `Skeleton`（灰色の箱。角丸は `radius` で選ぶ）・`LoadingStatus`（読み上げ） |
| 上の 8 つの `loading.tsx`（新規） | 各画面の骨組み |
| `app/(with-nav)/passages/page.tsx` → `app/(with-nav)/passages/(list)/page.tsx` | `git mv` だけ（中身と URL は変えない） |
| `app/(with-nav)/progress/page.tsx` → `app/(with-nav)/progress/(overview)/page.tsx` | `git mv` だけ（中身と URL は変えない） |
| `apps/web/src/libs/dev-api-delay.ts`（新規） | `resolveDevApiDelayMs`・`waitForDevApiDelay` |
| `apps/web/src/libs/api-client.ts` | API を呼ぶ前に開発の遅延を待つ |
| `apps/web/src/env.ts` | `DEV_API_DELAY_MS`（既定 0） |
| `turbo.json` | `dev` の `passThroughEnv` に `DEV_API_DELAY_MS`（turbo は strict の env で動き、ルートの `pnpm dev` では足さないと web に届かないため） |
| `apps/web/test/libs/dev-api-delay.test.ts`（新規） | テスト |
| `apps/web/test/app/loading-skeletons.test.tsx`（新規） | 8 つの骨組みが読み込み中を 1 回だけ読み上げ、ほかの文字を出さない |
| `docs/screenshots/web-loading-skeletons/` | 骨組みと読み込み後 |

## 参考モック

モックなし（骨組みは各画面の外枠をなぞる。正は各画面の実装）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step3（M1-3） | `Panel`（骨組みの外枠を画面と同じにする） | 前提 |
| step5（M1-5） | `(with-nav)` のグループ | 前提（置く場所） |
| step6（M1-6） | `/progress`・`/progress/history` | 前提 |
| step7（M1-7、#179 でマージ済み） | ホームのレイアウトと `(with-nav)/(home)/`、`TodayPanel`・`BoardPlaceholder` | 前提（ホームの骨組みはホームの形に合わせる）。#179 の 3 回目で今日のパネルの「挑戦中の問題」の行を外した（D53 (1)）ので、行は 3 つ |
| step12a（M1-12a、#181） | 開始確認の `BottomActionBar`（張り付いている間の淡い地・再開の 1 行 `ResumeSummary`・Tab で区画の上まで送る） | 前提。開始確認の骨組みは #181 のマージの後の形に合わせる（#181 の前に作った骨組みは、#181 の後に 375px で並べて見直す） |
| learning-path の step5a（M2-5a、#183） | ホームの「挑戦を続ける」の下の文（題と期限までの残り） | 触るファイルは重ならない。下の文は挑戦中があると 2 行以上に伸びるので、骨組みは挑戦中が無いとき（1 行）に合わせる |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant L as (with-nav)/layout（ナビ）
    participant S as loading.tsx（骨組み）
    participant P as page.tsx
    participant C as apiClient
    participant API as Express API

    U->>L: 「読解」を押す
    L-->>U: ナビはそのまま
    S-->>U: 一覧の骨組み（すぐ出す）と「読み込んでいます」
    P->>C: passageApi.getList
    C->>C: development で DEV_API_DELAY_MS を待つ
    C->>API: GET /api/passage
    API-->>P: 一覧
    P-->>U: 骨組みと同じ場所に一覧（ずれない）
```

### 処理の流れ

1. `Skeleton`（灰色の箱。reduced motion では明滅しない）と `LoadingStatus`（読み上げの「読み込んでいます」）を作る
2. 各画面の `loading.tsx` を、その画面と同じ外枠（`main` の幅・余白・列）と、要素の高さで作る
3. 読解の一覧と進捗の `page.tsx` を、それぞれグループ `(list)`・`(overview)` に移し、その中に骨組みを置く（子のページに一覧・進捗の骨組みを出さない）。`/passages/random` は開始確認の骨組みを再び export する（「続きから」の行き先なので、選んでいる間も開始確認の形を出す）
4. `env.ts` に `DEV_API_DELAY_MS` を足し、`apiClient` が API を呼ぶ前に、`NODE_ENV` が `development` のときだけ待つ
5. `DEV_API_DELAY_MS=2000` で dev を起動し、8 つの画面で骨組みが出ること、読み込み後のずれ（CLS）が 0.1 以下であることを測る

## 設計方針

- **`loading.tsx` はページだけを入れたグループに置く**。`loading.tsx` はその場所の下のすべてのページの読み込みにも使われ、子のページが自分の `loading.tsx` を持っていても、親の骨組みが先に出ることがある（2026-12-04 の実装で、`passages/loading.tsx` に置くと、本番のビルドで `/passages/119` を直接開いたときに一覧の骨組みが 350〜570ms 出てから開始確認の骨組みに替わった）。そのため、ホームをグループ `(home)` に置いた（step7）のと同じく、読解の一覧を `passages/(list)/`、進捗を `progress/(overview)/` に入れ、骨組みをその中に置く。グループは URL に出ないので、URL・リンク・`revalidatePath` は変えない
- **`/passages/random` と `/progress/history` にもそれぞれの骨組みを置く**。`/passages/random` は問題を選んでから開始確認へ移るので、選んでいる間も開始確認と同じ形を出す（再び export する）。`/progress/history` は進捗から移る先で、待つ間に履歴の形を出す。ロードマップの 6 画面に 2 つ足すのはこのため
- **骨組みは画面と同じ外枠で作る**。`main` のクラス（幅・余白・grid の列）を画面からそのまま写し、カードは `Panel` を使う。要素の高さ（主要ボタン 54px と厚み 5px、今日のパネルの行 56px〈`min-h-14`〉など）を画面にそろえ、読み込み後にずれない。内容で高さが変わる所（ホームの主要ボタンの下の文は挑戦中があると題と期限が入って 2 行以上になる、単語帳の取得に失敗すると「今日の単語の復習」の行が出ない、など）は、出ないことが多い方（挑戦中が無い・行が出る）に合わせる
- **640px 未満の開始確認では、開始のボタンの骨組みも `BottomActionBar` で包む**。読み込み後の主要ボタンは下のタブの上に張り付く（M1-12・M1-12a）ので、骨組みのボタンがカードの下端（ファーストビューの外）にあると、読み込みの瞬間にボタンが画面の下から飛んでくる。`BottomActionBar` は Client Component だが、`loading.tsx` から使ってよい
- **骨組みが画面と合っているかは、CLS だけでなく位置で確かめる**。Suspense が骨組みを中身に差し替えるときに入る要素は新しい要素なので、レイアウトシフトとして数えられない（形が合っていなくても CLS は 0 に近い）。CLS は読み込み後のずれ（フォント・画像・hydration）を見るのに使い、骨組みの形は、同じ幅で骨組みと読み込み後を並べた画像と、主要ボタン（ホーム・開始確認）と見出しの上端の位置の差で確かめる
- **読み上げには「読み込んでいます」を 1 回だけ伝える**（`role="status"` の `sr-only`）。灰色の箱は `aria-hidden`
- **明滅は `motion-safe:animate-pulse`**。`prefers-reduced-motion` では止まり、灰色の箱だけを出す（C8）
- **開発の遅延は web の `apiClient` で入れる**。データの取得は Server Component（サーバー）で行うので、ブラウザの開発ツールの通信の制限では遅らせられない。`NODE_ENV` が `development` のときだけ効き、既定は 0 なので、本番と普段の開発には影響しない。api の側に遅延を入れる案は、api と mobile の動きを変えるので採らない
- **角丸は `radius` の props で選ぶ**。`className` に `rounded-*` を足すと、部品の既定の角丸と同じ性質を 2 つのクラスで決めることになり、どちらが効くか読めないため（step3 の「同じ CSS の性質を決めるクラスを 2 つ付けない」）
- 骨組みに文言（見出しの文字など）は出さない。読み込み後と文字が入れ替わるときに、ちらつきとずれの元になるため
- **骨組みを流し始めた後の `notFound()` と `redirect()` は、HTTP の status を変えられない**。`loading.tsx` があると、ページが API を待つ前に 200 で骨組みを流すので、無い問題・無い挑戦の URL は 404 ではなく 200（`noindex` の meta が入る）で 404 の画面を出し、`/passages/random`・セッション切れの移動は 307 ではなくブラウザの側で移る。画面と行き先は変わらず、どのページもログインの後の画面で検索の対象にしないので、骨組みを出す方を採る（実装の PR で main と本番のビルドの status を比べた）
- 開始確認の題は、`collected` の問題の題（589 件）を読み込み後の画面に入れて測ると、640px 以上は 82% が 1 行、375px は 1 行 47%・2 行 40%・3 行以上 13% だった。行の差の合計が最も小さい形（640px 以上は 1 行、640px 未満は 2 行）に合わせる。2 行の題は 640px 以上で「開始する」が 35px 下に出る
- 横に並ぶ箱（読解の一覧の説明の文とボタン）は、読み込み後と同じ幅にする。足した幅が列に入らない幅で、読み込み後と同じく次の行に落ちるようにするため
- 記録の無い人（初めての人）の進捗・単語帳・学習履歴は空の状態になり、骨組み（記録がある形）と主要ボタンの場所が違う。進捗は、骨組みの右上のボタンの箱に対し、読み込み後は「最初の 1 問を解いてみましょう」のカードの中に「ランダムに 1 問解く」が出る（375px で 173px 下、1280px で右上からカードの中へ）。単語帳は 375px で 107px・1280px で 40px 違い、学習履歴の空の状態の「問題一覧」には当たる箱が無い（見出しはどれも 0〜2px）。初めての人が開く回数は少なく、飛んだ先で次の行動が示されるので、記録のある形に合わせたままにする
- 内容で形が変わる単語帳は、今日の分がある形に合わせる。今日の分を終えた形（「今日の分は終わりました」）は左の列が低く、640px 以上では「今日の分」の見出しが 16〜24px、ボタンが 12〜20px 下に出る（375px は 4px 以内）

## 対応内容

### 骨組みの部品と開発の遅延

#### `apps/web/src/components/ui/Skeleton.tsx`（新規）

```tsx
import { defineClassNames } from "@/libs/class-names"

/**
 * 角丸は className ではなく radius で選ぶ。className に rounded-* を足すと、部品の既定の角丸と同じ性質を 2 つのクラスで決め、どちらが効くか読めないため
 */
type SkeletonRadius = "card" | "control" | "full" | "md" | "xl"

const RADIUS_CLASS: Record<SkeletonRadius, string> = defineClassNames({
  card: "rounded-card",
  control: "rounded-control",
  full: "rounded-full",
  md: "rounded-md",
  xl: "rounded-xl",
})

/**
 * 読み込み中の灰色の箱。読み上げは LoadingStatus に任せるので、箱は読ませない。
 * 箱は block なので、flex の子でない箱に margin を付けると、上下の隣の要素の margin と重なって読み込み後より詰まる。
 * 読み込み後のリンクやボタン（inline の要素）が上下に行の余白や厚みを持つ分は、flex の子でなければ包みの padding で取る
 */
export function Skeleton({ className, radius = "md" }: { className: string, radius?: SkeletonRadius }) {
  return <span aria-hidden className={`block bg-raised motion-safe:animate-pulse ${RADIUS_CLASS[radius]} ${className}`} />
}

export function LoadingStatus() {
  return <p className="sr-only" role="status">読み込んでいます</p>
}
```

#### `apps/web/src/libs/dev-api-delay.ts`（新規）

```ts
export const resolveDevApiDelayMs = (nodeEnv: string, delayMs: number): number => (nodeEnv === "development" ? delayMs : 0)

export const waitForDevApiDelay = async (delayMs: number): Promise<void> => {
  if (delayMs <= 0) return
  await new Promise(resolve => setTimeout(resolve, delayMs))
}
```

#### `apps/web/src/env.ts`

`API_URL` の次に足す（コメントに「開発のときだけ、API を呼ぶ前に待つミリ秒。読み込み中の表示を確かめるため」と書く）。

```ts
  DEV_API_DELAY_MS: z.coerce.number().int().min(0).max(10000).default(0),
```

#### `apps/web/src/libs/api-client.ts`

```ts
import { env } from "@/env"

import { getAccessToken } from "./auth"
import { resolveDevApiDelayMs, waitForDevApiDelay } from "./dev-api-delay"

const API_BASE_URL = env.API_URL

const DEV_API_DELAY_MS = resolveDevApiDelayMs(env.NODE_ENV, env.DEV_API_DELAY_MS)
```

```ts
const fetchWithAuth = async (input: string, init: RequestInit): Promise<Response> => {
  await waitForDevApiDelay(DEV_API_DELAY_MS)
  const headers = await buildHeaders(init.headers)
  return fetch(`${API_BASE_URL}${input}`, { ...init, headers })
}
```

### 各画面の loading.tsx

#### `app/(with-nav)/(home)/loading.tsx`

```tsx
import { Panel } from "@/components/ui/Panel"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

export default function HomeLoading() {
  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <LoadingStatus />
      <Panel as="div" className="self-start lg:col-start-2 lg:row-start-1">
        <Skeleton className="h-7 w-48" />
        <div className="mt-4 pb-[5px]">
          <Skeleton className="h-[54px] w-full" radius="control" />
        </div>
        <Skeleton className="mx-auto mt-2 h-4 w-40" />
        <div className="mt-4">
          {[0, 1, 2].map(row => (
            <div key={row} className="flex min-h-14 items-center justify-between border-t border-line py-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </Panel>
      <Panel as="div" className="flex min-h-80 flex-col items-center justify-center gap-4 lg:col-start-1 lg:row-start-1">
        <Skeleton className="size-24" radius="full" />
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </Panel>
    </main>
  )
}
```

#### `app/(with-nav)/passages/(list)/loading.tsx`

```tsx
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

export default function PassagesLoading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <div className="flex flex-wrap items-end justify-between gap-4">
        {/**
          * 説明の文とボタンの箱は読み込み後と同じ幅（1 行の説明の文は 426px、ボタンは 179px）にする。
          * 足した幅が列に入らない 640〜740px では、読み込み後と同じくボタンが次の行に落ちる。
          * 説明の文は 640px 未満で 2 行に折れるので、そこでは列の幅まで縮める
          */}
        <div className="min-w-0">
          <Skeleton className="h-7 w-16" />
          <div className="mt-1 text-sm">
            <div className="flex h-[1lh] items-center">
              <Skeleton className="h-3.5 w-[426px] max-w-full" />
            </div>
            <div className="flex h-[1lh] items-center sm:hidden">
              <Skeleton className="h-3.5 w-40" />
            </div>
          </div>
        </div>
        <Skeleton className="mb-1 h-11 w-[179px]" radius="control" />
      </div>
      <div className="mt-6 space-y-3 border-b border-line pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1.5">
            {[0, 1, 2].map(chip => <Skeleton key={chip} className="h-[26px] w-16" radius="full" />)}
          </div>
          <Skeleton className="ml-auto h-5 w-28" />
        </div>
        <div className="flex gap-1.5 pb-1">
          {[0, 1, 2].map(chip => <Skeleton key={chip} className="h-[26px] w-20" radius="full" />)}
        </div>
      </div>
      <Skeleton className="mt-4 h-4 w-10" />
      <ul className="mt-2 divide-y divide-line">
        {[0, 1, 2, 3, 4, 5].map(row => (
          <li key={row} className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <Skeleton className="h-6 w-3/5" />
              <Skeleton className="mt-1.5 h-4 w-2/5" />
            </div>
            <Skeleton className="h-5 w-64" />
          </li>
        ))}
      </ul>
    </main>
  )
}
```

#### `app/(with-nav)/passages/[id]/loading.tsx`

```tsx
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

function StatCellSkeleton({ className }: { className: string }) {
  return (
    <div className={`px-6 py-4 sm:px-5 ${className}`}>
      <Skeleton className="h-4 w-12" />
      <Skeleton className="mt-1 h-7 w-16" />
    </div>
  )
}

export default function PassageStartLoading() {
  return (
    <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
      <LoadingStatus />
      <div className="py-0.5">
        <Skeleton className="h-5 w-24" />
      </div>
      <div className="mt-6 rounded-xl border border-line bg-surface">
        <div className="px-6 pt-6 pb-5 sm:px-8 sm:pt-8">
          <div className="py-1">
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="mt-3 h-[70px] w-4/5 sm:h-[35px]" />
        </div>
        {/**
          * 罫線は読み込み後の数の表と同じ所に引く（罫線の 1px も高さに入るため）
          */}
        <div className="grid grid-cols-2 border-y border-line sm:grid-cols-4">
          <StatCellSkeleton className="border-r border-line" />
          <StatCellSkeleton className="sm:border-r sm:border-line" />
          <StatCellSkeleton className="border-t border-r border-line sm:border-t-0" />
          <StatCellSkeleton className="border-t border-line sm:border-t-0" />
        </div>
        <ul className="space-y-1.5 px-6 py-6 text-sm leading-relaxed sm:px-8">
          {[0, 1, 2].map(line => (
            <li key={line} className="flex h-[2lh] flex-col justify-around sm:h-[1lh]">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-3/5 sm:hidden" />
            </li>
          ))}
        </ul>
        {/**
          * 640px 未満で、読み込みの瞬間に主要ボタンが画面の下から飛んでこないよう、読み込み後と同じ張り付く区画に置く
          */}
        <BottomActionBar className="px-6 pb-6 sm:px-8">
          <Skeleton className="mb-[5px] h-[54px] w-full" radius="control" />
        </BottomActionBar>
      </div>
    </main>
  )
}
```

#### `app/(with-nav)/passages/random/loading.tsx`

```tsx
export { default } from "../[id]/loading"
```

#### `app/attempts/[id]/result/loading.tsx`

```tsx
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

export default function ResultLoading() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <LoadingStatus />
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 sm:px-4">
        <Skeleton className="ml-2 h-5 w-20" />
        <div className="ml-auto hidden items-start gap-2 lg:flex">
          <Skeleton className="h-[34px] w-20" radius="control" />
          <Skeleton className="mb-[3px] h-[34px] w-28" radius="control" />
          <Skeleton className="mb-[3px] h-[34px] w-32" radius="control" />
        </div>
      </div>
      <div className="flex flex-1 flex-col-reverse lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_480px]">
        <div className="border-t border-line pt-8 pr-5 pb-5 pl-1 sm:px-6 lg:border-t-0 lg:px-10">
          <div className="mx-auto max-w-3xl space-y-3 pl-11 sm:pl-14">
            <Skeleton className="mb-6 h-4 w-80 max-w-full" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map(line => <Skeleton key={line} className="h-5 w-full" />)}
          </div>
        </div>
        <div className="bg-surface lg:border-l lg:border-line">
          <div className="border-b border-line px-5 pt-7 pb-6 sm:px-6">
            <div className="flex gap-2">
              {[0, 1, 2, 3].map(square => <Skeleton key={square} className="size-9" />)}
            </div>
            <Skeleton className="mt-4 h-[34px] w-36" />
            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 text-sm">
              <div className="col-span-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="mt-1 h-7 w-40" />
                <Skeleton className="mt-2 h-1.5 w-full" radius="full" />
              </div>
              {[2, 4].map(lineCount => (
                <div key={lineCount}>
                  <Skeleton className="h-4 w-16" />
                  <div className="mt-1">
                    {Array.from({ length: lineCount }, (_, line) => (
                      <div key={line} className="flex h-[1lh] items-center">
                        <Skeleton className="h-3.5 w-24" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="divide-y divide-line border-b border-line">
            {[0, 1, 2, 3].map(question => (
              <div key={question} className="px-5 py-4 sm:px-6">
                <Skeleton className="h-5 w-40" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="sticky bottom-0 z-10 flex gap-2 border-t border-line bg-surface/95 p-3 lg:hidden">
        <Skeleton className="mb-1 h-11 flex-1" radius="control" />
        <Skeleton className="mb-1 h-11 flex-1" radius="control" />
      </div>
    </div>
  )
}
```

#### `app/(with-nav)/vocabulary/loading.tsx`

```tsx
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

function CountStatSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-14" />
      <Skeleton className="mt-1 h-8 w-12" />
    </div>
  )
}

export default function VocabularyLoading() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <Skeleton className="h-7 w-20" />
      <Skeleton className="mt-1 h-5 w-80 max-w-full" />
      <div className="mt-8 grid items-center gap-8 rounded-xl border border-line bg-surface px-6 py-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,320px)] sm:px-8">
        <div className="@container">
          <Skeleton className="h-5 w-16" />
          <div className="mt-3 flex gap-8">
            <CountStatSkeleton />
            <CountStatSkeleton />
          </div>
          <div className="mt-6 pb-1">
            <Skeleton className="h-11 w-44" radius="control" />
          </div>
          {/**
            * 読み込み後の注記の文（1 行にすると幅 338px）は、列の幅で 1〜4 行に折れる。列は右のカードに対して上下の真ん中に置かれるので、
            * 行の数が読み込み後と違うと、見出しとボタンが行の差の半分だけずれる。列の幅で行の数を合わせる
            */}
          <Skeleton className="mt-3 h-16 w-full @min-[116px]:h-12 @min-[172px]:h-8 @min-[338px]:h-4" />
        </div>
        <div className="mx-auto w-full max-w-[260px] pt-2 pb-7 sm:max-w-[320px]">
          <Skeleton className="h-[164px] w-full sm:h-[200px]" radius="card" />
        </div>
      </div>
      <div className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-12">
        <div className="flex gap-8">
          <CountStatSkeleton />
          <CountStatSkeleton />
        </div>
        <div>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="mt-2 h-5 w-full" />
          <Skeleton className="mt-1 h-4 w-72 max-w-full" />
        </div>
      </div>
    </main>
  )
}
```

#### `app/(with-nav)/progress/(overview)/loading.tsx`

```tsx
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

export default function ProgressLoading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11" radius="full" />
          <Skeleton className="h-7 w-28" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="mb-1 h-11 w-28" radius="control" />
          <Skeleton className="mb-1 h-11 w-44" radius="control" />
        </div>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-10">
          <Skeleton className="h-80 w-full lg:h-[301px]" radius="xl" />
          <div className="grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
            <Skeleton className="h-44 w-full" radius="xl" />
            <Skeleton className="h-44 w-full" radius="xl" />
          </div>
        </div>
        <div className="order-first divide-y divide-line self-start rounded-xl border border-line bg-surface lg:order-none">
          <div className="h-[157px] p-5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-2 h-9 w-20" />
            <Skeleton className="mt-3 h-6 w-full" />
          </div>
          <div className="h-[122px] p-5">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
          <div className="h-[131px] p-5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </div>
    </main>
  )
}
```

#### `app/(with-nav)/progress/history/loading.tsx`

```tsx
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

export default function HistoryLoading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <Skeleton className="h-7 w-24" />
      <Skeleton className="mt-1 h-5 w-72 max-w-full" />
      <div className="mt-8 space-y-8">
        {[0, 1].map(group => (
          <div key={group}>
            <Skeleton className="h-5 w-32" />
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {[0, 1, 2].map(row => (
                <li key={row} className="flex h-[72px] items-center px-1 sm:h-[52px]">
                  <Skeleton className="h-5 w-full" />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </main>
  )
}
```

骨組みの高さは、各画面を 375px と 1280px で並べて見て合わせた値（主要ボタンと最初の見出しの上端の差は 0px。768px と 1024px でも 0〜1px）。単語帳の注記のように、列の幅で行の数が変わり、その行の数で上下の位置が決まる所は、コンテナクエリ（`@container` と `@min-[…]`）で行の数を合わせる。画面を変えるときは同じ測り方で合わせ直す。

## 動作確認

### テスト

#### `apps/web/test/libs/dev-api-delay.test.ts`（新規）

```ts
import { resolveDevApiDelayMs, waitForDevApiDelay } from "@/libs/dev-api-delay"

describe("resolveDevApiDelayMs", () => {
  describe("正常系", () => {
    it("development では設定の値を使う", () => {
      expect(resolveDevApiDelayMs("development", 2000)).toBe(2000)
    })
  })

  describe("異常系", () => {
    it("production と test では遅らせない", () => {
      expect(resolveDevApiDelayMs("production", 2000)).toBe(0)
      expect(resolveDevApiDelayMs("test", 2000)).toBe(0)
    })
  })
})

describe("waitForDevApiDelay", () => {
  describe("正常系", () => {
    it("指定のミリ秒だけ待つ", async () => {
      vi.useFakeTimers()
      let isDone = false
      const waiting = waitForDevApiDelay(2000).then(() => {
        isDone = true
      })

      await vi.advanceTimersByTimeAsync(1999)
      expect(isDone).toBe(false)
      await vi.advanceTimersByTimeAsync(1)
      await waiting
      expect(isDone).toBe(true)
      vi.useRealTimers()
    })
  })
})
```

#### `apps/web/test/app/loading-skeletons.test.tsx`（新規）

骨組みに文言を出さないことと、読み上げを 1 回にすることを、8 つの `loading.tsx` で確かめる（[設計方針](#設計方針)）。

```tsx
import { render, screen } from "@testing-library/react"
import type { ComponentType } from "react"

import HomeLoading from "@/app/(with-nav)/(home)/loading"
import PassagesLoading from "@/app/(with-nav)/passages/(list)/loading"
import PassageStartLoading from "@/app/(with-nav)/passages/[id]/loading"
import RandomPassageLoading from "@/app/(with-nav)/passages/random/loading"
import ProgressLoading from "@/app/(with-nav)/progress/(overview)/loading"
import HistoryLoading from "@/app/(with-nav)/progress/history/loading"
import VocabularyLoading from "@/app/(with-nav)/vocabulary/loading"
import ResultLoading from "@/app/attempts/[id]/result/loading"

const LOADING_SCREENS: [string, ComponentType][] = [
  ["ホーム", HomeLoading],
  ["読解の一覧", PassagesLoading],
  ["開始確認", PassageStartLoading],
  ["続きからの行き先", RandomPassageLoading],
  ["結果", ResultLoading],
  ["単語帳", VocabularyLoading],
  ["進捗", ProgressLoading],
  ["学習履歴", HistoryLoading],
]

describe("loading.tsx の骨組み", () => {
  describe("正常系", () => {
    it.each(LOADING_SCREENS)("%s は読み込み中であることを 1 回だけ読み上げ、ほかの文字を出さない", (_, Loading) => {
      const { container } = render(<Loading />)

      expect(screen.getAllByRole("status")).toHaveLength(1)
      expect(screen.getByRole("status").textContent).toBe("読み込んでいます")
      expect(container.textContent).toBe("読み込んでいます")
    })
  })
})
```

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
DEV_API_DELAY_MS=2000 pnpm --filter web dev
```

CLS は、遅延を入れた dev で各画面を開き、読み込みが終わってから Playwright（共有の Playwright MCP のブラウザを取り合うときは、自分で書いた Playwright のスクリプト。品質ゲートの D1）で次を実行して測る。骨組みから中身への差し替えはこの値に入らない（[設計方針](#設計方針)）ので、この値は読み込み後のずれだけを見る。

```js
await new Promise(resolve => {
  let total = 0
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) total += entry.value
    }
  }).observe({ buffered: true, type: "layout-shift" })
  setTimeout(() => resolve(total), 500)
})
```

骨組みと読み込み後を `docs/screenshots/web-loading-skeletons/{01-home,02-passages,03-passage-start,04-result,05-vocabulary,06-progress,07-history}-{skeleton,loaded}-{1280,375}.png` に撮る（新しい表示なので before は無い）。

骨組みの形は、同じ幅・同じスクロール位置で、骨組みの間と読み込み後に、主要ボタン（ホームと開始確認。骨組みはそれに当たる箱）と各画面の最初の見出し（骨組みはそれに当たる箱）の `getBoundingClientRect().top` を測り、差を表にして PR に載せる。差は 8px 以内を目安にし、超えるものは理由を書く。

明滅（`animate-pulse`）は動きなので品質ゲートの D4 の対象になる。`DEV_API_DELAY_MS=2000` の dev で、ナビから画面を移って骨組みが出て中身に替わるまでを、通常と reduced motion、375px と 1280px で録画（Playwright の `recordVideo` でよい）し、`docs/screenshots/web-loading-skeletons/` に置く。ホームと開始確認（375px では張り付いた区画のボタン）の 2 画面が入っていればよい。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | alice、`DEV_API_DELAY_MS=2000` | ナビから 6 画面を順に開く。開始確認は一覧の行から、結果は学習履歴から | すぐに骨組みと「読み込んでいます」が出て、2 秒後に中身に替わる。ナビは出たまま |
| 正常（続きから） | alice、同上 | ホームの主要ボタン（`/passages/random`） | 開始確認の骨組みが出る（一覧の骨組みではない） |
| 正常（履歴） | alice、同上 | 進捗の「すべて見る」 | 履歴の骨組みが出る（進捗の骨組みではない） |
| 正常（子のページを直接開く・本番） | `pnpm --filter web build && pnpm --filter web start`、alice | アドレス欄に `/passages/119`・`/passages/random`・`/progress/history` を入れて開く | 一覧・進捗の骨組みが一瞬も出ない（開始確認・履歴の骨組みか、中身だけが出る） |
| 正常（開始確認・375px） | alice、同上、375×667 | 一覧の行から開始確認を開く | 骨組みの開始のボタンが下のタブの上に張り付いて出て、読み込み後の「開始する」と同じ位置にある |
| 正常（ホームを直接開く） | alice、同上 | アドレス欄に `/` を入れて開き直す（グループの外からの最初の表示） | ナビの枠と骨組みがすぐ出る（ナビの連続学習日数とアバターだけが後から入る） |
| 空 | bob、同上 | ホーム・単語帳・進捗 | 骨組みの後、空の状態に替わり、ずれが 0.1 以下 |
| reduced motion | alice、同上 | OS の「視差効果を減らす」をオンにする | 骨組みが明滅しない |
| 境界（遅延なし） | alice、`DEV_API_DELAY_MS` を付けない | 同じ画面を開く | 今と同じ速さで開く（本番と普段の開発に影響しない） |
| 境界（本番） | `pnpm --filter web build && DEV_API_DELAY_MS=2000 pnpm --filter web start` | 画面を開く | 遅れない（production では効かない） |
| 設定に漏れない | alice、同上 | `/settings` を開く | ホームの骨組みが出ない（骨組みの無いページは今のまま） |
| 無い問題・無い挑戦（本番） | 本番のビルド、alice | `/passages/999999`・`/attempts/999999/result` をアドレス欄で開く | 骨組みの後に 404 の画面（無い問題はナビの内側）。HTTP は 200 と `noindex` |
| セッション切れ（本番） | 本番のビルド、壊れた token の cookie | `/progress`・`/passages/119`・`/attempts/159/result` を開く | 骨組みの後にログインの画面へ移る |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| API を 2 秒遅らせたとき（開発用に遅延を入れて確かめる）、6 画面で骨組みが出る | `DEV_API_DELAY_MS=2000` のスクリーンショット |
| 読み込み後にレイアウトがずれない（CLS 0.1 以下） | 上の測り方で 6 画面（と `/progress/history`）の値を表にして PR に載せる |
| 骨組みの形が読み込み後と合う | 主要ボタンと最初の見出しの上端の差の表（目安 8px 以内）と、骨組みと読み込み後を並べたスクリーンショット（375px・1280px） |
| ★ 骨組みが別のページに漏れない | D3 の「続きから」「履歴」「子のページを直接開く・本番」「設定に漏れない」 |
| ★ 本番では遅延が効かない | D3 の「境界（本番）」と `dev-api-delay.test.ts` |
| ★ reduced motion で明滅しない（C8） | D3 の「reduced motion」 |
| 動きの録画（D4） | 上の録画（通常と reduced motion、375px と 1280px） |
| Lighthouse が main より下がらない（C11。ホームと読解の一覧を変えるため） | 本番ビルドで main と PR を 3 回ずつ測った中央値（モバイル）を PR に載せる。`DEV_API_DELAY_MS` は本番で効かないので付けずに測る |

## 次の step での利用

- **M1-9a（エラーの表示、D57）**: B4 のエラーの状態。グループ `(with-nav)` に `error.tsx` を置いてナビを残し、「再読み込み」でデータを取り直す
- **M2-4（XP の表示）**: 結果の画面に XP の区画を足すので、`attempts/[id]/result/loading.tsx` に同じ高さの箱を足す。ナビの連続学習日数と XP をサイドバーの上に上げる（D37 (1)）ので、`NavStatusPlaceholder` の大きさも合わせる
- **M2-5（ホームのボード）**: ボードができたら `(home)/loading.tsx` のボードの場所の骨組みを、マスの並びの形に変える。640px 未満で今日のパネルを畳む（D46 (4)）ので、今日のパネルの骨組みも畳んだ形にする
- **M3-3・M3-4（文法）**: 章の一覧・節の画面に同じ作り（`Skeleton`・`LoadingStatus`・画面と同じ外枠）で骨組みを置く
- **M6-3（予定と実績）**: 進捗の画面を作り直したら `progress/(overview)/loading.tsx` を合わせる。進捗の下にページを足すときは、`(overview)` の外（`progress/` の直下）に置く
- **意図的に省いたもの**: 解答・単語帳の 1 回分・設定の骨組み（ロードマップの 6 画面の外。解答は今のまま本文を待つ）。エラーの表示は M1-9a
