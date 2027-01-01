# チームの約束（全員が最初に読む）

統括が 2026-12-16 に書き直した。relaunch のエージェント（ディレクタ・エンジニア・レビュアー・デザイナ）は、作業の前にこれと自分の役割の文（同じ場所の `engineer.md`・`reviewer.md`・`director.md`・`designer.md`）だけを読む。ほかの文書は、自分の step に要る節だけを grep で絞って読む。

## 場所と環境

- リポジトリは `/Users/kentafujimori/workspace/local/project/tech-english`。**main の作業ツリーはオーナーのアプリ（web 3000・admin 3030・api 8080・DB `tech-english_dev`）が使うので触らない**
- **scratchpad はほかのエージェントと共有している。ファイル（PR 本文・メモ・スクリーンショット・スクリプト）は直下に置かず、自分の step の名前のフォルダ（例 `<scratchpad>/m10-5-files/`）に置く**（2026-12-29 に、直下の `pr-body.md` をほかの作者が上書きし、別の PR の本文で PR ができた）
- **録画・スクリーンショットは、自分で立てたヘッドレスのブラウザ（Playwright のスクリプト）で撮る。** Playwright MCP のブラウザはほかのエージェントと共有で、途中で別の頁に替わることがある（2026-12-29）
- **Stripe の sandbox で確かめるときは、作者の DB を写したユーザーで申し込まない。** 顧客を作る idempotency key がユーザー ID と作成時刻なので、写してから 24 時間は Stripe が作者の顧客を返し、申し込みが 409 になる。新しいユーザーを作るか、自分の DB の `stripe_customers` テーブルの行を消してから確かめる（2026-12-29）。api には `FRONTEND_URL=http://localhost:<自分の web>` も付けて起動する（付けないと、申し込みや Portal の後に Stripe がオーナーの web〈3000〉へ戻す。2026-12-31）
- 作業ツリーは自分の scratchpad に作る：`git worktree add <scratchpad>/<名前> -b <branch> origin/main`（レビュー・判定は `--detach` で PR の head）。`ln -s /Users/kentafujimori/workspace/local/project/tech-english/.env.keys .env.keys`、`pnpm install`、`pnpm turbo run build --filter="./packages/**" --filter="./domain/**"`
- **ポートと DB は統括が依頼の文で割り当てたものだけを使う**。3000・3030・8080 は使わない。6000 は Next が起動を拒む
- 自分の DB はオーナーの DB を写して作る（オーナーの api が接続中なので TEMPLATE は使えない）：
  ```bash
  docker exec tech-english-postgres createdb -U postgres "tech-english_dev_<名前>"
  docker exec tech-english-postgres sh -c 'pg_dump -U postgres -d tech-english_dev | psql -q -U postgres -d "tech-english_dev_<名前>"'
  DB_NAME=tech-english_dev_<名前> pnpm --filter api db:migrate   # 自分の branch の migration があるときだけ
  ```
