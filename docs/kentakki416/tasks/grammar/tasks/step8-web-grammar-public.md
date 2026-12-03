# step8: ログインなしで解説を読めるようにする（M3-8）

O3（解説書はログインしなくても全章読める。確認問題と進捗の記録はログインの後）を形にする。`/grammar` 以下を web の公開のパスにし、ログインしていないときは左のナビの代わりに細い上のバー（ロゴ・「文法」・「ログイン」）を出す。章の一覧・章のトップ・節は本文をすべて出し、進み具合・絞り込み・「続きから」を出さず、確認問題の区画には 1 問目の問いだけを見本として出して「ログインして確認問題を解く」に置き換える。ログインの後は押した節の確認問題の区画に戻る（D25）。検索エンジン向けに、ページごとのタイトル・説明・canonical、サイトマップと robots を足す。仕様は README の [ログインなしで読める範囲](../README.md#ログインなしで読める範囲)、設計は [中身の API とキャッシュ](../README.md#中身の-api-とキャッシュレート制限と-seo)。

ロードマップの M3-8 は「オーナーの判断待ち」だったが、O3 で決まった（README の [資料の食い違い](../README.md#資料の食い違いと採ったもの)）。中身の取得は step4 で token を付けないキャッシュにしてあるので、この step はログインの有無の分岐と、公開のための周りだけを足す。ログインしていない人の表示は api をほぼ呼ばない（リスク P1）ことを、この step で本番のビルドで確かめる。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [使う API](#使う-api)
- [依存](#依存)
- [画面の構成](#画面の構成)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
  - [スクリーンショットと比較表](#スクリーンショットと比較表)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | ログインしていないとき | ログインしているとき |
| --- | --- | --- |
| `/grammar` | 上のバー + 章の一覧（進み具合・絞り込みなし、「第 1 章から読む」、「ログインすると進み具合が残ります」） | 今のまま（step3） |
| `/grammar/[chapterKey]` | 上のバー + 章のトップ（主要ボタン「読み始める」、節の状態なし、章末テストのカードは「ログインして章末テストを受ける」） | 今のまま |
| `/grammar/[chapterKey]/[sectionName]` | 上のバー + 節（本文は全部、確認問題の区画は `GrammarLoginPrompt`） | 今のまま（step5） |
| `/grammar/[chapterKey]/test` | 問題の数・所要時間と「ログインして章末テストを受ける」（step6 が先にマージされていれば、この step で足す） | 今のまま（step6） |
| `/sitemap.xml`・`/robots.txt` | 新規 | 同じ |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/proxy.ts` | `PUBLIC_PATHS` に `/grammar`。matcher の除外に `txt`・`xml`（`/robots.txt`・`/sitemap.xml`）。`forTesting` に `isPublicPath` |
| `apps/web/src/libs/auth.ts` | `hasAccessToken` を足す |
| `apps/web/src/libs/sign-in-href.ts`（新規） | ログインの URL（`/sign-in?redirect=…`）を組み立てる純関数 |
| `apps/web/src/features/grammar/load-grammar-progress.ts`（新規） | `server-only`。ログインしていれば進みを取り、していなければ null |
| `apps/web/src/features/grammar/grammar-metadata.ts`（新規） | ページごとのタイトル・説明・canonical の純関数 |
| `apps/web/src/app/(with-nav)/layout.tsx` | ログインしていなければ `AppShell` の代わりに上のバーだけの枠 |
| `apps/web/src/components/features/grammar/GrammarPublicBar.tsx`（新規） | ロゴ・「文法」・「ログイン」の上のバー（Client。今のパスでログインの戻り先を作る） |
| `apps/web/src/components/features/grammar/GrammarLoginPrompt.tsx`（新規） | 確認問題の区画の代わり（1 問目の問いの見本と「ログインして確認問題を解く」） |
| `apps/web/src/components/features/grammar/GrammarSignedOutNote.tsx`（新規） | 一覧・章のトップの「ログインすると進み具合が残ります」 |
| `apps/web/src/app/(with-nav)/grammar/page.tsx`・`[chapterKey]/page.tsx`・`[chapterKey]/[sectionName]/page.tsx` | ログインの有無で分ける。`generateMetadata` に説明・canonical・Open Graph |
| `apps/web/src/app/grammar/[chapterKey]/test/page.tsx` | （step6 がマージ済みなら）ログインしていないときの案内 |
| `apps/web/src/app/layout.tsx` | `metadata` に `metadataBase`（`NEXT_PUBLIC_APP_URL`） |
| `apps/web/src/app/sitemap.ts`（新規） | `/grammar` 以下の全 URL と `/sign-in` |
| `apps/web/src/app/robots.ts`（新規） | `/grammar` と `/sign-in` を許し、ほかを disallow |
| `apps/web/test/libs/sign-in-href.test.ts`・`test/features/grammar/grammar-metadata.test.ts`・`test/features/grammar/load-grammar-progress.test.ts`・`test/proxy.test.ts`（新規） | テスト |
| `docs/screenshots/web-grammar-public/` | ログインしていないときの after（ログインしているときは変わらないことの before / after を 1 枚ずつ） |

## 使う API

この step で新しく呼ぶ API は無い。

| メソッド / パス | ログインしていないとき | ログインしているとき |
| --- | --- | --- |
| `GET /api/grammar`・`/api/grammar/sections/:key`・`/api/grammar/tests/:chapterKey` | キャッシュから（step4・step6 の `grammarContentApi`。token なし） | 同じ |
| `GET /api/grammar-progress`・`/sections/:key`・`/tests/:chapterKey` | **呼ばない** | 呼ぶ（step3・step5・step6） |
| `GET /api/user`・`/api/user/stats`（ナビ） | **呼ばない**（`AppShell` を描かない） | 呼ぶ（M1-5） |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step4（M3-4） | `publicApiClient`・`grammarContentApi`・節のページ | 前提 |
| step3（M3-3） | 章の一覧・章のトップ・`grammarProgressApi` | 前提 |
| step5（M3-5） | 確認問題の区画（`GrammarExerciseArea`）と `id="exercises"` | 前提（ログインしていないときに差し替える場所） |
| D25 の PR | `/sign-in` がクエリの `redirect`（同じオリジンのパスだけ）を使い、ログインの後に戻る | 前提。`#exercises` 付きのパスを通すかを確かめる |
| M1-5 | `(with-nav)` の layout・`AppShell`・`--nav-bar-h` | 前提 |
| step6（M3-6） | 章末テストのページ | 前提。この step が章末テストのページにログインしていないときの案内を足す（M3-6 はログインしている前提で作る） |

## 画面の構成

README の [ログインなしで読める範囲](../README.md#ログインなしで読める範囲) を正とする。足りない細部：

### 上のバー（`GrammarPublicBar`）

| 位置 | 中身 |
| --- | --- |
| 左 | ロゴ（`Wordmark`、行き先は `/sign-in`。ランディングを兼ねる） |
| 中 | 「文法」（`/grammar` へ。今いる印は `/grammar` の下なら太字と下の 3px の黄緑の線。ナビの下のタブと同じ作り） |
| 右 | 「ログイン」（`ButtonLink` の primary・sm。行き先は `/sign-in?redirect={今のパス}`） |

- 高さは `--nav-bar-h`（3.5rem）。640px 未満は画面の上に固定（`sticky`）、640px 以上は固定しない（節のページの「目次」ボタンと 1024px 以上の目次が `top-0` に固定されるため）
- 1 画面の主要ボタンは 1 つ（C1）なので、確認問題の区画の「ログインして確認問題を解く」がある節のページでは、バーの「ログイン」を secondary にする（ページから `variant` を渡せないので、バーは常に secondary の sm にし、ページの中の案内を primary にする）

### 節の確認問題の区画（`GrammarLoginPrompt`）

| 部品 | 見た目 |
| --- | --- |
| 枠 | step5 の確認問題のカードと同じ暗い地（`surface`）のカード、`id="exercises"` |
| 見出し | 「確認問題」と「3 問」 |
| 見本 | 1 問目の出どころの札・問い（`prompt_ja`）・文（空所は `____` を下線の空所で）。4 択なら選択肢 4 つを `ChoiceOption` の既定の見た目で、押せない（`<ol>` の文字だけ。ボタンにしない）。並べ替えは語のチップを並べるだけ、穴埋めは空所つきの文だけ |
| 案内 | 「ログインすると、答えた直後に正誤と解説が出て、進み具合が残ります」 |
| 主要ボタン | 「ログインして確認問題を解く」（primary・lg）→ `/sign-in?redirect=/grammar/{章}/{節}#exercises` |

- 見本の選択肢は「押せそうで押せない」見た目にしない：枠を `line` にして厚みを付けず、上に「見本」の小さな札を付ける
- 正解はもともとページに無い（step4）ので、見本から答えが分かることはない

### 章の一覧・章のトップ（ログインしていないとき）

| 区画 | 中身 |
| --- | --- |
| 一覧の「続きから」 | 「第 1 章から読む」（`/grammar/sentence-core/subject-verb`）と、下に `GrammarSignedOutNote`（「ログインすると進み具合が残ります」と「ログイン」のリンク） |
| 絞り込み | 出さない（状態が無い） |
| 章のカード | 進み具合・状態・合格の札を出さない（`completedSectionCount: null`）。ほかは同じ |
| 章のトップの主要ボタン | 「読み始める」（最初の節） |
| 章のトップの節の目次 | 状態を出さない |
| 章末テストのカード | 最高点の代わりに「ログインして章末テストを受ける」（secondary） |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as 訪問者（ログインなし）
    participant X as proxy
    participant L as (with-nav)/layout.tsx
    participant P as 節の page.tsx
    participant C as データキャッシュ
    participant S as /sign-in（D25）

    U->>X: GET /grammar/passive-voice/basics
    X->>X: 公開のパス。cookie なし → そのまま通す
    X->>L: 描く
    L->>L: hasAccessToken() → false
    L-->>U: 上のバー（GrammarPublicBar）+ ページ
    P->>C: 目次・節（token なし）
    P->>P: loadGrammarProgressIfSignedIn() → null（api を呼ばない）
    P-->>U: 本文・GrammarLoginPrompt
    U->>S: 「ログインして確認問題を解く」→ /sign-in?redirect=/grammar/passive-voice/basics%23exercises
    S-->>U: GitHub / Google でログイン → /grammar/passive-voice/basics#exercises
    U->>X: GET（cookie あり）
    X->>L: 描く
    L->>L: hasAccessToken() → true → AppShell
    P-->>U: 確認問題（GrammarExerciseArea）の区画へ
```

### 処理の流れ

1. proxy：`/grammar` 以下は公開のパス。cookie が無ければそのまま通す。refresh token があれば今と同じく access token を更新してから通し、refresh token が使えなければ cookie を消して通す（ログインには送らない。今の公開のパスの処理のまま）
2. `(with-nav)/layout.tsx`：`hasAccessToken()` で cookie の access token の有無を見る。無ければ `AppShell`（ナビ・連続日数・アバターの取得）を描かず、上のバーだけの枠で描く。ほかの `(with-nav)` のページは proxy がログインに送るので、ログインしていない人がこの枠を見るのは `/grammar` 以下だけ
3. ページ：`loadGrammarProgressIfSignedIn()` が、access token が無ければ api を呼ばずに null を返す。あれば今と同じく取る（401 は `redirectIfSessionRejected`）
4. null なら、進み具合を出さない形で描き、節は確認問題の区画を `GrammarLoginPrompt` にする
5. `generateMetadata` は目次と節（キャッシュ）からタイトル・説明・canonical を作る（ログインの有無で変えない）
6. `/sitemap.xml` は目次（キャッシュ）から `/grammar`・各章・各節の URL を並べる。章末テストのページは本文が無いので載せない

## 設計方針

- **ログインの有無は access token の cookie で決める**（`hasAccessToken`）。proxy が描く前に token を更新するので、ここで token があればログインしている。api に聞かない（ログインしていない人の表示で api を呼ばないため）
- **ログインしていないときは `AppShell` を描かない**。`AppShell` の `NavStatus` は `GET /api/user`・`/api/user/stats` を呼び、token が無いと 401 になってアバターのメニューが空のまま出る。ナビの「ホーム」「読解」などもログインに送られるだけなので、公開のページには出さない
- **layout を async にする**。`(with-nav)` のページは今もすべて cookie を読む動的なページなので、layout が cookie を読んでも静的に作れていたページが動的になることは無い（`next build` の route の一覧で、変わった route が無いことを PR に載せる）
- **ページはログインの有無で同じ URL・同じ本文**。検索エンジンが見る HTML（ログインなし）とログインした人の本文が同じなので、canonical は 1 つで済む
- **ログインしていない表示は api を呼ばない**（リスク P1）。中身は step4 のキャッシュから、進みとナビの取得はしない。本番のビルドで、ログインしていない表示を 20 回開いて api の request-logger に出る中身の取得が URL ごとに 1 回以下であることを確かめる
- **token の期限が切れて更新できなかった（api の障害など、proxy の `unavailable`）ときの 401** は、公開のページでは「ログインしていない」として描く（`load-grammar-progress.ts` で、401 で token が使えないときは null）。今の `redirectIfSessionRejected` は token が使えないときの 401 をページのエラーにするが、読むだけのページを止める必要は無い
- **ログインの戻り先は D25 の `redirect`**。確認問題に戻るよう `#exercises` を付ける。D25 の PR が `#` を含むパスを通さないとき（`redirect` の検証で落ちる・OAuth の往復で落ちる）は、`#exercises` を付けずにパスだけにし、節のページが「ログインの後に初めて開いた」ことを知る手段は作らない（スクロールは手で）。どちらにしたかを PR に書く
- **サイトマップは動的に作る**（`export const dynamic = "force-dynamic"`）。静的にすると `next build` のときに api を呼び、api に届かない build（Vercel）で落ちる。中の取得は step4 のキャッシュ（1 時間）なので、クローラーが何度読んでも api はほぼ呼ばれない
- **robots は `/grammar` と `/sign-in` だけを許す**（`disallow: "/"` + `allow`）。ログインの後の画面はログインに送られるだけで、クロールさせても意味がない
- **proxy の matcher の除外に `txt`・`xml` を足す**。matcher の説明のとおり、`src/app/robots.ts` の `/robots.txt` と `sitemap.ts` の `/sitemap.xml` は拡張子で除外しないと、ログインしていないときに `/sign-in` へリダイレクトされる
- **タイトルの形**：節は「{節の名前} | 第 {N} 章 {章の名前} | tech-english の文法」、章のトップは「第 {N} 章 {章の名前} | tech-english の文法」、一覧は「文法の解説書 | tech-english」。説明は節の要約・章の説明（`` ` `` を外す）。Open Graph は `type: "article"`（節）・`website`（一覧）と同じタイトル・説明・URL。OGP の画像は M7-1
- 構造化データ（JSON-LD）は作らない（README の [M3 で作らないもの](../README.md#m3-で作らないもの)）

## 対応内容

### `apps/web/src/proxy.ts`

```ts
const PUBLIC_PATHS = [
  "/api/events",
  "/sign-in",
  "/api/auth/callback/github",
  "/api/auth/callback/google",
  "/api/auth/session-expired",
  "/settings/delete-account/done",
  "/grammar",
  ...DEV_ONLY_PUBLIC_PATHS,
]
```

```ts
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:avif|gif|ico|jpe?g|lottie|png|svg|txt|webp|xml)$).*)",
  ],
}
```

```ts
const isPublicPath = (pathname: string): boolean => PUBLIC_PATHS.some(p => matchesPathPrefix(pathname, p))

export const forTesting = { isPublicPath }
```

- `/grammar` の上の `/** */` に「文法の解説書はログインしなくても読める（確認問題と進捗の記録はログインの後。ページの中で分ける）」を書く
- `proxy` の中の `PUBLIC_PATHS.some(...)` を `isPublicPath(pathname)` に置き換える
- matcher の今の説明（拡張子を足す理由）はそのまま。足した `txt`・`xml` は説明に書いた例（`robots.ts`）そのものなので、説明は増やさない

### `apps/web/src/libs/auth.ts`

```ts
export const hasAccessToken = async (): Promise<boolean> => (await getAccessToken()) !== null
```

- 上の `/** */` に「proxy が描く前に token を更新するので、描くときに cookie に token があればログインしている。期限は見ない（api に聞かない）」を書く

### `apps/web/src/libs/sign-in-href.ts`（新規）

```ts
export const buildSignInHref = (returnPath: string): string =>
  `/sign-in?${new URLSearchParams({ redirect: returnPath }).toString()}`
```

- 戻り先の検証（`/` で始まり `//` で始まらない）は D25 の `/sign-in` 側が持つ。ここでは組み立てるだけ
- D25 の PR に同じ関数があればそちらを使い、このファイルは作らない

### `apps/web/src/features/grammar/load-grammar-progress.ts`（新規）

```ts
import "server-only"

import type { GetGrammarProgressResponse } from "@repo/api-schema"

import { ApiClientError } from "@/libs/api-client"
import { getAccessToken } from "@/libs/auth"
import { redirectIfSessionRejected } from "@/libs/session"
import { isAccessTokenUsable } from "@/libs/token-refresh"

import { grammarProgressApi } from "./grammar-progress.api"

const shouldTreatAsSignedOut = (error: unknown, accessToken: string, now: number): boolean =>
  error instanceof ApiClientError && error.status === 401 && !isAccessTokenUsable(accessToken, now)

const loadIfSignedIn = async <T>(load: () => Promise<T>): Promise<T | null> => {
  const accessToken = await getAccessToken()
  if (accessToken === null) return null
  try {
    return await load()
  } catch (error) {
    if (shouldTreatAsSignedOut(error, accessToken, Date.now())) return null
    return redirectIfSessionRejected(error)
  }
}

export const loadGrammarProgressIfSignedIn = (): Promise<GetGrammarProgressResponse | null> =>
  loadIfSignedIn(() => grammarProgressApi.get())

export const loadGrammarSectionProgressIfSignedIn = (sectionKey: string) =>
  loadIfSignedIn(() => grammarProgressApi.getSection(sectionKey))

export const forTesting = { shouldTreatAsSignedOut }
```

- `loadIfSignedIn` の上の `/** */` に「token が無ければ api を呼ばずに null。期限の切れた token で 401 になった（proxy が api の障害で更新できなかった）ときも、読むだけのページなのでログインしていないとして null。期限内の token の 401 は今と同じくログインし直しへ」を書く
- step6 の章末テストのページ用に `loadGrammarTestProgressIfSignedIn` を同じ形で足す（step6 がマージ済みなら）

### `apps/web/src/app/(with-nav)/layout.tsx`

```tsx
import { AppShell } from "@/components/features/navigation/AppShell"
import { GrammarPublicBar } from "@/components/features/grammar/GrammarPublicBar"
import { hasAccessToken } from "@/libs/auth"

export default async function WithNavLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (await hasAccessToken()) return <AppShell>{children}</AppShell>
  return (
    <div className="min-h-dvh [--nav-bar-h:3.5rem]">
      <GrammarPublicBar />
      {children}
    </div>
  )
}
```

- 今の layout の `/** */`（ナビは layout で描く理由）は残し、「ログインしていない人がここに来るのは公開のパス（`/grammar` 以下）だけ。ナビの取得（`/api/user`・`/api/user/stats`）をせず、上のバーだけにする」を足す
- ログインしていない枠の本文の余白：`AppShell` の下のタブの分の `padding-bottom` は要らない。節のページの「目次」ボタンの `top-(--nav-bar-h) sm:top-0` は、上のバーが 640px 未満だけ固定なのでそのまま合う

### `apps/web/src/components/features/grammar/GrammarPublicBar.tsx`（新規）

```tsx
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { ButtonLink } from "@/components/ui/Button"
import { Wordmark } from "@/components/ui/Wordmark"
import { buildSignInHref } from "@/libs/sign-in-href"

export function GrammarPublicBar() {
  const pathname = usePathname()
  const isGrammar = pathname === "/grammar" || pathname.startsWith("/grammar/")
  return (
    <header className="z-30 flex h-(--nav-bar-h) items-center gap-4 border-b border-line bg-canvas/80 px-4 backdrop-blur-md max-sm:sticky max-sm:top-0 sm:px-6">
      <Wordmark href="/sign-in" />
      <nav aria-label="メイン">
        <Link
          aria-current={isGrammar ? "page" : undefined}
          className={`relative flex h-(--nav-bar-h) items-center px-2 text-[15px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ${
            isGrammar ? "font-bold text-fg before:absolute before:inset-x-2 before:bottom-0 before:h-[3px] before:rounded-t-full before:bg-primary" : "text-fg-muted hover:text-fg"
          }`}
          href="/grammar"
        >
          文法
        </Link>
      </nav>
      <ButtonLink className="ml-auto" href={buildSignInHref(pathname)} size="sm" variant="secondary">ログイン</ButtonLink>
    </header>
  )
}
```

- 長いクラスは `defineClassNames` の定数に出す（D26）
- 今いる印は色だけでなく太字と線（ナビの `ACTIVE_CLASS` と同じ考え方。C6）

### `apps/web/src/components/features/grammar/GrammarLoginPrompt.tsx`（新規）

```tsx
import type { GrammarPublicExercise } from "@repo/api-schema"

import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { GRAMMAR_SOURCE_LABELS } from "@/features/grammar/grammar-labels"
import { buildSignInHref } from "@/libs/sign-in-href"

export function GrammarLoginPrompt({
  exercise,
  exerciseCount,
  returnPath,
}: {
  exercise: GrammarPublicExercise | null
  exerciseCount: number
  returnPath: string
}) {
  return (
    <Panel aria-labelledby="exercises-heading" className="mt-8 scroll-mt-24" id="exercises">
      <h2 className="text-lg font-bold text-fg" id="exercises-heading">確認問題</h2>
      <p className="mt-1 text-sm text-fg-muted">{exerciseCount} 問</p>
      {exercise && (
        <div className="mt-5 rounded-control border border-line p-4">
          <p className="flex items-center gap-2 text-xs">
            <span className="rounded-full border border-line-strong px-2 py-0.5 text-fg-muted">見本</span>
            <span className="text-fg-faint">{GRAMMAR_SOURCE_LABELS[exercise.source]}</span>
          </p>
          <p className="mt-3 font-bold text-fg">{exercise.prompt_ja}</p>
          {exercise.type !== "reorder" && <p className="mt-3 font-reading text-lg text-fg" lang="en">{exercise.sentence}</p>}
          {exercise.type === "choice" && (
            <ol className="mt-4 grid gap-2">
              {exercise.choices.map((choice, index) => (
                <li key={choice} className="flex min-h-14 items-center gap-3 rounded-control border border-line px-4 text-fg-muted">
                  <span aria-hidden className="grid size-7 place-items-center rounded-md border border-line font-display text-sm">{index + 1}</span>
                  {choice}
                </li>
              ))}
            </ol>
          )}
          {exercise.type === "reorder" && (
            <p className="mt-4 flex flex-wrap gap-2">
              {exercise.tokens.map((token, index) => (
                <span key={`${index}-${token}`} className="rounded-control border border-line px-3 py-1.5 font-reading text-fg-muted" lang="en">{token}</span>
              ))}
            </p>
          )}
        </div>
      )}
      <p className="mt-5 text-sm text-fg-muted">ログインすると、答えた直後に正誤と解説が出て、進み具合が残ります。</p>
      <ButtonLink className="mt-4" href={buildSignInHref(`${returnPath}#exercises`)} isBlock size="lg" variant="primary">
        ログインして確認問題を解く
      </ButtonLink>
    </Panel>
  )
}
```

- 空所 `____` の見せ方（下線の空所）は step5 の `exercise-text.ts` の `splitSentenceAtBlank` を使い、step5 の確認問題と同じ見た目にする。上のコード例は文のまま出している
- 4 択の選択肢が和文なら UI の書体にする（step5 の `isJapaneseText`）
- `Panel` は section の属性（`id`・`aria-labelledby`）を受ける（M1-3）

### `apps/web/src/app/(with-nav)/grammar/[chapterKey]/[sectionName]/page.tsx`

```tsx
export default async function GrammarSectionPage({ params }: Props) {
  const { chapterKey, sectionName } = await params
  const [page, cookieStore] = await Promise.all([loadSectionPage(chapterKey, sectionName), cookies()])
  if (page === null) notFound()
  const { catalog, position, section } = page
  const sectionProgress = await loadGrammarSectionProgressIfSignedIn(section.key)
  const returnPath = buildGrammarSectionHref(section.key)

  return (
    <>
      {sectionProgress === null
        ? <GrammarLoginPrompt exercise={section.exercises[0] ?? null} exerciseCount={section.exercises.length} returnPath={returnPath} />
        : <GrammarExerciseArea progress={sectionProgress} section={section} />}
    </>
  )
}
```

- 上は分岐の部分だけ。目次・頁・前後の節は step4・step5 のまま。目次に完了の印を出す進み（step5）も `loadGrammarProgressIfSignedIn` に替え、null なら印を出さない
- `GrammarExerciseArea` の props は step5 に合わせる

```tsx
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapterKey, sectionName } = await params
  const page = await loadSectionPage(chapterKey, sectionName).catch(() => null)
  if (!page) return { title: "節が見つかりません" }
  return buildGrammarSectionMetadata(page.position.chapter, page.section)
}
```

### `apps/web/src/features/grammar/grammar-metadata.ts`（新規）

```ts
import type { Metadata } from "next"

