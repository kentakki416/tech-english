# step10: テンプレートのメモの画面を web から外す（M1-10）

project-template から引き継いだ「メモ」の画面（`/memos` 以下）を web から消す。製品と関係の無い公開ページを無くすため。api の `/api/memo`・`memos` テーブル・mobile のメモ・`@repo/domain` の `MEMBERSHIP_TIERS` / `canShareMemo` は M7-2 で消すので、この step では触らない。

ほかの step と触るファイルが重ならないので、いつ入れてもよい。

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

| Route | 変化 |
| --- | --- |
| `/memos`・`/memos/new`・`/memos/[id]`・`/memos/[id]/edit` | 消す（404） |
| `/api/memos`（Route Handler） | 消す（404） |

### 消すファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/app/memos/`（`page.tsx`・`loading.tsx`・`actions.ts`・`new/page.tsx`・`[id]/page.tsx`・`[id]/edit/page.tsx`） | メモの画面と Server Action |
| `apps/web/src/app/api/memos/route.ts` | メモの Route Handler |
| `apps/web/src/components/features/memo/`（7 ファイル） | メモの部品 |
| `apps/web/src/features/memo/`（`memo.api.ts`・`memo.store.ts`） | API の呼び出しと zustand のストア |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/proxy.ts` | `PUBLIC_PATHS` から `/memos`・`/api/memos` とその上のコメントを消す |
| `apps/web/package.json`・`pnpm-lock.yaml` | `zustand` を消す（メモのストアだけが使っていた） |

## 参考モック

モックなし（画面を消すだけ）。

## 依存

なし。

## 処理フロー

```mermaid
flowchart TD
    grep1["memo を参照している所を探す"] --> del["メモの画面・部品・API の呼び出し・Route Handler を消す"]
    del --> proxy["proxy.ts の公開パスから消す"]
    proxy --> dep["zustand を依存から消す"]
    dep --> grep2{"web に memo の参照が残っていない"}
    grep2 -- いいえ --> del
    grep2 -- はい --> check["typecheck・build・/memos が 404"]
```

### 処理の流れ

1. `grep -rn "memo" apps/web/src` で、消すファイルの外からの参照を探す（`useMemo` などの React の名前を除く）
2. メモの画面・部品・API の呼び出し・Route Handler を `git rm` する
3. `proxy.ts` の `PUBLIC_PATHS` から `/memos`・`/api/memos` とその上のコメントを消す
4. `pnpm --filter web remove zustand` で依存から消す
5. web に `memo` の参照が残っていないこと、型チェックとビルドが通ることを確かめる（残っていれば 2 に戻る）
6. `/memos` が 404 になること、ほかの画面が今のまま動くことを確かめる

## 設計方針

- **web だけを消す**。api の `/api/memo` は mobile のメモの画面が使っているので、mobile と一緒に M7-2 で消す。`@repo/api-schema` のメモのスキーマも api が使うので残す
- **`zustand` を消す**。web でメモのストアだけが使っていた（確かめた）。残すと使われない依存が増え続ける。後で状態の管理が要るときに改めて選ぶ
- **公開パスから消す**。消した後もパスが残っていると、存在しない URL をログインなしで通す設定が残り、後で同じ名前のページを作ったときに意図せず公開される
- `/memos` を開いたら 404 にする（ホームへのリダイレクトは作らない）。リンクしている所が無く、旧い URL を覚えている人もいないため

## 対応内容

### `apps/web/src/proxy.ts`

`PUBLIC_PATHS` の先頭の 5 行（メモのコメントと 2 つのパス）を消す。ほかの行とコメントは変えない。

```diff
 const PUBLIC_PATHS = [
-  /**
-   * memo はユーザー非依存で、Express 側も `/api/memo` を公開にしている
-   */
-  "/memos",
-  "/api/memos",
   /**
```

### ファイルの削除と依存

```bash
git rm -r apps/web/src/app/memos apps/web/src/app/api/memos apps/web/src/components/features/memo apps/web/src/features/memo
pnpm --filter web remove zustand
```

## 動作確認

```bash
grep -rniE "memo" apps/web/src | grep -viE "usememo|memoize|react\.memo|\bmemo\(|memo し[たて]"
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

1 行目が何も返さないこと（`PassageReader.tsx` などの「memo したブロック」「memo して」は React の `memo` のことなので除く）。

`verify-web-page` skill で `/memos` を開き、404 の画面を `docs/screenshots/web-remove-memos/after-01-memos-404-{1280,375}.png` に撮る（「UI 変更なし」ではないが、消すだけなので before は要らない）。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | alice | `/memos`・`/memos/new`・`/memos/1` を開く | 404 の画面 |
| ログインなし | ログアウト | `/memos` を開く | 公開パスではなくなったので `/sign-in?redirect=/memos` に案内される。`/sign-in` は `redirect` を使わずログインの後は `/` に移るので、ログインした後に `/memos` を開き直すと 404 |
| API | alice | `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/memos`（cookie 付き） | 404 |
| 境界（ほかの画面） | alice | マイページ・問題一覧・解答・結果・単語帳・設定を開く | 今のまま動く。コンソールの error が 0 件 |
| mobile | ― | `pnpm --filter mobile typecheck` | 通る（mobile のメモは api を直接呼ぶので影響しない） |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| `/memos` が 404 になる | 画面と curl |
| ほかの画面が今のまま動く | 上の D3 の「境界」 |
| ★ web に memo の参照が残っていない | 上の grep |
| ★ `zustand` が web の依存に無い | `grep -n zustand apps/web/package.json` が何も返さない |

## 次の step での利用

- **M7-2（テンプレートの後片付け）**: api の `/api/memo`・`memos` テーブル・mobile の `apps/mobile/src/app/memo/`・`@repo/domain` の `MEMBERSHIP_TIERS` / `canShareMemo`・`@repo/api-schema` のメモのスキーマを消す
