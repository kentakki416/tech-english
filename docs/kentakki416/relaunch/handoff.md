# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」から続きを頼む。

最終更新：2026-12-16（JST）。経緯は `decisions.md`（D1〜D175）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`。main を取り込んだら `pnpm install`・packages の build・`pnpm --filter api db:migrate`（オーナーの DB へは統括だけが流す）
3. `git fetch origin main kentakki416` し、この文書と `director/roadmap.md`（残りの step は「マージ済み」の無い節）を読む
4. 役割ごとにサブエージェントを立てる。依頼の文は `handoff/briefs/`（`team-rules.md` を全員、ほかは役割ごと）を読ませ、step・ポート・DB だけを書く
5. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 状態（2026-12-16）

- 12-13 までに #233〜#323 をマージした（M1〜M7 の大半と M8-1）。開いている PR は 0
- **M8-1（#319）は、Stripe のテスト環境の鍵を入れて D5（Stripe CLI で webhook を流した記録）を取るまで完了にしない**。オーナーの設定は D175 (5)
- デプロイの後でないと出せない step：M5-7e（#317 の api を min・prd に）、M6-1d（#322 を dev・min・prd に）、M7-2b（#311 を dev・min に）
- オーナーの決定待ち：O22 キャラクター（最後に決める。M7-6・M7-0c がその後）

## 割り当て（2026-12-16）

| 役割 | step | web | api | DB |
| --- | --- | --- | --- | --- |
| ディレクタ W（web の画面） | M5-5a を決める・web の PR の判定 | 6002 | 11380 | `tech-english_dev_dw` |
| ディレクタ A（api・DB・mobile・教材） | M4-6c の持ち方と M5-7d を決める・その他の PR の判定 | 6102 | 11480 | `tech-english_dev_da` |
| デザイナ 1 | M2-10d・M4-5c・M7-1a の判断 | 3700 | 8780 | `tech-english_dev_ds1` |
| デザイナ 2 | M6-3c ルミの `point` の姿（PR） | 3800 | 8880 | `tech-english_dev_ds2` |
| エンジニア 1 | M8-2 申し込みと解約の画面 | 3100 | 8180 | `tech-english_dev_e1` |
| エンジニア 2 | M3-C0 文法の下書きの取り込み | 3200 | 8280 | `tech-english_dev_e2` |
| エンジニア 3 | M3-8a ログインしていない頁のヘッダー | 3300 | 8380 | `tech-english_dev_e3` |
| エンジニア 4 | M3-4d 横に動く枠の部品 | 3400 | 8480 | `tech-english_dev_e4` |
| エンジニア 5 | M6-1e mobile の 44pt（Expo 8590） | — | 8580 | `tech-english_dev_e5` |
| エンジニア 6 | M5-7b 利用者の IP を api に渡す | 3600 | 8680 | `tech-english_dev_e6` |
| レビュアー n | 相互レビュー | 4n00 | 9n00 | `tech-english_dev_rNNN`（PR 番号） |

## 進め方の約束

`handoff/briefs/team-rules.md` にある。役割ごとの流れは同じ場所の `engineer.md`・`reviewer.md`・`director.md`・`designer.md`。
