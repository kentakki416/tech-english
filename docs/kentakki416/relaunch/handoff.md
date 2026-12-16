# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括が作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開したら役割ごとに立て直し、下の「開いている PR」「PR を出していない branch」から続きを頼む。

最終更新：2026-12-16（JST）。経緯は `decisions.md`（D1〜D187）と git の履歴にある。

## 再開の手順

1. Docker を起こす（`colima start`。`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は一緒に起きる）
2. **オーナーのアプリを main の作業ツリーで 3000（web）・3030（admin）・8080（api）に常に起動しておく**。DB は `tech-english_dev`。main を取り込んだら `pnpm install`・packages の build・`pnpm --filter api db:migrate`（オーナーの DB へは統括だけが流す）
3. `git fetch origin main kentakki416` し、この文書と `director/roadmap.md`（残りの step は「マージ済み」の無い節）を読む
4. 役割ごとにサブエージェントを立てる。依頼の文は `handoff/briefs/`（`team-rules.md` を全員、ほかは役割ごと）を読ませ、step・ポート・DB だけを書く。続きを頼むときは、下の表の「次にすること」と、レビューの結果のファイルを渡す
5. 作業ツリーは前のセッションの scratchpad（`/private/tmp/claude-501/s/306066784259/scratchpad/`）の下にある。残っていればそのまま使い、消えていれば push 済みの branch から作り直す（コミットしていない調べた結果は消える。下の表に書いた）
6. 進捗のページ：https://claude.ai/artifact/UX7LqFsP4V1FNDyQvUwPRT （wevnal の組織が持つ。書く前に `jq .oauthAccount.organizationName ~/.claude.json` で組織を確かめる）

## 状態（2026-12-16 の作業を止めた時点）

- 12-16 に #324・#325・#326・#327・#328・#329・#330 をマージし、#333 を閉じた（D180〜D187）。オーナーの main は `d40024f7`
- オーナーの指示で、作業中のものをキリのいいところで止めた。新しい step には着手していない
- **M8-1（#319）は、Stripe のテスト環境の鍵を入れて D5（Stripe CLI で webhook を流した記録）を取るまで完了にしない**。オーナーの設定は D175 (5)。M8-2（#334）の C10 の録画と「連打しても Checkout Session が 1 つ」も鍵の後
- デプロイの後でないと出せない step：M5-7e（#317 の api を min・prd に）、M6-1d（#322 を dev・min・prd に）、M7-2b（#311 を dev・min に）、M5-7f（`WEB_CLIENT_IP_SECRET` を入れたデプロイの後。D187 (5)）
- オーナーの決定待ち：O22 キャラクター（最後に決める。M7-6・M7-0c がその後）

### オーナーにお願いしていること

- Stripe のテスト環境の鍵（D175 (5)）
- #328 のデプロイの順：`seed-secrets.sh` → Vercel に同じ値 → Terraform apply → デプロイ（D187 (5)）
- CI の TFLint が AWS の OIDC の認証の段で落ちている（main でも同じ）。直すのは AWS の操作（D187）
- #332（M3-C1 第 1 章の下書き）の確認。確認用の画面は eng-10 の作業ツリーで api 10380・web 5300（DB `tech-english_dev_e10`）に立てていた（セッションを閉じると止まる）
- #331 は公開の前に Android の実機で 1 回確かめる。M4-8 は API の費用のため保留

## 開いている PR

| PR | step | 作者の作業ツリー・DB | 状態 | 次にすること |
| --- | --- | --- | --- | --- |
| #331 | M6-1e mobile の 44pt | `eng-5/wt`・`tech-english_dev_e5` | 相互レビューの指摘（imo 2・nit 1）を `cce1fb5` で直した。レビュアー 8 の再確認は、コードは妥当・新しい must/imo なしまで | レビュアーが画面（「in response to」の左端 2px で単語のカード、390・375px の折り返しと見出し、1 行の設問の「訳」）と mobile の lint・typecheck を見る（`rev-8/review-331.md` の末尾）→ ディレクタ A。D の行に：「訳」と読み上げの間を広げた判断（roadmap は「デザイナと決める」）、1 年の日のマスを 44 にしない理由、375px の「今月」のマス（約 43）を 44 にする follow-up |
| #332 | M3-C1 第 1 章の下書き（draft） | `eng-10/wt`・`tech-english_dev_e10` | オーナーの確認待ち | オーナーの返事を反映して `published` にする → 相互レビュー → ディレクタ A |
| #334 | M8-2 申し込みと解約の画面 | `eng-1/wt`・`tech-english_dev_e1` | 相互レビュー（`rev-9/review-334.md`。must 2・imo 3・nit 2）のうち must 2・imo 3・nit 1 をコードで直し、WIP `b6ebaa3d` を push 済み | nit 2（本文の「考慮外」の更新日のずれの説明）、imo 1・2 の直し（体験の終わりを分ごとに作り直す・知らせをボタンのすぐ上に）を画面で確かめる、本文の「相互レビューの記録」「レビュー指摘の対応」「リリース順」と動作確認のコメント。**新しく見つかった点**：公開記念の期間中は Stripe で支払い中の人にも「期間が終わる {日時} から申し込めます」が出る（api が全員 Pro の期間を先に判定する）。この PR で直すかをディレクタ W と決める → レビュアーの再確認 → ディレクタ W。follow-up に回す 2 点（手で Pro の人に月額・年額の選択肢が出る、更新日は UTC で決まり日本時間 1 日 0〜9 時の申し込みでも表示より早く請求される）は有料を始める前に |
| #335 | M3-1c 位置で指す解説の検査 | `eng-12/wt`（DB なし） | 相互レビュー（レビュアー 10）が途中。本文・diff・M3-1c・D73/D181 は読んだ。nit の候補 2 つ（「2 つめの語」のように除く名詞以外でも WARN が出る、「前者」「後者」「ふたつめ」「①」を拾わない）は未確認 | レビュアーが 8 章で `check` の WARN 0、#324 の前の下書きで 59 欄、E7、規約を見る（`rev-10/review-335.md`、作業ツリー `rev-10/wt`）→ ディレクタ A |
| #336 | M3-4f 読解のコードの枠 | `eng-11/wt`・`tech-english_dev_e11` | PR と動作確認のコメントは出した。セルフレビューは差分を読んだところで止めた（must なし、`pr-review.md` は未作成）。CI は未確認 | セルフレビューを終える → 相互レビュー → ディレクタ W。**公開（M7-3）の前にマージする** |
| #337 | M3-8b ログインしている人のヘッダー | `eng-13/wt`・`tech-english_dev_e13` | PR と動作確認のコメントは出した。セルフレビューは未 | セルフレビュー → 相互レビュー → ディレクタ W。レビューで見る点：`/legal/signed-in/terms` を直接開くとログインしていない人にも「ホームへ」が出る、`/legal/*` が `s-maxage` で返る（作者は「前に CDN が無い」としたが、web は Vercel で動くので、ログインしている人の版と分かれてキャッシュされるかを確かめる） |

## PR を出していない branch

| step | branch | 作業ツリー・DB | 状態 | 次にすること |
| --- | --- | --- | --- | --- |
| M4-6d 辞書の引き方 | `fix/domain-dictionary-inflection-lookup` | `eng-14/wt`・`tech-english_dev_e14` | WIP `58c7ea18` を push 済み。規則（-es・-ed などの前で e を補う形を先に引く）と表 `PREFERRED_WORD_FORM_BASES`（11 行）。引く見出し語が変わるのは 21 語・519 回で、悪くなる語は無し（一覧は作業ツリーの `.m4-6d-analysis/changes.tsv`。コミットしていない） | domain のテスト、coding-style、PR（変わる語の一覧を本文に）、動作確認、セルフレビュー |
| M4-6e 技術の語の表の 2 回目 | `feat/domain-tech-short-meaning-2` | `eng-15/wt`・`tech-english_dev_e15` | WIP `d58991e0` を push 済み。100 行を足して 200 語、file・code・doc のテスト。domain の lint・typecheck は通った（数えた結果は作業ツリーの `.m4-6e/`。コミットしていない） | 自分の api の `GET /api/dictionary` で確かめる、PR（足した行の全部を表で）、セルフレビュー。M4-6d と `const/dictionary.ts` が重なるので、後に出す方が main を取り込む |
| M5-7g ログのコンテキスト | `fix/logger-mixin-context-copy`（push していない、コミットなし） | `eng-16/wt`（DB なし） | 着手前。`mixin` が `logContext.getStore()` をそのまま返すことまで見た | context7 で pino の `mixin` を確かめる → 写しを返す形に直す → `packages/logger` に vitest を足してテスト → api のログで確かめる → PR |

## 割り当て（2026-12-16 の終わり）

| 役割 | 持っているもの | web | api | DB |
| --- | --- | --- | --- | --- |
| ディレクタ W（web の画面） | #334・#336・#337 の判定 | 6002 | 11380 | `tech-english_dev_dw` |
| ディレクタ A（api・DB・mobile・教材） | #331・#332・#335 の判定 | 6102 | 11480 | `tech-english_dev_da` |
| エンジニア 1 | #334 | 3100 | 8180 | `tech-english_dev_e1` |
| エンジニア 5 | #331（Expo 8590） | — | 8580 | `tech-english_dev_e5` |
| エンジニア 10 | #332 | 5300 | 10380 | `tech-english_dev_e10` |
| エンジニア 11 | #336 | 3300 | 8380 | `tech-english_dev_e11` |
| エンジニア 12 | #335 | — | — | — |
| エンジニア 13 | #337 | 3900 | 8980 | `tech-english_dev_e13` |
| エンジニア 14 | M4-6d | 5200 | 10280 | `tech-english_dev_e14` |
| エンジニア 15 | M4-6e | 5100 | 10180 | `tech-english_dev_e15` |
| エンジニア 16 | M5-7g | 3600 | 8680 | `tech-english_dev_e16`（未作成） |
| レビュアー 8 | #331 の再確認 | 4800（Expo） | 9800 | `tech-english_dev_r331` |
| レビュアー 9 | #334 の再確認 | 4100 | 9100 | `tech-english_dev_r334` |
| レビュアー 10 | #335 のレビュー（作業ツリー `rev-10/wt`） | — | — | — |

前のセッションまでの DB（`tech-english_dev_m*`・`r262`〜`r323`・`k`・`l`・`n` など）が残っている。どの PR も使っていないので、空きが要るときは消してよい（オーナーの `tech-english_dev` と上の表の DB は残す）。

## 進め方の約束

`handoff/briefs/team-rules.md` にある。役割ごとの流れは同じ場所の `engineer.md`・`reviewer.md`・`director.md`・`designer.md`。