import type { GetGrammarSectionResponse } from "@repo/api-schema"

import { buildGrammarChapterHref, buildGrammarSectionHref, type GrammarChapter } from "./grammar-toc"

const SITE_SUFFIX = "tech-english の文法"

export const stripInlineCodeMarks = (text: string): string => text.replaceAll("`", "")

export const buildGrammarSectionMetadata = (
  chapter: GrammarChapter,
  section: Pick<GetGrammarSectionResponse, "key" | "summary" | "title">,
): Metadata => {
  const title = `${section.title} | 第 ${chapter.number} 章 ${chapter.title} | ${SITE_SUFFIX}`
  const url = buildGrammarSectionHref(section.key)
  return {
    alternates: { canonical: url },
    description: section.summary,
    openGraph: { description: section.summary, title, type: "article", url },
    title,
  }
}

export const buildGrammarChapterMetadata = (chapter: GrammarChapter): Metadata => {
  const title = `第 ${chapter.number} 章 ${chapter.title} | ${SITE_SUFFIX}`
  const description = stripInlineCodeMarks(chapter.description)
  const url = buildGrammarChapterHref(chapter.key)
  return {
    alternates: { canonical: url },
    description,
    openGraph: { description, title, type: "website", url },
    title,
  }
}

export const GRAMMAR_INDEX_METADATA: Metadata = {
  alternates: { canonical: "/grammar" },
  description: "技術文書を読むための英文法を、章ごとに読んで確かめる解説書。ドキュメント・エラーメッセージ・PR のレビューの例文で学べます。",
  openGraph: { title: "文法の解説書 | tech-english", type: "website", url: "/grammar" },
  title: "文法の解説書 | tech-english",
}
```

- 一覧の説明の文言は仮。ディレクタが直してよい
- step3 の章の一覧・章のトップの `metadata` / `generateMetadata` をこれに置き換える

### `apps/web/src/app/layout.tsx`

```tsx
export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  title: "tech-english",
}
```

- `env` の import が root layout に無ければ足す（`@/env` は `server-only`。root layout は Server Component）

### `apps/web/src/app/sitemap.ts`・`robots.ts`（新規）

```ts
import type { MetadataRoute } from "next"

