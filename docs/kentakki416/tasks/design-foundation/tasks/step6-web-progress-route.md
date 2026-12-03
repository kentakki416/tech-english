# step6: マイページを進捗へ移す（M1-6）

今のマイページ（`/`）の中身を `/progress`、学習履歴（`/history`）を `/progress/history` に移す。`/history` は `/progress/history` へ恒久的にリダイレクトする。中身は変えない。

`/` は M1-7（step7）で新しいホームになるので、この step では `/` も今のマイページのまま出す（`/progress` と同じページを再び export する）。ロードマップでは「M1-5 の後」だが、この設計では M1-5（step5）より先に入れる（[未決 2](../README.md#未決事項)）。先に入れておけば、step5 のナビの「進捗」が最初から `/progress` を指せる。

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

### 画面（Next.js Route）

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/progress`（新規） | Server | 今のマイページ（`app/page.tsx` を移す） |
| `/progress/history`（新規） | Server + Client | 今の学習履歴（`app/history/page.tsx` を移す） |
| `/` | Server | `/progress` のページを再び export する（M1-7 まで） |
| `/history` | ― | `next.config.ts` の 308 で `/progress/history` へ |

### 呼び出す API

今と同じ（`GET /api/user`・`GET /api/user/stats`・`GET /api/user/calendar`・`GET /api/user/attempts`）。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/app/page.tsx` → `apps/web/src/app/progress/page.tsx` | `git mv`。関数名を `ProgressPage` にし、`metadata` の `title` を「進捗」にする |
| `apps/web/src/app/page.tsx`（作り直す） | `export { default } from "./progress/page"` |
| `apps/web/src/app/history/page.tsx` → `apps/web/src/app/progress/history/page.tsx` | `git mv`（中身は変えない） |
| `apps/web/next.config.ts` | `redirects()` に `/history` → `/progress/history` |
| `apps/web/src/components/features/learning-record/RecentAttempts.tsx` | 「すべて見る」の行き先 |
| `apps/web/src/components/ui/AppHeader.tsx` | 「履歴」の行き先（step5 でこのファイルごと消える） |
| `apps/web/src/app/settings/actions.ts` | `revalidatePath("/progress")` を足す |
| `docs/screenshots/web-progress-route/` | after |

## 参考モック

モックなし（URL を移すだけで、見た目を変えないため）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-1（マージ済み） | ― | 前提 |
| step2・step3 | ― | 依存しない（触るファイルが重ならない）。同時に進めてよい |

## 処理フロー

```mermaid
flowchart LR
    old["/（今のマイページ）"] -->|git mv| progress["/progress"]
    reexport["/（export だけ）"] -.->|同じページ| progress
    hist["/history"] -->|308 next.config.ts| phist["/progress/history"]
    oldhist["app/history/page.tsx"] -->|git mv| phist
    recent["マイページの「すべて見る」"] --> phist
    header["共通ヘッダーの「履歴」"] --> phist
```

### 処理の流れ

1. `app/page.tsx` を `app/progress/page.tsx` に `git mv` し、関数名と `metadata` を直す
2. `app/page.tsx` を作り直し、`./progress/page` の default を再び export する
3. `app/history/page.tsx` を `app/progress/history/page.tsx` に `git mv` する
4. `next.config.ts` に `/history` → `/progress/history` の 308 を足す
5. マイページの「すべて見る」と共通ヘッダーの「履歴」の行き先を `/progress/history` にする
6. 設定の保存の後の `revalidatePath` に `/progress` を足す
7. 4 つの URL を開いて、中身が今と同じこととリダイレクトを確かめる

## 設計方針

- **`/` から `/progress` へはリダイレクトしない**。`/` は M1-7 でホームになる。308（恒久的）はブラウザが覚えるので、出すと M1-7 の後もホームが開けない人が出る。M1-7 までは `/` と `/progress` が同じページを出す
- **`/` は再び export するだけにする**。中身を 2 か所に書かないため。M1-7 はこの 1 行のファイルを消してホームを置く
- **`/history` のリダイレクトは `next.config.ts` の `redirects()` で行う**。proxy（`proxy.ts`）より前に効くので、ログインしていなくても先に `/progress/history` へ移り、そこでログインに案内される（ログインの後に戻る先が新しい URL になる）。クエリはそのまま引き継がれる
- 共通ヘッダー（`AppHeader`）は step5 で消えるが、この step を先に入れるので、「履歴」の行き先だけ直す（リダイレクトを経由させないため）。今いる印の `current` は `/progress` でも「マイページ」にする（同じ中身なので）
- mobile は自分の画面を持ち、web の URL を開かないので影響しない

## 対応内容

### `apps/web/src/app/progress/page.tsx`（`app/page.tsx` から `git mv`）

関数名と `metadata` だけを直す。

```tsx
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "進捗",
}

export default async function ProgressPage() {
```

`<AppHeader current="home" />` はそのまま（step5 で消える）。

### `apps/web/src/app/page.tsx`（作り直す）

```tsx
export { default } from "./progress/page"
```

### `apps/web/src/app/progress/history/page.tsx`（`app/history/page.tsx` から `git mv`）

中身は変えない。

### `apps/web/next.config.ts`

```ts
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ hostname: "avatars.githubusercontent.com", protocol: "https" }],
  },
  redirects: async () => [
    { destination: "/progress/history", permanent: true, source: "/history" },
  ],
}

export default nextConfig
```

### `components/features/learning-record/RecentAttempts.tsx`

```tsx
        <Link className="text-xs text-fg-muted hover:text-fg" href="/progress/history">すべて見る</Link>
```

### `components/ui/AppHeader.tsx`

```tsx
  { href: "/progress/history", key: "history", label: "履歴" },
```

### `app/settings/actions.ts`

`saveGoalAction` と `updateTimezoneAction` の `revalidatePath("/")` の次の行に足す。

```ts
  revalidatePath("/progress")
```

## 動作確認

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

リダイレクトを curl で確かめる（dev サーバを起動して）。

```bash
curl -sI "http://localhost:3000/history?cursor=abc" | grep -iE "^(HTTP|location)"
```

期待する出力：`HTTP/1.1 308 Permanent Redirect` と `location: /progress/history?cursor=abc`。

`verify-web-page` skill で `/progress`・`/progress/history`・`/` を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・見出しが今と同じであること（D1）。after を `docs/screenshots/web-progress-route/after-{01-progress,02-progress-history,03-root}-{1280,375}.png` に撮る（中身が今のマイページ・履歴と同じことを、main のスクリーンショット〈M1-2 の after など〉と並べて示す）。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | alice（1 問以上解いた） | `/progress` を開き、「すべて見る」を押す | 今のマイページと同じ中身。`/progress/history` に今の履歴と同じ中身 |
| 正常 | alice | `/` を開く | `/progress` と同じ中身（M1-7 まで） |
| 空 | bob、何もしない | `/progress`・`/progress/history` | 「最初の 1 問を解いてみましょう」と「まだ提出した挑戦はありません。」 |
| リダイレクト | alice | `/history` と `/history?cursor=...` を開く | `/progress/history`（クエリつき）に移る |
| リダイレクト（ログインなし） | ログアウト | `/history` を開く | `/progress/history` に移った後、`/sign-in?redirect=/progress/history` に案内される |
| 境界 | alice | 設定で目標を保存してから `/progress` に戻る | 新しい目標が出る（`revalidatePath`） |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| `/progress` と `/progress/history` が今のマイページ・履歴と同じ中身で出る | スクリーンショットを main のものと並べる |
| `/history` を開くと `/progress/history` に移る | 上の curl と画面 |
| ★ `/` が今のマイページのまま出る（M1-7 まで壊れない） | 画面 |
| ★ web のコードに `/history` への直接のリンクが残っていない | `grep -rn '"/history' apps/web/src --include='*.tsx' \| grep -v "apps/web/src/app/mock/"` が何も返さない |

## 次の step での利用

- **step5（M1-5 ナビ）**: ナビの「進捗」を `/progress` に向ける。`app/progress/**` と `app/page.tsx` を `app/(with-nav)/` に移す
- **step7（M1-7 ホームの器）**: `app/page.tsx`（再び export するだけのファイル）を消し、ホームを置く
- **step9（M1-9 読み込み中）**: `/progress` と `/progress/history` に骨組みを置く
- **M6-3**: `/progress` の中身を「予定と実績」の画面に作り直す