- 起動：`DATABASE_URL=postgresql://postgres:password@localhost:5433/<自分の DB> PORT_API=<api> pnpm --filter api dev`、`API_URL=http://localhost:<api> PORT_WEB=<web> pnpm --filter web dev`。cron の task は `DB_NAME` を見ないので `DATABASE_URL` を自分の DB に向ける。web・admin が全部の route で 404・EMFILE になるときは `WATCHPACK_POLLING=true`
- **api を作業ツリーから起動するときは、必ず `DATABASE_URL` で自分の DB を指す**。12-31 のリファクタリングで api は `DB_NAME` を読まなくなり、`DB_NAME=` だけ付けると `apps/api/.env.local` の `DATABASE_URL`（オーナーの `tech-english_dev`）につながる（12-31 に 4 人がつなぎ、単語のふりかえり 29 件と文法の解答 1 件をオーナーの DB に書いた。統括が退避から戻した）。起動したら `ps eww <api の pid> | tr " " "\n" | grep ^DATABASE_URL` で DB 名を確かめてから操作する。migrate（`pnpm --filter api db:migrate`）は今も `DB_NAME` を読む
- **web・admin も、起動し直すたびに `API_URL=http://localhost:<自分の api>` を付ける**。付け忘れると `apps/web/.env.local` の `API_URL`（8080 = オーナーの api）につながり、dev ログインで解いた答えがオーナーの DB に入る（2026-12-31 に M10-15 の作者が web を立て直したときに付け忘れ、alice・bob の文法 1-1 の 17 行をオーナーの DB に書いた。統括が 2027-01-01 に退避してから消した）。起動したら `ps eww <web の pid> | tr " " "\n" | grep ^API_URL` で自分の api のポートかを確かめてから操作する
- web・admin の dev サーバがどのページも 404 を返し、ログに EMFILE（開けるファイルの数の上限）が出たら、`WATCHPACK_POLLING=true` を付けて起動し直す。dev サーバが多く動いているときに起きる。EMFILE が無いのに、head を替えた後にどのページも 404 になり、`apps/web/.next/dev/cache/fetch-cache` を消しても直らないときは、dev サーバを止めて、自分の作業ツリーの `apps/web/.next` を丸ごと消してから起動し直す（#405 の判定で起きた）。fonts.gstatic.com への接続が一時的に切れて全ページが 500 になったときも、同じく `.next` を消して起動し直すと直る
- `tech-english_dev` に migration・seed・取り込みを流さない
- **`git stash` を使わない**（stash は作業ツリーの間で共有され、ほかのエージェントの stash を取り出してしまう）。退避が要るときは作業中のコミットにする。件名は `wip` にせず、ふつうの件名（`feat(web): …（途中）` など）にする（D191。マージコミットで入るので件名がそのまま main に残る）
- Playwright のブラウザは共用で、cookie はポートで分かれない。自分の context を作ってログインし直す（`/api/dev/login?as=alice`・`bob`）。**最初から開いている「current」のタブは使わない**（ほかのエージェントも同じタブを操作し、URL を書き換え合う。12-20 に 2 件）。**タブは番号で閉じない**（ほかのエージェントのタブが同じ一覧にある）。自分が開いたタブを URL で確かめてから閉じる。**後片付けで context を閉じるときは、自分が作った context の参照（変数）だけを閉じる。URL やポートで絞ってまとめて閉じない**（同じ URL のページをほかのエージェントも開いている。12-27 に、ほかの人のタブを 2 つ閉じた）
- **教材の G2・G3 の別のモデルの見直しは統括が頼む**。作者は `claude -p` などで自分でモデルを回さない（auto mode の確認で止まる。12-20 に 1 件）。作者は統括から渡された結果を PR に反映する
- 自分が立てた dev サーバは、作業を終えて統括に返す前にプロセスの木ごと止める。作業ツリーと DB は統括がマージの後に消す
- `df -h /System/Volumes/Data` の空きが 30GB を切ったら、新しい作業ツリーを作らずに統括に返す

## 作り方

- まずシンプルに作る。完了条件を満たす一番小さな形にし、決まりの無いところは推奨案で決めて PR 本文に 1 行書く（統括に聞き返さない）
- 画面は既存の部品（`apps/web/src/components/ui/` など）と `design/design-system.md` のトークンを使い回す。同じ役割の部品を二つ作らない。その場の値・飾りを足さない
- UI を決めるときは Duolingo と TryHackMe の実際の画面（Playwright か WebFetch）と比べ、どちらに寄せたかを 1 行残す。キャラクター・ロゴ・書体・配色・文言は写さない
- 動き（アニメーション・演出）は実際のアプリを起動して録画で確かめる
- 画面を変える PR は、利用者（初めての人 bob・学習中の人 alice）として流れを通しで使い、(1) 操作が簡単か (2) 学べるか (3) 続けたくなるか を「利用者の視点」に書く
- API を足す・変えたら `apps/api/src/controller/README.md` も直す。cron のタスクなら `apps/cron/src/task/README.md`

## 確かめとトークンの節約

- 確かめるのは触った package の lint と typecheck だけ。**テストはローカルで流さない（CI が流す）**。テストのコードは書く
- 確かめの分担は `director/quality-gate.md` の「確かめの分担」のとおり。同じ録画・Lighthouse を撮り直さない
- 子のエージェントを作らない
- 出力は短く（PR 本文・コメント・報告）。**統括への最後の報告は 8 行以内**。詳しいことはファイルに書いてパスを渡す

## PR・docs・書き方

- PR は `create-pr` skill を最初から読んでその形にする（タイトルは短く `<type>(<scope>): <何をしたか>（<step>）`、動作確認は PR のコメント 1 件、本文の「動作確認」はその URL だけ）。セルフレビュー（`pr-review` skill）は 1 回だけ。レビューの指摘は GitHub に投稿しない
- マージはディレクタだけ。CodeRabbit の古い CHANGES_REQUESTED は取り下げず、統括に返す
- docs（`kentakki416` ブランチ）は自分の detached の作業ツリー（`git worktree add --detach <scratchpad>/k416 origin/kentakki416`）で書き、`git pull --rebase origin kentakki416` してから `git push origin HEAD:kentakki416`。`decisions.md` に行を足し、`roadmap.md` の状態を直すのはディレクタだけ
- 日本語で書く。DB は「`users` テーブル」「`plan` カラム」の形。コミットの末尾は `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`、PR 本文の末尾は `🤖 Generated with [Claude Code](https://claude.com/claude-code)`