import { env } from "@/env"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { buildGrammarChapterHref, buildGrammarSectionHref, listGrammarChapters } from "@/features/grammar/grammar-toc"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await grammarContentApi.getCatalog()
  const paths = [
    "/sign-in",
    "/grammar",
    ...listGrammarChapters(catalog).flatMap((chapter) => [
      buildGrammarChapterHref(chapter.key),
      ...chapter.sections.map((section) => buildGrammarSectionHref(section.key)),
    ]),
  ]
  return paths.map((path) => ({ url: new URL(path, env.NEXT_PUBLIC_APP_URL).toString() }))
}
```

```ts
import type { MetadataRoute } from "next"

import { env } from "@/env"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { allow: ["/grammar", "/sign-in"], disallow: "/", userAgent: "*" },
    sitemap: new URL("/sitemap.xml", env.NEXT_PUBLIC_APP_URL).toString(),
  }
}
```

- `dynamic` の上の `/** */` に「静的にすると next build のときに api を呼び、api に届かない build で落ちる。中の取得は 1 時間のキャッシュ」を書く
- 下書きの章は api が返さないので、サイトマップにも出ない（本番）。ローカルでは下書きも出るが、ローカルのサイトマップは使わない
- 本番以外の環境（dev）で検索エンジンに載らないよう、`NODE_ENV` ではなく公開の環境だけで `allow` にするかは、dev の環境を外に出すときに決める（今は本番だけが外に出る前提）。PR に書く

### 章の一覧・章のトップ（ログインしていないとき）

- `app/(with-nav)/grammar/page.tsx`：`grammarProgressApi.get()` を `loadGrammarProgressIfSignedIn()` に替える。null なら `GrammarChapterList` に `isFilterable={false}` と `completedSectionCount: null` のカードの値を渡し、「続きから」の代わりに「第 1 章から読む」（最初の章の最初の節）と `GrammarSignedOutNote`
- `app/(with-nav)/grammar/[chapterKey]/page.tsx`：null なら主要ボタンを「読み始める」（最初の節）、`GrammarChapterSections` と `GrammarTestCard` に `progress: null` を渡す（状態と最高点を出さず、章末テストのカードは「ログインして章末テストを受ける」→ `buildSignInHref(buildGrammarTestHref(…))`）
- 進み具合の純関数（`summarizeGrammarChapterProgress` など）は progress が null のときに呼ばない（ページで分ける）。カードの値を作る関数に `progress: GrammarProgress | null` を受けさせ、null のときの値（`completedSectionCount: null`・`state: "not_started"`・`isTestPassed: false`）をその関数のテストで確かめる

### 章末テストのページ

- `app/grammar/[chapterKey]/test/page.tsx`：ログインしていなければ、テストの名前・問題の数・所要時間と「ログインして章末テストを受ける」（primary）だけを描き、テストの進みの取得と `GrammarTestRunner` を描かない。ナビは無い（専用の上部バー）ので、上部バーの「やめる」は章のトップへ

## 動作確認

### テスト

| テスト | 確かめること |
| --- | --- |
| `test/libs/sign-in-href.test.ts` | `/grammar/passive-voice/basics#exercises` が `redirect=%2Fgrammar%2Fpassive-voice%2Fbasics%23exercises` になる、クエリ付きのパス |
| `test/proxy.test.ts`（`forTesting.isPublicPath`） | `/grammar`・`/grammar/passive-voice`・`/grammar/passive-voice/basics`・`/grammar/passive-voice/test` は公開、`/grammar-x`・`/passages`・`/` は公開でない |
| `test/features/grammar/grammar-metadata.test.ts` | 節のタイトル・説明・canonical の文字列、章の説明の `` ` `` を外す、一覧の canonical |
| `test/features/grammar/grammar-toc.test.ts`（足す） | カードの値を作る関数が progress null のときに進み具合と状態を出さない値にする、「第 1 章から読む」の行き先 |

`load-grammar-progress.ts` の `shouldTreatAsSignedOut` を `test/features/grammar/load-grammar-progress.test.ts` でテストする（期限切れの token の 401 は真、期限内の token の 401・500・`ApiClientError` でないエラーは偽）。`server-only` と `@/env` はテストから読める（`vitest.config.mts` の差し替え）。テストからは `const { shouldTreatAsSignedOut } = forTesting` で取り出す。

### コマンド

```bash
pnpm --filter "web^..." build
pnpm --filter web test test/libs test/features/grammar test/proxy.test.ts
pnpm --filter web typecheck
pnpm --filter web lint:fix
pnpm --filter web build
```

- `next build` の route の一覧で、`(with-nav)` の route が今と同じく `ƒ`（動的）で、静的だった route が動的に変わっていないことを PR に載せる
- レート制限（リスク P1）：`pnpm build && pnpm start`（web）と api を起動し、ログインしていないブラウザ（または cookie なしの `curl`）で `/grammar`・章のトップ 2 つ・節 3 つを各 20 回開く。api の request-logger に出る `GET /api/grammar*` が URL ごとに 1 回以下で、`/api/user*`・`/api/grammar-progress*` が 0 回であることを PR に載せる
- 公開の確認：`curl -sI http://localhost:3000/grammar/passive-voice/basics`（cookie なし）が 200 で `/sign-in` への 307 でない。`curl -s http://localhost:3000/robots.txt`・`/sitemap.xml` が 200 で中身がある

