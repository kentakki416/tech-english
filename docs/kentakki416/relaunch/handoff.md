# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」「次に着手する step」から続きを頼む。

最終更新：2026-12-20 18:30（JST）。経緯は `decisions.md`（D1〜D234）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`。main を取り込んだら `pnpm install`・packages の build・`pnpm --filter api db:migrate`（オーナーの DB へは統括だけが流す）。domain・packages が変わったら build して api を起動し直す
3. `git fetch origin main kentakki416` し、この文書と `director/roadmap.md`（残りの step は「マージ済み」の無い節）を読む
4. 役割ごとにサブエージェントを立てる。依頼の文は `handoff/briefs/`（`team-rules.md` を全員、ほかは役割ごと）を読ませ、step・ポート・DB だけを書く
5. **利用の上限（トークン切れ）で止まったら、そのまま止める。上限が戻っても統括が勝手に再開せず、オーナーの「再開して」を待つ**（2026-12-17 のオーナーの指示）
6. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 状態（2026-12-20 18:30 の時点）

- 12-20 に #342〜#377 をマージした（D197〜D234）。オーナーの main は `91915d7a`（3000・3030・8080 で起動中。#352 の後に migration は無い）
- **文法の第 2〜8 章は `status: draft` のまま main に入った**（D214・D218・D220・D223・D231・D232）。公開は M3-C9（8 章の確認をオーナーに 1 回でまとめて頼む）の返事の後に、章の番号の順で published に替える PR を出す。第 1 章は #332
- **作業ツリーから api を起動するときは `DB_NAME=<自分の DB>` を必ず付ける**（`apps/api/.env.local` の `DB_NAME` がオーナーの DB を指す）
- web は文法の中身を 1 時間キャッシュする。教材を変えた後に画面で確かめるときは、その作業ツリーの `apps/web/.next/dev/cache/fetch-cache` を消して web を起動し直す（オーナーの web も、教材の PR を取り込んだら同じ）
- web・admin の dev サーバがどのページも 404 で、ログに EMFILE が出たら `WATCHPACK_POLLING=true` で起動し直す（`team-rules.md`）
- **M8-1（#319）と M8-2（#334）は、Stripe のテスト環境の鍵を入れて M8-1 の D5 と M8-2a を終えるまで完了にしない**。オーナーの設定は D175 (5)
- デプロイの後でないと出せない step：M5-7e、M6-1d、M7-2b、M5-7f（`WEB_CLIENT_IP_SECRET` の後）、M6-0d（D208）、M0-5a の本番での実行（#363。まず計画だけを流して接続先と件数を確かめる。D222）。#342 と #343 は同じリリースで web と api を同時に出す（D197 (3)・D204）。#353 は api を先に出し、api を戻すときは web・admin も戻す（D209）
- オーナーの決定待ち：O22 キャラクター（最後に決める）、**Q35 mobile で Pro をどう買えるようにするか**（mobile をストアに出す前に決める）

### オーナーにお願いしていること

- Stripe のテスト環境の鍵（D175 (5)）。入れたら M8-1 の D5・M8-2a・M8-3 に着手できる
- #328 のデプロイの順：`seed-secrets.sh` → Vercel に同じ値 → Terraform apply → デプロイ（D187 (5)）
- CI の TFLint が AWS の OIDC の認証の段で落ちている（main でも同じ）。直すのは AWS の操作（D187）
- #332（M3-C1 第 1 章の下書き）の確認。確認用の画面は統括の作業ツリー（`/private/tmp/claude-501/s/891452563884/scratchpad/eng-10/wt`、DB `tech-english_dev_e10`）で web 5300・api 10380（セッションを閉じると止まる。再開したら立て直す）
- Q35（上）
- 12-20 に統括が聞いた 3 つ（返事待ち。勝手に進めない）：(a) 文法の 8 章の公開前の確認を、判断の表 1 枚とまとめて見られる画面 1 つで 1 回にまとめる形（M3-C9）でよいか (b)(c) local-setting リポジトリの coding-style skill の「性能」の節と design-mock skill の「共通の部品」の節（どちらも未コミット）をコミットしてよいか
- 公開の前に mobile を Android の実機で 1 回確かめる（#331・M6-1e）。M4-8 は後回し（O23。アプリの完成を優先）

## 開いている PR

| PR | step | 作者の作業ツリー・DB | 状態 | 次にすること |
| --- | --- | --- | --- | --- |
| #332 | M3-C1 第 1 章の下書き（draft） | `eng-10/wt`・`tech-english_dev_e10` | オーナーの確認待ち | M3-C9 の返事を反映 → 相互レビュー → ディレクタ A |
| #378 | M3-1d 正解を除いて問題を出すコマンド | `eng-62/wt`（DB なし） | 相互レビュー中（レビュアー 46） | 指摘を直す → ディレクタ A |
| #379 | M7-12 下に張り付いたバーのはみ出し | `eng-61/wt`・`e61` | 相互レビュー中（デザイナ 8・レビュアー 45。JS で幅を測る作りが重くないか） | 指摘を直す → ディレクタ W |

実装中（PR はまだ）：M2-6a（`eng-63/wt`・`e63`）、M7-10a（mobile、`eng-64/wt`・`e64`）、M7-11（`eng-65/wt`・`e65`）、M3-5g（`eng-66/wt`・`e66`）。

作業ツリーのパスは `/private/tmp/claude-501/s/891452563884/scratchpad/` の下。セッションが終わったら消えるので、再開したら branch から作り直す。

## 次に着手する step

- 上の実装中のものが PR になったら、デザイナ（web の画面）とレビュアーに同時に頼む
- そのほかは「デプロイの後」「鍵の後」「オーナーの決定の後」（M3-C9 の返事・Q35・O22）か、M7-3（デプロイの後）。roadmap の「マージ済み」の無い節で確かめる

## 割り当て（ポートと DB の目安）

| 役割 | web | api | DB |
| --- | --- | --- | --- |
| ディレクタ W（web の画面） | 6002 | 11380 | `tech-english_dev_dw` |
| ディレクタ A（api・DB・mobile・教材） | 6102 | 11480 | `tech-english_dev_da` |
| エンジニア n | 下の表から空いているもの | | `tech-english_dev_eNN` |
| レビュアー n | 4n00 など空いているもの | 9n00 など | `tech-english_dev_rNNN`（PR 番号） |

エンジニアのポートの組（web/api）：3100/8180・3300/8380・3400/8480・3600/8680・3900/8980・5100/10180・5200/10280。mobile は api 8580・Expo 8590。エンジニア 10 は 5300/10380（#332）。

前のセッションまでの DB（`tech-english_dev_m*`・`r262`〜`r323`・`k`・`l`・`n` など）が残っている。どの PR も使っていないので、空きが要るときは消してよい（オーナーの `tech-english_dev` と上の表の DB は残す）。

## 進め方の約束

`handoff/briefs/team-rules.md` にある。役割ごとの流れは同じ場所の `engineer.md`・`reviewer.md`・`director.md`・`designer.md`。12-17 に足したこと：指摘を直したら CI が緑になるのを見てから返す（engineer.md の 8）、作業中のコミットの件名を `wip` にしない（D191）、共有の Playwright は自分で開いたタブか自分の playwright-core だけを使う。
