# #184（M1-13）ディレクタの判定のメモ：途中（2026-12-04、オーナーの指示で中断）

- 判定の対象：head `d36cb93`（CI 成功、未解決のスレッド 0、CodeRabbit の CHANGES_REQUESTED あり）。**マージはしていない**
- main（#183 のマージの後の `01999b5`）より遅れている。合格ならマージの前に `gh pr update-branch 184` で取り込み、CI を待つ（A5）
- 読んだもの：PR の差分の一覧（46 ファイル、+1549 / −2）、レビュアー P の記録（scratchpad の `review-p-184.md`。must 0、完了条件を全部自分で再現）。本文は `director-184-body-orig.md` に保存した
- まだやっていないこと：
  - 自分の環境での再現：`pnpm --filter @repo/character-3d install-browser` → `export` を 2 回流して `git status` が空か、7 ファイルの大きさ、`pnpm --filter @repo/character-3d test`、`pnpm --filter web why three` が空か
  - 見本のページを自分で開いて録画し、書き出した静止画 3 つとシートの 15 コマを自分の目で見る（統括の依頼）
  - 本文の「完了条件の確認」と B・D・E・F の照合、判定の節を本文に足す
  - decisions.md の D65（`turbo-scope.test.sh` を detached HEAD で流すと一時の branch が残る件を小さな chore の PR に）・D66（M1-14 と M2-11 が `scripts/export.ts` で重なる件。後からマージする方が両方を足して全部を書き出し直し、`export-manifest.json` を更新）は未着手
- 残したもの：worktree `.claude/worktrees/review-director-184`（`d36cb93` の detached。`pnpm install` を流した）、`.claude/worktrees/docs-director`（`origin/kentakki416` の detached、未編集）。dev サーバと DB は作っていない