### D3 のシナリオ

`pnpm dev`。ログインしていないブラウザはシークレットウィンドウ（cookie なし）。

| シナリオ | ユーザーとデータ | 手順 | 期待 |
| --- | --- | --- | --- |
| 正常（ログインなしで全章） | ログインなし | `/grammar` → 各章のトップ → 各章の 1 節目・最後の節 | どれも `/sign-in` に飛ばされず読める。上のバー（ロゴ・文法・ログイン）、左のナビ・連続日数・アバターは無い。コンソールの error 0 件 |
| 確認問題でログインへ | ログインなし | 節の「ログインして確認問題を解く」 | `/sign-in?redirect=…%23exercises` に移る |
| ログインの後に元の節へ | ログインなし → alice（`/api/dev/login?as=alice` は redirect を使わないので、GitHub / Google のログインか、D25 の PR の dev ログインの戻り先で） | ログインする | `/grammar/passive-voice/basics#exercises` に戻り、確認問題の区画（答えられる）が見える。左のナビが出る |
| ログイン済みは今のまま | alice | `/grammar`・章のトップ・節 | step3・step5 と同じ（進み具合・絞り込み・確認問題） |
| 章末テスト（ログインなし） | ログインなし | `/grammar/passive-voice/test`（step6 がマージ済みなら） | 問題の数と「ログインして章末テストを受ける」。問題は出ない |
| 境界（期限切れの token、api の障害） | alice、api を止めて access token の期限を過ぎさせる（cookie の値を古い token にする） | 節を開く | エラーの画面にならず、中身のキャッシュがあれば本文が出る（ログインしていない表示） |
| 境界（ほかのページはログインが要る） | ログインなし | `/`・`/passages`・`/progress` | 今と同じく `/sign-in` に移る |
| 空（存在しない節） | ログインなし | `/grammar/passive-voice/unknown` | 404 |
| サイトマップ・robots | ログインなし | `/sitemap.xml`・`/robots.txt` | 全章・全節の URL（下書きの章はローカルでは出る）、`Disallow: /` と `Allow: /grammar` |

