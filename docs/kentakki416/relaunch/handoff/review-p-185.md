# #185（M1-9a エラーと 404 の画面）相互レビュー：エンジニア P — **途中**

オーナーの指示で今日の作業を止めたため、途中で区切った。画面での再現（api を落としての確認・404・375px / 1280px）はまだしていない。

- 対象：`fix/web-error-pages` の head `4880498d`（レビュー用の worktree `.claude/worktrees/review-p-185` を detached で作った。main `01999b56` = merge-base で、main に追従している）
- 照らしたもの：origin/kentakki416 の decisions.md の D57・D18 (3)・D50 (2)・D55 (3)・D62 (5)、roadmap.md の M1-9a、quality-gate.md
- ここまでの結論：**must 0（ここまでに見た範囲で）**。imo 0・nits 1

## 確かめたこと

| 項目 | 結果 | 確かめ方 |
| --- | --- | --- |
| main と PR で CSS の値の変わった規則が 0 | ✅ | main（merge-base）と PR の `apps/web/src` を `git archive` で取り出し、同じ `@tailwindcss/postcss` で組み立てて宣言ごとに比べた（自分で書いた `review-p-185/scripts/compile-and-diff-css.mjs`）。値の変わった規則 0。消えたのは前の `error.tsx`・`not-found.tsx` だけが使っていた規則と既定のパレットの変数 12 個（`--color-red-500`・`--color-zinc-50`〜`950`）、足したのは `FallbackScreen` の 5 個の規則と `--font-weight-extrabold`。作者の記録と同じ |
| 既定のパレットのクラスを書くと lint が落ちる | ✅ | 一時的なファイルに 15 個のクラスを書いて `npx eslint`：`bg-zinc-50`・`text-red-500`・`border-gray-200/50`・`hover:bg-slate-800`・`ring-blue-500`・`from-amber-400`・`fill-rose-500`・`shadow-zinc-900`・`decoration-sky-500` の 9 個が `tailwindcss/no-custom-classname` で error。`bg-white`・`bg-black/60`・`bg-transparent`・`text-current`・トークン・任意値（`bg-[#fafafa]`）は通る（任意値は C3 の grep が見る）。ファイルは消した |
| `bg-transparent`・`bg-current`・`border-current` が `--color-*: initial` の後も効く | ✅ | 上の CSS の比較で、使っている規則（`button-class-name.ts` など 15 か所）の値が変わっていない |
| `apps/web/src` の既定のパレットの色のクラスが 0 | ✅ | 完了条件の grep が 0 |
| 足したテスト 3 ファイル・6 件が通る | ✅ | `apps/web` で `npx vitest run` の 3 ファイル：6 件成功 |
| 直す前に落ちるテスト（E7） | ✅ | コミットの順は `3462cf0`（テストだけ）→ `a1df51b`（直し）。`apps/web/src/app/error.tsx` だけを main のものに戻して `test/app/error.test.tsx` を流すと 3 件中 2 件が落ちた（戻した） |
| コードを読んだ | ― | `(with-nav)/error.tsx`・`error.tsx`・`not-found.tsx`・`FallbackScreen.tsx`・`RetryButton.tsx`・`globals.css`・テスト 3 ファイル。`AppShell` は `<main>` を持たず各ページが `<main>` を持つので、`FallbackScreen` の `<main>` は重ならない。640px 以上は上のバーも下のタブも無いので `sm:min-h-dvh` で合う |

## まだ確かめていないこと

- 画面での再現（dev / 本番ビルドのサーバはまだ起動していない）：api を落としてホームと一覧がナビを残したままエラーになり、api を戻して「もう一度読み込む」でページを開き直さずに戻る／結果の画面（root の `error.tsx`）／`/passages/999999` と `/no-such-page` の 404／375px と 1280px
- 作者が試していない道筋：単語帳・進捗・設定でのエラー、2 回続けて失敗したとき、キーボードだけで回復
- web の lint・typecheck の全体（CI は成功している）

準備したもの：DB `tech-english_dev_p`（`tech-english_dev` から写した）、worktree の依存と package の build（済み）。再開するときは、api を `DB_NAME=tech-english_dev_p PORT_API=9280`、作者の `m1-9a/proxy.cjs` を `LISTEN_PORT=9281 TARGET_PORT=9280 CONTROL_PORT=9282` で間に置き、web を `API_URL=http://localhost:9281 PORT_WEB=4200` の本番ビルドで起動する予定だった

## ここまでの指摘

### must

なし（ここまでに見た範囲で）。

### imo

なし。

### nits

1. **iPhone の下の安全域の分だけ、ナビの内側の 404・エラーがスクロールしうる**（`apps/web/src/components/ui/FallbackScreen.tsx` L21 の `min-h-[calc(100dvh-var(--nav-bar-h,0px)*2)]`）。`AppShell` の本文の下の余白は `var(--nav-bar-h)+env(safe-area-inset-bottom)` なので、合計が `100dvh + safe-area-inset-bottom` になる。Playwright では安全域が 0 なので作者の確認（`scrollHeight` 667）では出ない。引くなら `-env(safe-area-inset-bottom)` も足す。実機で確かめてからでよい

## 統括が認めた判断への意見

ここまでに読んだ範囲では異論なし（`--color-white`・`--color-black` を残す、`console.error` を外す、`global-error.tsx` は直さない、エラーと 404 にキャラクターを出さない）。コンソールの error 2 件・C11 対象外・取り直しに失敗したときの伝え方の follow-up は、画面での再現の後に見る予定だった。
