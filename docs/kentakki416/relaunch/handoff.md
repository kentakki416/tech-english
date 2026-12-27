# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」「次に着手する step」から続きを頼む。

最終更新：2026-12-27 10:00（JST）。経緯は `decisions.md`（D1〜D257、O1〜O25）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`。ログは `~/Library/Logs/tech-english/`（`nohup pnpm --filter api dev > ~/Library/Logs/tech-english/api.log 2>&1 &` の形。scratchpad に置くと、セッションの片付けで消える）。main を取り込んだら `pnpm install`・packages の build・`pnpm --filter api db:migrate`（オーナーの DB へは統括だけが流す）。domain・packages が変わったら build して api と web を起動し直す
3. `git fetch origin main kentakki416` し、この文書と `director/roadmap.md`（残りの step は「マージ済み」の無い節）を読む
4. 役割ごとにサブエージェントを立てる。依頼の文は `handoff/briefs/`（`team-rules.md` を全員、ほかは役割ごと）を読ませ、step・ポート・DB だけを書く
5. **利用の上限（トークン切れ）で止まったら、そのまま止める。上限が戻っても統括が勝手に再開せず、オーナーの「再開して」を待つ**（2026-12-17 のオーナーの指示）
6. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 状態（2026-12-27 10:00 の時点。開発の step はオーナー待ち・デプロイ待ちだけになり、教材の段〈M9〉を進めている）

- **O25（2026-12-26 のオーナーの返事）**：文法 8 章は全部推奨どおり OK、読解の公開もチームに任せる、Q35 は mobile をストアに出す前に決める、**以後は推奨案のある判断はオーナーに聞かずに推奨で決めて報告する**、**開発の後は教材を充実させる**（M9）
- 12-26〜27 のマージ：#332（文法の第 1〜8 章を 1 本で公開。D253）、#392（M8-4 iOS・Android で外での購入の導線を隠す、web にアプリ用の法務の頁 `/legal/app/{slug}`。D256。CodeRabbit の古い CHANGES_REQUESTED は統括が取り下げた）、#394（M9-V1 単語の最初の束 317 語を公開。D257）。運用で M0-5（読解 47 件を公開、公開中 48 問・Easy 10。D252）と M9-R0（読解のソースに分野・技術のタグ。D255）を済ませた。M9 の計画は D254（roadmap の M9。26 step・一度きりの費用 $16〜24）
- オーナーの main は `25946f67`（3000・3030・8080 で起動中。#332 の後に api と web を起動し直した。migration なし）。オーナーの DB の退避は `~/Library/Application Support/tech-english/backups/`（M0-5 と M9-R0 の前）。**オーナーの DB の単語帳は #394 の 8 語の直しを取り込んでいない**（取り込みを流さない決まり。本番はデプロイの後の `import:starter-vocabulary` で入る）
- **教材の PR の進め方（12-26 から）**：作者は下書きができたら、全文（`exercises <章> --answers`）と、正解・キー・解説を除いた問題（`exercises <章>`）を scratchpad に書き出して統括に返す。統括が Agent の `model: sonnet` で「全文の見直し」と「正解を見ずに解く G2」を立てる（G2 のファイルは渡す前に読み取り専用にしてハッシュを取り、答えも読み取り専用にしてから `--answers` と照らす）。結果を作者に渡し、作者が直して `published` で PR を出す → 相互レビュー → ディレクタ A3 が判定
- **Q35 の調べ**：web で買った Pro をアプリ内課金なしで mobile で解放するのは、Apple 3.1.1・3.1.3(b) と Google Play の Payments ポリシーの 2 に反する見込み（O25 (3)）。ストアに出す前に「アプリ内課金をつなぐ」か「mobile では Pro を効かせない」かをオーナーが決める
- **作業ツリーから api を起動するときは `DB_NAME=<自分の DB>` を必ず付ける**（`apps/api/.env.local` の `DB_NAME` がオーナーの DB を指す）
- web は文法の中身を 1 時間キャッシュする。教材の PR を取り込んだら `apps/web/.next/dev/cache/fetch-cache` を消して web を、`@repo/grammar-content` を build して api を起動し直す（api は自動では読み直さない）
- web・admin の dev サーバがどのページも 404 で、ログに EMFILE が出たら `WATCHPACK_POLLING=true` で起動し直す（`team-rules.md`）
- **M8-1（#319）と M8-2（#334）は、Stripe のテスト環境の鍵を入れて M8-1 の D5 と M8-2a を終えるまで完了にしない**。オーナーの設定は D175 (5)
- デプロイの後でないと出せない step：M5-7e、M6-1d、M7-2b、M5-7f（`WEB_CLIENT_IP_SECRET` の後）、M6-0d（D208）、M0-5a の本番での実行（#363。まず計画だけを流して接続先と件数を確かめる。D222。M9-R0 のタグは済んだ）、**本番で `import:starter-vocabulary` と `generate:word-audio`（M9-V1。D257）**、**本番で文法 8 章が出るかを見る（D253）**、G8 は公開の 2 週間後（D35）。#342 と #343 は同じリリースで web と api を同時に出す（D197 (3)・D204）。#353 は api を先に出し、api を戻すときは web・admin も戻す（D209）
- CodeRabbit は無料枠の上限でほとんどの PR を skip している。古い head に付いた CHANGES_REQUESTED は、条件（相互レビューとディレクタが合格・未解決 0・CI 緑・`@coderabbitai review` を頼み直しても返らない）を満たせば統括が取り下げる（#378・#392）
- **片付けが止まっている**：終わった Claude セッションの一時フォルダ 169 個（`/private/tmp/claude-501/s/*` と `/private/tmp/claude-501/-Users-*/<セッション ID>`）の削除が、auto mode の確認で止められた（オーナーの許可待ち）。その中の `s/765101794166/scratchpad/eng-10/wt` で、古い #332 の確認画面（5300・10380）がまだ動いている。消したら DB `tech-english_dev_e10` も消してよい

### オーナーにお願いしていること

- Stripe のテスト環境の鍵（D175 (5)）。入れたら M8-1 の D5・M8-2a・M8-3 に着手できる
- 法務の【】のうちオーナーが書く 4 つ（運営者の氏名、問い合わせのアドレス、管轄の裁判所、適用の日）。プライバシーポリシーの住所は推奨の「ご請求があれば遅滞なくお知らせします」に決まった（O25 (6)）。値が届いたら 1 本の PR で埋める
- Q35（mobile をストアに出す前）、O22 キャラクター（最後に決める）
- #328 のデプロイの順：`seed-secrets.sh` → Vercel に同じ値 → Terraform apply → デプロイ（D187 (5)）。CI の TFLint が AWS の OIDC の認証の段で落ちている（D187）
- 公開の前に mobile を Android の実機で 1 回確かめる（#331・M6-1e）
- 終わったセッションの一時フォルダの削除の許可（上の「片付けが止まっている」）

## 開いている PR

12-27 のマージ：#393（M4-8。D258）、#395（M9-G9 第 9 章、初めての Pro の章。D259。オーナーの api・web を起動し直し、9 章を読み込んだ）。

| PR | step | 作者の branch・DB | 状態 | 次にすること |
| --- | --- | --- | --- | --- |
| #396 | M9-G10 第 10 章 | `content/grammar-relative-pronouns`・`e69` | 相互レビューの指摘を直し済み。#395 のマージを受けて main を取り込み `published` にしている | ディレクタの判定 → マージ |
| #397 | M9-G9a ホームの札（Free で第 1〜8 章を終えた人に Pro の章を案内） | `feat/home-next-chapter-pro`・`e70` | 相互レビュー中 | 直し → ディレクタ |
| #399 | O26 (3) キャラクターの案（デジモンの考え方を参考にしたバッシュ・ブレイス・ビット） | `d-char`・`dchar` | 相互レビュー中 | 直し → ディレクタ |
| （未） | M9-G11 第 11 章・M9-G12 第 12 章 | `eng-71`・`eng-72` | 下書き中（書けたら統括が見直しと G2 を頼む） | PR は第 10 章のマージの後に `published` |
| （運用） | M9-R1 読解 約 50 件 | `eng-73`・`e73` | 生成と確かめ中（費用の上限 $6）。オーナーの DB への import は統括 | 見直し → 公開 → import |
| （未） | O26 (1)(2) 3D 感とゲーム感の方向と `/design` の見本 | `d-ui`・`dui` | デザイナが作っている | 文書と PR → ディレクタ W が step に切る |

## 次に着手する step

- **M10 3D 感とゲーム感（O26。D260、roadmap の M10）の第 1 波**：M10-1 ボタンを立体にする（web）・M10-2 ボードのマスを立体にする（web）・M10-10 レベル（domain・api。作者が先に `design-feature` skill で設計書 `game-progression` を起こす）。M10-0（#398 の見本）は 12-27 11:13 にマージ済み（D264）なので、M10-1・M10-2 は main から切れる（`pressable-class-name.ts` を使う）。M10 は 3 人（web 2・domain と api 1）で、M9 の作者はそのまま。UI の step は roadmap の「M10 の UI の step で共通の完了条件」（Lighthouse を main と 3 回ずつ・動きを減らす設定の録画）を満たす。相棒の育ち（M10-C1〜C3）は O22 で育つ案を選んだ後
- M9-G11〜G14（第 2 部の残り 4 章。並行、マージは章の番号の順）。第 3 部（G15〜）は第 2 部の 6 章のマージの後
- M9-R1（読解の追加の 1 回目、約 50 件）：#393 のマージの後。生成は作者の DB で、オーナーの DB へは統括が import する（D254）
- M9-V2（単語の 2 つめの束）
- follow-up（#395 の申し送り）：第 1〜8 章を終えた Free の人のボードの札が「次の章ができたら…」のままで、Pro の第 9 章に触れない（web の文言。ディレクタ A3 の判定で step にする）
- M7-3 の残り（デプロイの後の項目、Windows・Android の実機、#2 を本番で計り直す）。M8-1 の D5・M8-2a・M8-3 は Stripe の鍵の後。M7-0c・M7-6 は O22 の後

## 割り当て（ポートと DB の目安）

| 役割 | web | api | DB |
| --- | --- | --- | --- |
| ディレクタ W（web の画面） | 6002 | 11380 | `tech-english_dev_dw`（alice の演出待ちの行など、確かめの行が足してある） |
| ディレクタ A（api・DB・mobile・教材） | 6102 | 11480（Expo 8590） | `tech-english_dev_da` |
| エンジニア n | 下の表から空いているもの | | `tech-english_dev_eNN` |
| レビュアー・デザイナ n | 4100〜4600 など空いているもの | 9100〜9700 など | `tech-english_dev_rNNN`・`dNNN`（PR 番号）。作者の DB に確かめの状態があれば、それを写す |

エンジニアのポートの組（web/api）：3100/8180・3300/8380・3400/8480・3600/8680・3900/8980・5100/10180・5200/10280。mobile は api 8580・Expo 8590。5300/10380 は前のセッションの古い #332 の確認画面（片付け待ち）。ディレクタ A3 は web 6202・api 11580・DB `tech-english_dev_da3`。

前のセッションまでの DB（`tech-english_dev_m*`・`r262`〜`r382`・`e21`〜`e60`・`k`・`l`・`n` など）が残っている。どの PR も使っていないので、空きが要るときは消してよい（オーナーの `tech-english_dev`、上の表の DB は残す。`e10` は古い #332 の確認画面の片付けの後に消す）。

## 進め方の約束

`handoff/briefs/team-rules.md` にある。役割ごとの流れは同じ場所の `engineer.md`・`reviewer.md`・`director.md`・`designer.md`。12-24 に統括がやって、うまくいったこと：

- 画面の見た目の判断が要る PR は、レビュアーとデザイナを並べて立てる（コードと崩れはレビュアー、見た目はデザイナ）。2 人の結果がそろってから作者にまとめて渡す
- 指摘を直した後は、レビュアーを立て直さずにディレクタが直した箇所を見る
- G2 の別のモデルの解き直しは、統括が Agent の `model: sonnet` で立て、作者が作った問題だけのファイル（正解・キー・解説なし）を別のフォルダに写して、それだけを読ませる。答えは書き終えたら読み取り専用にしてハッシュを取ってから作者に渡す
- マージの後の作業ツリーは、その作業ツリーを使っているエージェントが止まってから消す（12-24 にディレクタが使っている途中の作業ツリーを消した）
