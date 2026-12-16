# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」「次に着手する step」から続きを頼む。

最終更新：2026-12-17（JST）。経緯は `decisions.md`（D1〜D195）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`。main を取り込んだら `pnpm install`・packages の build・`pnpm --filter api db:migrate`（オーナーの DB へは統括だけが流す）。domain・packages が変わったら build して api を起動し直す
3. `git fetch origin main kentakki416` し、この文書と `director/roadmap.md`（残りの step は「マージ済み」の無い節）を読む
4. 役割ごとにサブエージェントを立てる。依頼の文は `handoff/briefs/`（`team-rules.md` を全員、ほかは役割ごと）を読ませ、step・ポート・DB だけを書く
5. **利用の上限（トークン切れ）で止まったら、そのまま止める。上限が戻っても統括が勝手に再開せず、オーナーの「再開して」を待つ**（2026-12-17 のオーナーの指示）
6. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 状態（2026-12-17 の作業を止めた時点）

- 12-16〜17 に #324〜#331・#334〜#340 をマージし、#333 を閉じた（D180〜D195）。オーナーの main は `27c3cbc2`
- オーナーの指示で作業を止めた。開いている PR は #332（draft）だけ。着手しかけた 4 つの step（下の表）はコードを書く前に止め、作業ツリーと branch は消した
- **M8-1（#319）と M8-2（#334）は、Stripe のテスト環境の鍵を入れて M8-1 の D5 と M8-2a を終えるまで完了にしない**。オーナーの設定は D175 (5)
- デプロイの後でないと出せない step：M5-7e（#317 の api を min・prd に）、M6-1d（#322 を dev・min・prd に）、M7-2b（#311 を dev・min に）、M5-7f（`WEB_CLIENT_IP_SECRET` を入れたデプロイの後。D187 (5)）。デプロイの後に確かめること：#337 の Vercel のキャッシュ（M7-3 に書いた）、min の API Gateway の X-Forwarded-For（M7-3）
- オーナーの決定待ち：O22 キャラクター（最後に決める。M7-6・M7-0c がその後）

### オーナーにお願いしていること

- Stripe のテスト環境の鍵（D175 (5)）。入れたら M8-1 の D5・M8-2a・M8-3 に着手できる
- #328 のデプロイの順：`seed-secrets.sh` → Vercel に同じ値 → Terraform apply → デプロイ（D187 (5)）
- CI の TFLint が AWS の OIDC の認証の段で落ちている（main でも同じ）。直すのは AWS の操作（D187）
- #332（M3-C1 第 1 章の下書き）の確認。確認用の画面は eng-10 の作業ツリー（`/private/tmp/claude-501/s/306066784259/scratchpad/eng-10/wt`、DB `tech-english_dev_e10`）で api 10380・web 5300 に立てていた（セッションを閉じると止まる。再開したら立て直す）
- 公開の前に mobile を Android の実機で 1 回確かめる（#331）。M4-8 は API の費用のため保留

## 開いている PR

| PR | step | 作者の作業ツリー・DB | 状態 | 次にすること |
| --- | --- | --- | --- | --- |
| #332 | M3-C1 第 1 章の下書き（draft） | `eng-10/wt`・`tech-english_dev_e10` | オーナーの確認待ち | オーナーの返事を反映して `published` にする → 相互レビュー → ディレクタ A |

## 次に着手する step（着手しかけて止めたもの）

どれもコードは書いておらず、branch も残していない。再開したら新しく作業ツリーを作る。

| step | 範囲 | 止めた時点で分かったこと |
| --- | --- | --- |
| M8-2b 手で Pro にした人に申し込みの区画を出さない（**有料を始める前**） | domain・api・web | 直す場所は domain の `findCheckoutBlockReason`（`domain/core/src/rules/plan.ts`）と、それを呼ぶ api の `billing-service.ts`（申し込み）・`plan-service.ts`（プランの画面への応答） |
| M5-5d 公開記念の期間の終わりを 14 日前からホームで知らせる | domain・api・web | 置き場所は推奨（ホームの上部・既存の部品）で進め、本文に「デザイナに確かめる」と書く。M8-2b とプランの画面・`GET /api/user/plan` が重なる |
| M5-7h ログの `path` を API の全体のパスにそろえる | api | `req.path` をそのまま出すのは `request-logger.ts`（3 か所）・`lib/send-error.ts`（1）・`unhandled-exception-handler.ts`（4）。`rate-limit.ts`・`admin-auth.ts` は `${req.baseUrl}${req.path}` を自分で書いている → `apps/api/src/lib` の関数 1 つにまとめる |
| M6-1f mobile の幅 360 の「今月」のマスと残りの 44pt | mobile | 案：マスの `Pressable` を 1 列の幅（100/7%）にし、見た目は内側の View で 1px 内側に描く。押せる範囲は画面の幅 340 から、見た目のマスは 354 から 44 になる見込み（未検証）。設問のシートのタブ（`QuestionSheet.tsx`）と「本文に戻る」も同じ step |

ほかに残っている step（roadmap）：M5-2a・M4-9b（mobile。M6-1f と Expo のポートが重なるので後で）、M1-16b（デザインのページの目次）、M3-4e（公開の後でよい）、M8-2a・M8-3（鍵の後）、M6-0（M6 の設計書）、M7-3（デプロイの後の通しの確認）。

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
