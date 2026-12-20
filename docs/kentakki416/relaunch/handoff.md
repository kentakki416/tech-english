# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」「次に着手する step」から続きを頼む。

最終更新：2026-12-20 18:50（JST）。経緯は `decisions.md`（D1〜D235）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`。main を取り込んだら `pnpm install`・packages の build・`pnpm --filter api db:migrate`（オーナーの DB へは統括だけが流す）。domain・packages が変わったら build して api を起動し直す
3. `git fetch origin main kentakki416` し、この文書と `director/roadmap.md`（残りの step は「マージ済み」の無い節）を読む
4. 役割ごとにサブエージェントを立てる。依頼の文は `handoff/briefs/`（`team-rules.md` を全員、ほかは役割ごと）を読ませ、step・ポート・DB だけを書く
5. **利用の上限（トークン切れ）で止まったら、そのまま止める。上限が戻っても統括が勝手に再開せず、オーナーの「再開して」を待つ**（2026-12-17 のオーナーの指示）
6. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 状態（2026-12-20 18:50 の時点。オーナーの指示でキリの良いところで止めた）

- 12-20 に #342〜#377 をマージした（D197〜D235）。18:45 にオーナーの「一旦、キリが良いところで止めて」で、開いている PR の直しを push したところで全員を止めた。オーナーの main は `91915d7a`（3000・3030・8080 で起動中。#352 の後に migration は無い）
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

| PR | step | 作者の branch・DB | 状態 | 次にすること |
| --- | --- | --- | --- | --- |
| #332 | M3-C1 第 1 章の下書き（draft） | `content/grammar-publish-sentence-core`・`e10` | オーナーの確認待ち | M3-C9 の返事を反映 → 相互レビュー → ディレクタ A |
| #378 | M3-1d 正解を除いて問題を出すコマンド | `feat/grammar-exercises-command` | 相互レビューの must 1・imo 2 を直した（0b9ebcb4、CI 緑） | 新しい head で CodeRabbit が CHANGES_REQUESTED（未解決 3）→ 作者が読んで直す。本文の「CodeRabbit は上限でレビューしなかった」を直す → ディレクタ A。マージの後に M3-C9a |
| #379 | M7-12 下に張り付いたバーのはみ出し | `fix/sticky-bar-overflow`・`e61` | JS の計測をやめ、`-mx-4 px-4` の CSS だけに作り直した（4233895e、CI 緑）。読解の結果のバーの余白もそろえた | 作り直したので、デザイナ（前は デザイナ 8）に直した箇所を再確認 → ディレクタ W |
| #380 | M7-10a mobile の言葉と表示を web にそろえる | `fix/mobile-wording-web-align`・`e64` | レビュアー 47 の 4 件を直した（0c861f5、CI 緑） | ディレクタ A。幅 360 の web 表示で日の要約が 2 行（実機は未確認） |
| #381 | M3-5g 節の最後の問いの直後に完了を押せる | `fix/grammar-section-complete-after-last-answer`・`e66` | デザイナ 9 の must（最後の帯のボタンを primary の「この節を完了する」に）とレビュアー 48 の nit を直した（858b20a、CI 緑） | 375×667 のタッチ・1280×800 の撮り直しと動作確認のコメントの更新 → ディレクタ W |
| #382 | M7-11「覚えた単語」を「定着した単語」に | `fix/web-vocabulary-learned-wording`・`e65` | デザイナ 10：指摘 0（「定着した単語」を推奨）。レビュアー 49：nit 2（説明コメント 2 か所 `vocabulary.api.ts:28`・`vocabulary-limit.ts:56`、`api-schema` の `learning-progress.ts:76` の説明を API の言葉で） | 作者が nit を直す → ディレクタ W |

PR の無い branch：`fix/learning-path-cross-unit-jump`（M2-6a。テスト fad4d44e・直し db88019b、`e63`）。(a) 右側の籠と (c) 2 つ目のユニット・報酬のマスの ✓ は問題なし。(b) ユニットをまたぐ跳びの 3 つの崩れ（1280×800 で頭が縮めた帯の裏、375×812 で着地が下のタブの裏、375×667 の演出待ちの 1 歩目が画面の外）を直した。残り：375×667 のまたぐ跳びは着地が約 1.3 秒下のタブに隠れる、またぐ跳びが設計の 40px より高い（約 151〜175px）→ デザイナの判断。録画を `docs/screenshots/learning-path-cross-unit-jump/` に mp4 で置き、create-pr・pr-review をしてから相互レビュー

作業ツリーのパスは `/private/tmp/claude-501/s/891452563884/scratchpad/` の下。セッションが終わったら消えるので、再開したら branch から作り直す。レビューの結果のファイル（`designer-N/design-NNN.md`・`rev-N/review-NNN.md`）も同じ場所にあり、消えていたら PR 本文の「相互レビューの記録」を見る。

## 次に着手する step

- 上の表の「次にすること」
- 起こす step（ディレクタが roadmap に足す）：
  - mobile の「覚えた単語」を「定着した単語」にそろえる（#382 の後）：`apps/mobile/src/app/(tabs)/vocabulary.tsx` の 215・221・231 行（数の名前・読み上げの名前・間隔の最後）、`apps/mobile/src/features/vocabulary/vocabulary-limit.ts` の 29・32 行（#380 の上限の文）
  - #381 の範囲外（main から）：完了の送信中に disabled でフォーカスが body に落ち、失敗した後に Enter が効かない／375 で帯の下の余白が下のタブの裏に入る／完了の後に答えた問題を見返す道が無い
  - 文法のプランの比較表の注記が 375px で「新 / しい」と語の途中で折り返す（#382 のデザイナ。main から）
- M3-C9a（#378 の後、M3-C9 の前）：教材の 2 件の直しと、設問のキーで正解が読める 89 問の G2 の解き直し（#378 の `exercises` の出力で。別のモデルへの依頼は統括）
- ディレクタは W2・A3 とも文脈が大きくなっていたので、再開したら新しく立てる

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
