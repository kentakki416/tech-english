# apps/web

Next.js 16 (App Router) の web アプリケーション（port 3000）。Tailwind CSS v4 + PostCSS。

## Commands

```bash
pnpm dev          # http://localhost:3000 で起動
pnpm build        # 本番ビルド
pnpm start        # 本番サーバー起動
pnpm test         # テスト（vitest run）。pnpm test test/libs/format のように引数で絞り込める
pnpm test:watch   # 変更したファイルだけ再実行
```

## アーキテクチャ

- App Router 構成: `src/app/` 配下
- 依存は `app/ → components/ → features/` の一方向にする。例外として、`components/` は `app/` の Server Action（`app/**/actions.ts` の action と、その結果の型）だけを import してよい（理由は [README](./README.md#依存の方向)）。部品が action を import して呼ぶ形と、ページが action を props で渡す形の両方がある
- 型・スキーマは `@repo/api-schema` から import し、**ローカルで定義しない**（理由は [README](./README.md#api型の利用ルール)）

## API 通信ルール

**ブラウザから直接 Express API を fetch しない**。必ずサーバーサイドを経由してサーバー間通信する。

### データ取得（GET）

- **基本**: Server Component で `apiClient.get()` → Express API
- **Client Component から動的に取得が必要な場合**（一覧の続き・入力中の候補など、URL に出さない取得）: Route Handler (`app/api/*/route.ts`) を作成し、Client Component から fetch する
- どちらで取るかは、その状態を URL で共有したら相手も同じ画面を見るべきかで決める。見るべきなら URL のクエリにして、Server Component が `searchParams` で読む（考え方は [README](./README.md#読み取りの分岐点)）
- Client Component が受け取った結果（Route Handler で取った続き・Server Action の返事）は、その画面の state（`useState`・部品から呼ぶフック）に入れ、モジュールに置く store には入れない（理由は [README](./README.md#取ったデータの持ち方)）
- Client Component から呼ぶ Route Handler では `redirectIfSessionRejected`（`src/libs/session.ts`）を使わず、api の失敗は `ApiClientError` の status で返す（理由は [README](./README.md#4つの手段は2ペアで捉える)）

### データ変更（POST/PUT/DELETE）

- **基本**: Server Action (`"use server"`) → Express API。フォーム送信やボタンクリックによる CRUD 操作に使用
- **Server Action が適さない場合**（ファイルアップロード、外部公開 API 等）: Route Handler を使用
- 書き込みの後に表示を最新にするときは、Server Action で revalidate するか、Client Component で `router.refresh()` して、Server Component を描き直す
- **送り直しても二重にならない作りにする**（api が保存済みの結果や挑戦中を返す・`client_review_id` のような冪等のキーを送る など）。`apiClient` は送信にも時間の上限を付けるので、上限で失敗しても api では処理が進んでいることがあり、利用者は送り直す

### 禁止事項

- **Server Action をデータ取得（GET 相当）に使ってはならない**。Server Action は mutation 専用。データ取得には Server Component または Route Handler を使う

### Server Action の配置

- 対応するページと同じディレクトリに `actions.ts` として配置する（例: `app/(dashboard)/categories/actions.ts`）。中身は 検証 → `features/*.api.ts` に委譲 → revalidate/redirect のみの薄いグルーに保つ
- **グローバルな共通 actions ディレクトリ（`src/actions/` / `app/actions/`）は作らない**（理由は [README](./README.md#server-action-の配置)）
- 複数ページで完全に同一の action のみ `features/{feature}/{feature}.actions.ts` に置いて import する

## テスト

Vitest。テストは DB・api・`.env.local` を使わない。分類（正常系 / 異常系）は `apps/api/CLAUDE.md` のテスト戦略、`forTesting` はルートの `CLAUDE.md` に従う。

| 対象 | 置き場所 | 環境 |
| --- | --- | --- |
| 純関数（表示のための計算・URL の組み立てなど） | `test/` の下に `src/` と同じ階層で `*.test.ts` | node |
| コンポーネント | `test/` の下に `src/` と同じ階層で `*.test.tsx` | jsdom + Testing Library |
| DOM（`window`・`localStorage`）を使うモジュールとフック | `src` が `.ts` でも `*.test.tsx` | jsdom + Testing Library |

- **表示のための計算（ボードの並び・XP の内訳・予定の判定など）はコンポーネントに書かず、純関数に分けて `*.test.ts` でテストする**。コンポーネントのテストは、純関数では確かめられないこと（読み上げの名前・キーボードの操作など）だけにする
- 表示の整形の関数（`formatStudyMinutes` など）は、出力の文字列が関数の仕様なので、文字列そのものを検証する
- コンポーネントは役割と名前（`getByRole` など）で探し、クラス名を assertion しない。色や見た目のクラスはトークンの置き換えで変わるため
  - 例外：jsdom はスタイルを計算しないので、位置・大きさを決めるクラス（張り付く区画の止まる位置など）と、動きと出し入れを決めるクラス（出る前に隠す `opacity-0`、演出の `animate-*` を付けるか外すかなど）は、クラス名を assertion してよい。色や見た目のクラスは見ない
- `async` の Server Component は Vitest で描画できない。中の計算を純関数に分けてテストし、画面は `verify-web-page` skill で確かめる
- `import "server-only"` を持つモジュールと `@/env` を読むモジュールも、そのままテストから読める（差し替えと env の値は `vitest.config.mts`）
- `@repo/api-schema`（と、それが読む `@repo/domain`）は build した `dist` を読む。turbo を通さずに流す（`pnpm --filter web test`・`apps/web` で `pnpm test`）ときは、初めてとパッケージを変えた後に `pnpm --filter "web^..." build` で web の依存を順に build する（ルートの `pnpm test` は turbo が先に build する）
- jsdom（`*.test.tsx`）は jsdom 29 の `engines` の Node（20 系は 20.19 以上、22 系は 22.13 以上、24 以上）で動く。満たさないと jsdom の依存の読み込みが `ERR_REQUIRE_ESM` で落ちる

## 動作確認（必須）

UI コード（`page.tsx` / Client Component / Server Action / 認証フロー等）を**実装・修正したら必ず Playwright MCP で実画面の動作確認**を行う。`pnpm build` の通過は型・ルート登録のチェックでしかなく、レンダリング不具合・hydration error・コンソールエラー・認証フローの動作は検出できない。

最低限の確認:
- `mcp__playwright__browser_navigate` で目的の URL のまま着地している（middleware による `/sign-in` リダイレクトに気付かず OK 判定しない）
- `mcp__playwright__browser_console_messages` の `level: "error"` が 0 件
- `mcp__playwright__browser_snapshot` で意図した要素（見出し / フォーム項目 / アクションボタン）が表示される

認証必須ページの検証は `pnpm --filter api issue-test-token <userId>` で発行した JWT を `app_access_token` / `app_refresh_token` cookie に注入する。手順は `verify-web-page` skill にまとめてあるので、UI 実装直後に自発的に呼び出すこと。

`pnpm build` だけで「動作確認済み」と報告するのは禁止。

## PR 作成時の before/after スクショ（必須）

**見た目に影響する Web の PR は、PR 本文に before/after スクリーンショットを必ず含める**。レビュアーが画面の変化を即座に把握できるようにするため。

ルール:
- 保存先: `docs/screenshots/{feature}/{before,after}.png`（`{feature}` は kebab-case の短い識別子）
- **既存ページ修正**: ブランチを切る前に main で before を撮る → 実装後に after を撮る → 両方コミット
- **新規ページ作成**: after のみで OK（PR 本文に「新規ページのため before なし」と明記）
- **見た目に影響しないリファクタ / 裏側変更 / docs のみ**: 不要（PR 本文に「UI 変更なし」と明記）
- 画像は **git に commit & push が必要**（`gh` の API では PR 本文用の画像 CDN へ直接アップロードできないため）
- **PR 本文では相対パスは表示されない**。必ず絶対 URL `https://github.com/<owner>/<repo>/raw/<branch>/docs/screenshots/{feature}/{before,after}.png` を使う

before の撮り忘れ対策: `git stash` → `git checkout main` → 撮影 → `git checkout <branch>` → `git stash pop` で後からでも復元できる。

詳細手順とテンプレ markdown は `verify-web-page` skill を参照。
