# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」「次に着手する step」から続きを頼む。

最終更新：2026-12-20 13:30（JST）。経緯は `decisions.md`（D1〜D207）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`。main を取り込んだら `pnpm install`・packages の build・`pnpm --filter api db:migrate`（オーナーの DB へは統括だけが流す）。domain・packages が変わったら build して api を起動し直す
3. `git fetch origin main kentakki416` し、この文書と `director/roadmap.md`（残りの step は「マージ済み」の無い節）を読む
4. 役割ごとにサブエージェントを立てる。依頼の文は `handoff/briefs/`（`team-rules.md` を全員、ほかは役割ごと）を読ませ、step・ポート・DB だけを書く
5. **利用の上限（トークン切れ）で止まったら、そのまま止める。上限が戻っても統括が勝手に再開せず、オーナーの「再開して」を待つ**（2026-12-17 のオーナーの指示）
6. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 状態（2026-12-20 13:30 の時点）

- 12-20 に #342〜#351 をマージした（D197〜D207）。オーナーの main は `3aded176`（3000・3030・8080 で起動中）
- 12-20 に起こした step：M7-7（マージ済み）、M5-3a（マージ済み）、M3-4g（マージ済み）、M6-0a〜0d（D200。週のミッション）、M5-3b（上限の判定を api に）、M8-4（mobile の Pro の買い方。Q35 の後）
- **M8-1（#319）と M8-2（#334）は、Stripe のテスト環境の鍵を入れて M8-1 の D5 と M8-2a を終えるまで完了にしない**。オーナーの設定は D175 (5)
- デプロイの後でないと出せない step：M5-7e、M6-1d、M7-2b、M5-7f（`WEB_CLIENT_IP_SECRET` の後）、M6-0d（M6-0a を dev・min・prd に出した後）。#342 と #343 は同じリリースで web と api を同時に出す（D197 (3)・D204）
- オーナーの決定待ち：O22 キャラクター（最後に決める）、**Q35 mobile で Pro をどう買えるようにするか**（App Store の審査ガイドライン 3.1.1。推奨は最初は mobile に Pro のリンクを出さない。mobile をストアに出す前に決める）

### オーナーにお願いしていること

- Stripe のテスト環境の鍵（D175 (5)）。入れたら M8-1 の D5・M8-2a・M8-3 に着手できる
- #328 のデプロイの順：`seed-secrets.sh` → Vercel に同じ値 → Terraform apply → デプロイ（D187 (5)）
- CI の TFLint が AWS の OIDC の認証の段で落ちている（main でも同じ）。直すのは AWS の操作（D187）
- #332（M3-C1 第 1 章の下書き）の確認。確認用の画面は統括の作業ツリー（`/private/tmp/claude-501/s/891452563884/scratchpad/eng-10/wt`、DB `tech-english_dev_e10`）で web 5300・api 10380（セッションを閉じると止まる。再開したら立て直す）
- Q35（上）
- 公開の前に mobile を Android の実機で 1 回確かめる（#331・M6-1e）。M4-8 は API の費用のため保留

## 開いている PR

| PR | step | 作者の作業ツリー・DB | 状態 | 次にすること |
| --- | --- | --- | --- | --- |
| #332 | M3-C1 第 1 章の下書き（draft） | `eng-10/wt`・`tech-english_dev_e10` | オーナーの確認待ち | オーナーの返事を反映して `published` にする → 相互レビュー → ディレクタ A |
| #352 | M6-0a 週のミッション（domain・DB・api、migration `20261220034254_add_weekly_missions`） | `eng-35/m6-0a`・`tech-english_dev_e35` | 相互レビューの must 1（活動のトランザクションの中で tx を渡さずに読み、同時の答えで api 全体が止まる）・nit 3 を作者が直し中 | レビュアー 29 の再確認（`rev-29/wt`・`r352`）→ ディレクタ A |
| （未） | M5-3b 上限の判定を api の summary に | `eng-37/wt`・`tech-english_dev_e37` | 実装中 | 相互レビュー → ディレクタ A |

作業ツリーのパスは `/private/tmp/claude-501/s/891452563884/scratchpad/` の下。セッションが終わったら消えるので、再開したら branch から作り直す。

## 次に着手する step

- M6-0b（M6-0a のマージの後）→ M6-0c（web。デザイナが PR のスクリーンショットで確かめる）
- ほかは上の「デプロイの後」「鍵の後」「オーナーの決定の後」か、M2-6a（第 2 章の公開の後）・M7-0c（O22 の後）・M7-3（デプロイの後）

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
