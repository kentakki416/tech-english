# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」「次に着手する step」から続きを頼む。

最終更新：2026-12-25 19:10（JST）。経緯は `decisions.md`（D1〜D251、O1〜O24）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`。ログは `~/Library/Logs/tech-english/`（`nohup pnpm --filter api dev > ~/Library/Logs/tech-english/api.log 2>&1 &` の形。scratchpad に置くと、セッションの片付けで消える）。main を取り込んだら `pnpm install`・packages の build・`pnpm --filter api db:migrate`（オーナーの DB へは統括だけが流す）。domain・packages が変わったら build して api と web を起動し直す
3. `git fetch origin main kentakki416` し、この文書と `director/roadmap.md`（残りの step は「マージ済み」の無い節）を読む
4. 役割ごとにサブエージェントを立てる。依頼の文は `handoff/briefs/`（`team-rules.md` を全員、ほかは役割ごと）を読ませ、step・ポート・DB だけを書く
5. **利用の上限（トークン切れ）で止まったら、そのまま止める。上限が戻っても統括が勝手に再開せず、オーナーの「再開して」を待つ**（2026-12-17 のオーナーの指示）
6. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 状態（2026-12-25 19:10 の時点。オーナーの返事を待たずに進められる step が無くなった）

- 12-25 に #389（M2-7b）・#390（M7-13）・#391（M2-7c）をマージした（D249〜D251）。オーナーの main は `0738777c`（3000・3030・8080 で起動中。web だけの変更で、#352 の後に migration は無い）。開いている PR は #332 だけ
- **M3-C9 は (a)(b) が済み、オーナーの返事を待っている**（O24・D247）。1 枚は kentakki416 の `content/grammar/owner-review.md`。確認の画面は web 5500・api 10580（作業ツリー `/private/tmp/claude-501/s/636899376328/scratchpad/c9/wt` = main ＋ #332 の head をローカルでだけ merge、DB `tech-english_dev_c9`、ログ `~/Library/Logs/tech-english/c9-*.log`）。セッションを閉じると作業ツリーが消えうるので、再開したら動いているかを確かめ、止まっていれば同じ形で立て直す。返事が来たら (c)：章の番号の順に、返事の直しと `published` への替えの PR を出す。第 1 章（#332）は第 2〜8 章とそろっておらず、別のモデルの「直す」6 件（1-f〜1-k）と、キーから読めない 11 問の解き直しが残る（D247 (2)。第 1 章の公開の PR で入れる）
- **M7-3 はローカルでできる部分を済ませた**（D248。`director/m7-3-local.md`）。完成の定義の #1・#2・#4・#6 は満たし、「劣る」0・H の主要 0。#2 は約 7 分だが、教材の目安どおりに読むと 9.5〜10 分でぎりぎりなので本番でもう一度通す。#4 の文法の Pro の章の鍵と読み上げの拡張の鍵は未確認。残りはデプロイの後の項目と Windows・Android の実機
- **文法の第 2〜8 章は `status: draft` のまま main にある**
- **作業ツリーから api を起動するときは `DB_NAME=<自分の DB>` を必ず付ける**（`apps/api/.env.local` の `DB_NAME` がオーナーの DB を指す）
- web は文法の中身を 1 時間キャッシュする。教材を変えた後に画面で確かめるときは、その作業ツリーの `apps/web/.next/dev/cache/fetch-cache` を消して web を起動し直す（オーナーの web も、教材の PR を取り込んだら同じ）
- web・admin の dev サーバがどのページも 404 で、ログに EMFILE が出たら `WATCHPACK_POLLING=true` で起動し直す（`team-rules.md`）
- **M8-1（#319）と M8-2（#334）は、Stripe のテスト環境の鍵を入れて M8-1 の D5 と M8-2a を終えるまで完了にしない**。オーナーの設定は D175 (5)
- デプロイの後でないと出せない step：M5-7e、M6-1d、M7-2b、M5-7f（`WEB_CLIENT_IP_SECRET` の後）、M6-0d（D208）、M0-5a の本番での実行（#363。まず計画だけを流して接続先と件数を確かめる。D222）。#342 と #343 は同じリリースで web と api を同時に出す（D197 (3)・D204）。#353 は api を先に出し、api を戻すときは web・admin も戻す（D209）
- CodeRabbit は無料枠の上限でほとんどの PR を skip している。古い head に付いた CHANGES_REQUESTED は、条件（相互レビューとディレクタが合格・未解決 0・CI 緑・`@coderabbitai review` を頼み直しても返らない）を満たせば統括が取り下げる（#378 で 1 回）
- オーナーの決定待ち：O22 キャラクター（最後に決める）、**Q35 mobile で Pro をどう買えるようにするか**（mobile をストアに出す前に決める）
- 12-20 に聞いた (b)(c)（local-setting の skill のコミット）は、local-setting の main で済んでいた（coding-style の「性能」は #20 でマージ、design-mock は削除）

### オーナーにお願いしていること

- **M3-C9 の返事**：`content/grammar/owner-review.md` に、章ごとに「OK」か、違う行の番号と案を書く。画面はシークレットウィンドウで http://localhost:5500/api/dev/login?as=alice → http://localhost:5500/grammar
- Stripe のテスト環境の鍵（D175 (5)）。入れたら M8-1 の D5・M8-2a・M8-3 に着手できる
- #328 のデプロイの順：`seed-secrets.sh` → Vercel に同じ値 → Terraform apply → デプロイ（D187 (5)）
- CI の TFLint が AWS の OIDC の認証の段で落ちている（main でも同じ）。直すのは AWS の操作（D187）
- Q35（上）
- 公開の前に mobile を Android の実機で 1 回確かめる（#331・M6-1e。#380・#387 の実機での折り返しの確かめも M6-1e の節に足した）。M4-8 は後回し（O23。アプリの完成を優先）

## 開いている PR

| PR | step | 作者の branch・DB | 状態 | 次にすること |
| --- | --- | --- | --- | --- |
| #332 | M3-C1 第 1 章の下書き（draft） | `content/grammar-publish-sentence-core`・`e10` | オーナーの確認待ち（M3-C9） | 返事と D247 (2) の残りを反映 → 相互レビュー → ディレクタ A |

## 次に着手する step

- M3-C9 (c)（オーナーの返事の後）：第 1 章（#332 に返事と 1-f〜1-k を入れる）→ 第 2〜8 章を published に替える PR を章の番号の順に
- M7-3 の残り（デプロイの後の項目、Windows・Android の実機、#2 を本番で計り直す）
- M8-1 の D5・M8-2a・M8-3 は Stripe の鍵の後。M7-0c・M7-6 は O22 の後。M4-8 は後回し（O23）
- ディレクタ W（M7-3 のローカルと #389〜#391 の判定）とディレクタ A（M3-C9）は、再開したら新しく立てる

## 割り当て（ポートと DB の目安）

| 役割 | web | api | DB |
| --- | --- | --- | --- |
| ディレクタ W（web の画面） | 6002 | 11380 | `tech-english_dev_dw`（alice の演出待ちの行など、確かめの行が足してある） |
| ディレクタ A（api・DB・mobile・教材） | 6102 | 11480（Expo 8590） | `tech-english_dev_da` |
| エンジニア n | 下の表から空いているもの | | `tech-english_dev_eNN` |
| レビュアー・デザイナ n | 4100〜4600 など空いているもの | 9100〜9700 など | `tech-english_dev_rNNN`・`dNNN`（PR 番号）。作者の DB に確かめの状態があれば、それを写す |

エンジニアのポートの組（web/api）：3100/8180・3300/8380・3400/8480・3600/8680・3900/8980・5100/10180・5200/10280。mobile は api 8580・Expo 8590。5300/10380 は前の #332 の確認画面（第 1 章だけ）、5500/10580 は M3-C9 の確認画面（8 章）。

前のセッションまでの DB（`tech-english_dev_m*`・`r262`〜`r382`・`e21`〜`e60`・`k`・`l`・`n` など）が残っている。どの PR も使っていないので、空きが要るときは消してよい（オーナーの `tech-english_dev`、上の表の DB、`e10`・`c9` は残す）。

## 進め方の約束

`handoff/briefs/team-rules.md` にある。役割ごとの流れは同じ場所の `engineer.md`・`reviewer.md`・`director.md`・`designer.md`。12-24 に統括がやって、うまくいったこと：

- 画面の見た目の判断が要る PR は、レビュアーとデザイナを並べて立てる（コードと崩れはレビュアー、見た目はデザイナ）。2 人の結果がそろってから作者にまとめて渡す
- 指摘を直した後は、レビュアーを立て直さずにディレクタが直した箇所を見る
- G2 の別のモデルの解き直しは、統括が Agent の `model: sonnet` で立て、作者が作った問題だけのファイル（正解・キー・解説なし）を別のフォルダに写して、それだけを読ませる。答えは書き終えたら読み取り専用にしてハッシュを取ってから作者に渡す
- マージの後の作業ツリーは、その作業ツリーを使っているエージェントが止まってから消す（12-24 にディレクタが使っている途中の作業ツリーを消した）
