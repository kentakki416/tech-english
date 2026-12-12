# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」から続きを頼む。

最終更新：2026-12-13（JST）。12-09 より前の経緯は `decisions.md`（D1〜D109）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`
3. `git fetch origin main kentakki416` し、この文書・`director/roadmap.md`・`director/quality-gate.md` の要る節だけを読む（`decisions.md` は grep で絞る）
4. 役割ごとにサブエージェントを立て、下の「進め方の約束」を最初に読ませる
5. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 12-12〜13 にマージしたもの（D110〜D133）

| PR | step | D |
| --- | --- | --- |
| #233 | M2-10 救済の残りと節目のお祝い | D110 |
| #260・#261・#262 | M3-2b admin の文法の集計・M4-1 並べ替えとおすすめの 1 問・フォーカスの輪の定数 | D112・D111・D114 |
| #265・#269・#270 | M4-2 読解の一覧・M4-2a 条件を残す・M4-2b 技術タグ | D113・D117・D121 |
| #266・#267・#268 | M4-3 単語の最初の束・M4-9 新しい単語 1 日 20 語・M4-4 単語の一覧の API | D115・D116・D119 |
| #271・#275・#278 | M2-10a・M2-10b・M2-10c 救済の説明（#278 は M4-5a の「頁を移ったら上から開く」も含む） | D118・D126・D127 |
| #272・#273・#279 | M4-5 単語の一覧の画面・M4-4a 件数をそろえる・M4-5b 見出し語で探す | D120・D123・D129 |
| #264・#274 | 効果音・M4-7 選択肢を種で混ぜる | D122・D124 |
| #276 | M4-9a 上限に達した日の単語帳の案内 | D125 |
| #277・#280 | M4-6 辞書の短い意味・M4-6a・M4-6b 結果と mobile | D128・D130 |
| #281 | M5-1 Free の新しい問題 1 日 2 問 | D131 |
| #283 | M5-2 上限の案内 | D133 |

**次のデプロイの前提**：#283 と M5-5（#285）を一緒に入れる（M5-5 より先だと「Pro プランを見る」が 404）。dev・prd・min に `PLAN_PROMO_PRO_UNTIL` を `seed-secrets.sh` で入れてからデプロイする（D131 (2)・D133 (4)）。#282 の migration はデプロイの前に流す。

## 開いている PR と止まっている理由

| PR | step | 状態 |
| --- | --- | --- |
| #285 | M5-5 プランの画面 | ディレクタは合格（D134）。CodeRabbit の古いレビュー（CHANGES_REQUESTED と未解決のスレッド）で止まり、オーナーに取り下げを確かめている。controller の README が #282・#284 と隣の行で衝突するので先に入れてよい |
| #282 | M6-1 予定の保存 | ディレクタは合格（D132）。#285 と同じ理由で止まっている |
| #284 | M6-2 初回の設定と設定画面の予定 | #282 の後 |
| #286 | M5-3 単語帳の上限 | #285 の後に、プランの画面の比較表に行を足す must が残る |
| #263 | キャラクターの案 | デザイナが作業中 |

## オーナーの返事待ち

| 問い | 推奨・メモ |
| --- | --- |
| CodeRabbit の古いレビューの取り下げ（#285・#282） | 指摘を直すか理由を書いて resolve した後に dismiss（品質ゲートの A4） |
| 手元（dev）の `PLAN_PROMO_PRO_UNTIL` | 入れないと Free の上限がかかる。手元で全員 Pro にするかを決める |
| M5-4 の読み上げの拡張 | オーナーの返事の後に M5-4 に入る |
| M0-5・Q17〜Q31（前から） | 公開する問題の増やし方、法務と決済。中身は `decisions.md` |

## 進め方の約束

各エージェントに最初に読ませる。

- リポジトリは `/Users/kentafujimori/workspace/local/project/tech-english`。**main の作業ツリーはオーナーのアプリが使うので触らない**。作業は `git worktree add <scratchpad>/<step> -b <branch> origin/main` で作り、`.env.keys` を main の作業ツリーから写す（または symlink）、`pnpm install`、`pnpm turbo run build --filter="./packages/**" --filter="./domain/**"`
- **ポート**：3000・3030・8080 はオーナーのアプリ。各役割は統括が割り当てたポートだけを使う（ディレクタは web 6002・api 11380。6000 は X11 の予約で Next が起動を拒む）。Playwright のブラウザは共用で、cookie はポートで分かれないので、自分の context を作ってログインし直す
- **DB**：`tech-english_dev` はオーナーのアプリの DB。migration・seed・取り込みを流さない。自分の DB を作り、api は `DB_NAME=<自分の DB>` をコマンドの前に付ける（`.env.local` の `DB_NAME` より優先）。cron の task は `DB_NAME` を見ないので `DATABASE_URL` を自分の DB に向ける
- web・admin の dev サーバが全部の route で 404・EMFILE になるときは `WATCHPACK_POLLING=true` を付けて起動する
- 終わったら自分の dev サーバを止め、自分の DB と作業ツリーを片付ける
- 確かめるのは触った package の lint と typecheck だけ。**テストはローカルで流さない（CI が流す）**。テストのコードは書く
- API を足す・変えたら `apps/api/src/controller/README.md` も直す
- 子のエージェントは作らない
- PR は `create-pr` skill の形（タイトルは短く、動作確認はコメント 1 件）。**pr-review は 1 回まで**。レビューの指摘は GitHub に投稿しない。マージはディレクタだけ
- **出力は短く**（PR 本文・コメント・報告。最後の報告は 8 行以内：PR の URL、決めたこと、lint・typecheck の結果、見てほしい点）
- docs（`kentakki416` ブランチ）は自分の detached の作業ツリーで書き、`git push origin HEAD:kentakki416`。`decisions.md` に行を足すのはディレクタだけ
- 日本語で書く。DB は「`users` テーブル」「`plan` カラム」の形。コミットの末尾は `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