### スクリーンショットと比較表

- `docs/screenshots/web-grammar-public/`：ログインしていないときの一覧・章のトップ・節（確認問題の区画まで）を 1280px と 375px。ログインしているときの節の before / after（変わらないこと）
- C-2 の比較表は「解説（文法の節）」の行のうち、ログインしていないときに変わるもの（目次の完了は出ない・確認問題はログインの案内）を step5 の表に足して判定し直す。参考は HTB Academy のログイン前の紹介ページ（最初の節だけ PREVIEW で読める）で、tech-english は全章の本文を読めるので「上回る」の見込み
- C11：ログインしていない節のページの Lighthouse（モバイル）を本番のビルドで測る（公開の入口になるので、ログインしているときの値と並べて載せる）

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ログインしていないブラウザで解説が読める（ロードマップ） | D3 |
| 確認問題に答えようとするとログインに案内される（ロードマップ） | D3 |
| ログイン後に元の節に戻る（ロードマップ） | D3（D25 の PR が前提） |
| ★ ログインしていない表示で api の中身の取得が URL ごとに 1 時間に 1 回以下、進みとナビの取得が 0 回（リスク P1） | api の request-logger |
| ★ ページごとのタイトル・説明・canonical、`/sitemap.xml`・`/robots.txt` が 200 | `curl` と HTML の `<head>` |
| ★ ログインしているときの画面と、`/grammar` 以外のページの挙動が変わらない | D3 と `next build` の route の一覧 |
| ★ ログインしていない節のページで、主要ボタンが 1 つ（「ログインして確認問題を解く」）（C1） | スクリーンショット |

## 次の step での利用

- **step6（M3-6）**：前提（章末テストのページのログインしていないときの案内は、この step の [章末テストのページ](#章末テストのページ) で足す）
- **M5-6（広告枠）**：ログインしていない人は Free として扱い、`grammar_chapter_end` の枠を出す（広告チームの要求）。`plans-and-ads-foundation` の `getPlan()` は cookie が無ければ api を呼ばずに Free を返す作りなので、この step の `hasAccessToken` と同じ判定にそろえる
- **M7-1（ランディング）**：`/sign-in` の OGP の画像と、解説書への入口（「文法の解説書を読む」）を足す。`metadataBase` はこの step で入っている
- **M7-0**：ログインしていない節のページの Lighthouse が 80 に届かなければ、ログインしていない表示だけを静的な殻にする（Cache Components）かを考える
