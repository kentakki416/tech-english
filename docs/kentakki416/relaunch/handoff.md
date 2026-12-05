# 引き継ぎ（統括）

セッションをまたいで relaunch のチームの作業を続けるための文書。統括（メインのエージェント）が、作業を止めるたびに書き直す。前のセッションのサブエージェントは残らないので、再開するときは役割ごとに立て直し、この文書の「作業中のもの」から続きを依頼する。

最終更新：2026-12-05 13:30（JST）。#185 をマージ、O16 の決め直し（D68〜D71）を反映。オーナーの指示で、全員を区切りのよいところで止めた。

## 目次

- [再開の手順](#再開の手順)
- [今日マージしたもの](#今日マージしたもの)
- [作業中のもの](#作業中のもの)
- [担当と順番](#担当と順番)
- [統括が持っている次の手](#統括が持っている次の手)
- [オーナーの回答待ち](#オーナーの回答待ち)
- [チームの約束](#チームの約束)

## 最初にやること：オーナーの補足（O15）をディレクタとデザイナに伝える

2026-12-04 の最後に、オーナーが UI とキャラクターの方針を足した（decisions.md の O15）。再開したら、ディレクタとデザイナに最初に伝える。

- UI は Duolingo をベースにする（文法の解説だけ HTB のような形）
- キャラクターは Duolingo のように表情と動きで感情が伝わるものを意識する（目のまばたき、読み込み中の画面でも動く）。オリジナルのルミのままにし、Duolingo の素材は写さない
- 問題の一覧と文法の解説は HTB を参考にしたまま、それ以外の画面を Duolingo ベースにする
- **O16（学習のボードの進め方）**：読解は読みたい記事を利用者が自分で選び、文法は Duolingo のように 1 つずつ順に進める。ディレクタが、ボードに何を並べるか・自分で選んだ読解の数え方・マージ済みの M2-2 の作り直しの範囲・M2-5・M3-7・M4-1・ホームへの影響を決め、roadmap と設計書を直してから M2-5 に入る（decisions.md の O16）
- デザイナへの依頼（急がない。明日の設計の材料）：
  - **キャラクターの案**：今のルミは残したまま、ほかのキャラクターの案をいくつか出す。表情と動き（まばたき・待機の揺れ・喜ぶ・励ます）で感情が伝わるものにし、案ごとに静止画と動きの見本を作る
  - **読み込み中の画面**：Duolingo のように、キャラクターが動く読み込み中の画面。エンジニア K の M1-9（画面の形の骨組み）とどう使い分けるか（初めて開いたとき・画面を移るとき・API を待つとき）も決める
  - **問題を解いた後に出る画面**：Duolingo のレッスンの完了のように、得たもの（スコア・XP・時間）と次の行動 1 つが最初に分かり、キャラクターが結果に合わせて反応する画面。M2-7（結果・ふりかえりにパスの完了を出す）と M2-4（XP の表示）の設計書に関わる
- ルミの作り方は、デザイナが「3D のまま（まばたき・読み込み中の動きもコマ送りの WebP）」と「2D のベクター（SVG の部品を CSS で動かす）」を両方試作し、実際のアプリの画面で録画して比べ、オーナーに推奨を出してから決める。決まるまで #184（M1-13）はマージしない（ディレクタの判定も止めたまま）。M も M2-11・M1-14 を進めず、決まるまで #186 の相互レビューなど別の作業に回す

## 再開の手順

1. Docker を起こす：`colima start`（`tech-english-postgres`・`tech-english-redis`・`tech-english-clickhouse` は restart の設定で一緒に起きる）
2. `git fetch origin main kentakki416` し、この文書・`decisions.md`（D1〜D64、O1〜O14、Q12〜Q31）・`director/roadmap.md`・`director/quality-gate.md`・`engineering/parallel-dev-and-local-setup.md` を読む
3. 下の「作業中のもの」の worktree の状態を `git -C <worktree> status` と `git log -1` で確かめる。WIP コミット（`wip: …`、未 push）が残っている
4. 役割ごとにサブエージェントを立てる。各エージェントには、下の「チームの約束」を写した文書を最初に読ませ、作業中のものの続きを依頼する。前の担当の名前（K・L・M・N・P）は使い回してよい（ポートと Redis の番号は下の表のとおり）
5. マシンの負荷に気をつける。2026-12-04 は 5 人が同時に test・build・3D の書き出しを流して load average が 21〜31 になった。全体の test・typecheck・build は `--concurrency=2`、全体を流すのは PR を出す直前の 1 回にする

## 今日マージしたもの

| PR | step | マージ | 内容 |
| --- | --- | --- | --- |
| #181 | M1-12a | 15:03（5f5cc663） | 張り付いた主要ボタンの区画が後ろの文字を線で切らない |
| #182 | D49 (11) | 15:09（5cc3ba32） | `apps/api/scripts` と `packages/db/drizzle` を typecheck と lint の対象に |
| #183 | M2-5a | 15:25（01999b56） | `GET /api/attempt/in-progress`、壊れた 1 行で一覧を落とさない、挑戦の API の `is_published` |

## 作業中のもの

| 担当 | step | PR / branch | worktree | 状態と次にやること |
| --- | --- | --- | --- | --- |
| ディレクタ | M1-13 の判定 | #184 | `review-director-184`（d36cb93）、`docs-director` | 差分と P の記録を読んだところで停止。マージしていない。途中のメモは下の「途中のメモ」。次：#184 を main（#183 の後）に追従させて CI を待ち、自分で再現（書き出し 2 回・テスト・見本のページと画像）して判定。合格なら統括が CodeRabbit の CHANGES_REQUESTED を dismiss してからマージ。D66（`turbo-scope.test.sh` の detached HEAD の不具合を chore の PR に）と D67（M1-14 と M2-11 は `export.ts` で重なり、後からマージする方がルミを全部書き出し直して `export-manifest.json` を更新）を decisions.md に書く |
| エンジニア P | #185 の相互レビュー | #185（M1-9a、作者 N） | `review-p-185`（clean、依存と build 済み）、DB `tech-english_dev_p` | 途中。ここまで must 0・nits 1（iPhone の下の安全域の分だけスクロールしうる）。確かめたのは、CSS の値の変わった規則が 0・既定のパレットのクラスが lint で落ちる・パレットの grep が 0・テスト 6 件・main のコードでテストが落ちる（E7）。次：api を落としての回復の再現、404 の画面、375px / 1280px。途中のメモ `handoff/review-p-185.md` |
| エンジニア K | M1-9 読み込み中の表示 | `feat/web-loading-skeletons`（WIP `a08cd311`、未 push・PR 未作成） | `m1-9-loading`、DB `tech-english_dev_m19` | 実装の途中。`Skeleton`・`LoadingStatus`・loading.tsx 8 つ・`DEV_API_DELAY_MS` とテストを作り、7 画面で主要ボタンと最初の見出しの上端の差は 0〜2px。設計書との違い：`passages/loading.tsx` だと本番で `/passages/119` を直接開いたときに一覧の骨組みが 350〜570ms 出るので、一覧と進捗のページを `(list)`・`(overview)` のグループに移した。次：設計書（step9 と design-foundation の README の「loading.tsx の置き方」）をグループの形に直す（B3）→ progress → history の測り直し → D4 の録画（ホームと開始確認、375・1280、通常と reduced motion）→ C11（ホームと一覧、main と PR を 3 回ずつ）→ 全体の test・lint・typecheck → PR → セルフレビュー |
| エンジニア L | M3-1 文法の教材の package | **#186**（head `6a86e9ae`、CI 成功。手元に未 push の main の merge `1382a8dc` がある） | `m3-1-grammar-content`、DB `tech-english_l_test` | セルフレビュー 2 回目の指摘 2 件が残っている（設計書は `c394e823` で先に直した）。must：見出しやディレクティブの書き損じ（`##形`・`:::note {…}` など）がエラーにならずに通る → validate.py と同じ行ごとの検査とテスト 4 件・README を足す。nits：ルートの CLAUDE.md の Packages の一覧に 1 行足す。その後 `1382a8dc` と一緒に push → 3 回目のセルフレビュー → 本文（指摘の表・テストの件数・チェック欄）。L が統括に判断を仰いだ点：挿絵の有無と大きさを `apps/web/public/grammar/illustrations/` から読むので、M3-9 で api が依存した後に挿絵のある教材が入ると、api の Docker の build（`turbo prune api` に web が入らない）で `illustration_missing` になる見込み。M3 の教材に挿絵は無いので #186 では変えない。次：上を済ませて CI → 相互レビュー（web の列）→ ディレクタの判定。挿絵の件は統括が判断して decisions.md へ |
| エンジニア M | M2-11 蛍籠 | `feat/firefly-lantern-export`（`6e2241d3`、push 済み・PR 未作成） | `m2-11-firefly-lantern`、テストの DB `m2_11_test` | 実装と書き出しは済み（シート 88.1KB、2 回でバイト列一致、ルミの出力は変わらない、テスト 46 件・typecheck・lint 成功、合成・全コマ・録画あり、設計書 `3f655bf3`）。全体の test が負荷で worker の 3 件がタイムアウトし、流し直しの途中で停止。次：worker・api・web の test を流し直す → PR（base は #184 がマージ済みなら main、まだなら `feat/character-3d-export`）→ セルフレビュー。PR 本文の下書き `handoff/m2-11-pr-body.md` |
| エンジニア N | M1-12c 押せる範囲を 44px に | `fix/web-tap-targets`（WIP `e93befd`、未 push・PR 未作成） | `m1-12c-tap-targets`（と #185 の `m1-9a-error-pages`）、DB `tech-english_dev_n`・`tech-english_n_test` | 12 ファイルを直した（共通のクラス `components/ui/tap-target-class-name.ts` を足し、解答と結果の上部バー・段落の「訳」と再生・設問の番号と移動・設問の「訳」・結果の設問の行と「本文の根拠を見る」・「問題一覧に戻る」・単語帳の上部バーに当てた）。web の lint とファイル単体の tsc は通る。before の実測は済み（main）。次：after の実測（375・768・1280、重なり。段落の再生は測るときだけ disabled を外す、設問の「訳」は自分の DB の `questions` テーブルの id 239 の `prompt_ja` カラムに仮の値を入れて測り戻す）→ スクリーンショット → lint・typecheck・test → PR（範囲の外で 44px に届かないもの〈解答の下のショートカット・出典の文中のリンク・単語の意味のカードの「閉じる」・発音と読み上げのバー〉を書く）→ セルフレビュー。#185 のレビューの指摘が来たら先に直す |

PR #184（M1-13、作者 M）：相互レビュー済み（P、must 0。指摘は直して d36cb93）。ディレクタの判定待ち。
PR #185（M1-9a、作者 N）：P の相互レビューの途中。統括が認めた判断（エラーの画面のコンソールの error 2 件・C11 は対象外・白と黒は残す・`console.error` を外す・エラーと 404 にキャラクターを出さない・`global-error.tsx` は直さない・取り直しの再失敗の伝え方は follow-up）は本文にある。

### 途中のメモ

レビューと判定の途中のメモは scratchpad（再起動で消える）から `handoff/` に写した。

## package の置き場所の変更（D65、2026-12-04 の最後に決まった）

- **マージ済み**：tech-english #187（17:13、bf5d01cb。`content-extractor` を `packages/features/content-extractor` に移し、ルートの `CLAUDE.md` に「置き場所の決め方」6 段を足した）と project-template #146（17:11、8b224868。同じ決め方）。どちらもオーナーの指示で、相互レビューとディレクタの判定を経ずにマージした。#146 の 3 回目のセルフレビューで直した must（1 つの app の service だけが使う小さな補助は `src/lib`）はレビューを通っていないので、次の相互レビューのついでに見てもらう
- **#186（L）**：main を取り込み、`grammar-content` を `packages/features/grammar-content` に置き直す。`pnpm-lock.yaml` は `pnpm install` で作り直す
- **#184（M）**：O15 でルミの作り方が決まってから。3D を続けるなら、`character-3d` を `tools/character-3d` に置き直し、`pnpm-workspace.yaml` に `tools/*` を足し、api の Dockerfile の `turbo prune` が通るかを確かめる

## 担当と順番

| 担当 | 列 | 順番 |
| --- | --- | --- |
| ディレクタ | 判定・マージ・decisions.md | #184 → #185 → 以降の PR |
| K | web・画面の基盤 | M1-9 → M2-4 → M2-7 → M2-5（M3-7a・M3-4・O15 の後）（D71） |
| L | api・DB | #186 → M2-2r → M3-9 → M3-7a → M3-2 → M3-10 → M3-7b（D70）。M0-6 の step2r・step7a・step7b の設計書も |
| M | 3D の書き出し | M2-11 → M1-14 → M1-15 |
| N | web・直しと教材の画面 | M1-12c → M1-12b → M1-9b → M2-5b → M3 の画面（M1-9c はデザイナの文言の後） |
| P | レビュー | 作者と別の列の PR を見る |
| デザイナ・分析・広告 | | 今日の依頼は終わった。次は必要になったら立てる |

相互レビューは作者と別の列（web の PR は api / 3D の列、api の PR は web の列）。レビューの指摘は GitHub に投稿せず、統括が作者に届け、作者が PR 本文の「相互レビューの記録」に書く。

| 担当 | web | api | テストの Redis | テストの DB |
| --- | --- | --- | --- | --- |
| K | 3500 | 8580 | 8 | `tech-english_k_test` |
| L | 3600 | 8680 | 9 | `tech-english_l_test` |
| M | 4000 | 9080 | 10 | `m1_13_test` など |
| N | 4100 | 9180 | 11 | `tech-english_n_test` |
| P | 4200 | 9280 | 12 | `tech-english_p_test` |
| ディレクタ | 3700 | 8780 | 14 | — |
| 統括の確認 | — | — | 15 | — |

## 統括が持っている次の手

- `scripts/ci/turbo-scope.test.sh` の detached HEAD の不具合の chore の PR（担当未定。D66 に書いてから）
- #185 の follow-up：取り直しにまた失敗したときの伝え方（デザイナが文言を決めてから、ディレクタが step を起こす）。白と黒を同じ値のトークンにするかもデザイナに回す
- M1-12b（ふりかえりの主要ボタン）は #181 の後なので着手できる。M2-4 が先に入ったら M2-4 が同じ直しを含める（D62 (2)）
- マージ済みの worktree の片付け（`m2-5a-in-progress`・`d49-11-scripts` が残っているかもしれない。プロセスが 0 で clean なら `git worktree remove`。dev DB の `tech-english_dev_m112a`・`tech-english_dev_m25a` を DROP）

## オーナーの回答待ち

| # | 問い | いつまでに | 推奨 |
| --- | --- | --- | --- |
| M0-5 | 公開中の問題を 30 問以上（Easy 10 問以上）にする作業を、オーナーが admin で進めるか、チームが worker と cron を動かして進めるか（LLM の API の費用がかかる） | M4-2・M5-1 の前（O16 でボードに読解を並べなくなったため、D71） | チームが進め、公開する問題はオーナーが最後に確かめる |
| Q17〜Q31 | 法務と決済（返金・公開記念の期間の申し込み・特商法の表記・決済の失敗の猶予など）。中身は decisions.md | M7・M8 の前。Q22・Q23 は M8-1 の前 | decisions.md の推奨 |
| — | main の作業ツリーに未コミットの `apps/api/CLAUDE.md` の変更（「足したテストは、実装を壊すと落ちることを確かめる」）がある。PR にするか | 急がない | オーナーの編集なら PR にする |

## チームの約束

各エージェントに最初に読ませる。

- 報告・文書・コミット・PR 本文は日本語。DB は「`users` テーブル」「`plan` カラム」の形。図は Mermaid
- 他のエージェントの worktree・dev サーバ・DB に触らない。止めるときはプロセスの木ごと止め、`ps -axo pid,command | grep '.claude/worktrees/<自分の worktree>'` が 0 であることを確かめる
- `git stash` を素で使わない。退避は WIP コミットで
- scratchpad の一時ファイルの名前は役割か step ID で始める（D15）
- 画面の確認は自分で書いた Playwright のスクリプトでよい（D1）。cookie はポートで分かれないので context を分ける
- 動き・演出・3D は、実際のアプリをローカルで起動して画面録画で確かめる（D4・D44）。作者だけでなく相互レビューとディレクタも自分で録画する
- GitHub の操作は `gh`。全員が同じアカウントなので Approve はできない。レビューの指摘を GitHub に投稿しない
- PR をマージしてよいのはディレクタだけ（相互レビュー + 動作確認 + ディレクタの合格）。CodeRabbit の CHANGES_REQUESTED は、ディレクタの合格の後に統括が dismiss する（A4・D48 (1)）
- コミットの末尾は `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`、PR 本文の末尾は `🤖 Generated with [Claude Code](https://claude.com/claude-code)`
- コミットの前に `pnpm lint:fix` と `coding-style` skill。PR は `create-pr` skill。セルフレビューは `pr-review` skill で、指摘は投稿せず直して PR 本文の末尾の「レビュー指摘の対応」の表に残す
- turbo のキャッシュは worktree 間で共有される。「流して確かめた」と書くときは `--force` か app のディレクトリで直接流す
- api のテストは自分専用の DB と Redis の番号で：`TEST_DB_NAME=<名前>_test TEST_REDIS_DB=<番号> pnpm --filter api test`
- worktree の dev DB は main の DB から写す（手引きの「dev サーバのポートと DB の分け方」）
- docs（`kentakki416` ブランチ）は自分専用の detached の worktree で書き、`git fetch` → `git rebase origin/kentakki416` → `git push origin HEAD:kentakki416`。`.claude/worktrees/kentakki416` は統括だけが使う
- `decisions.md` に行を足すのはディレクタだけ（番号の衝突を避ける）。ほかの役割は最終報告に書けば統括が回す
- main のコードのコメントと main のドキュメントに、設計書へのリンク・パス・設計書の名前での参照を書かない（F9）
- 最終報告は「やったこと／確かめたこと／終わっていないこと／決めてほしいこと（推奨つき）／残したもの」の形で短く
