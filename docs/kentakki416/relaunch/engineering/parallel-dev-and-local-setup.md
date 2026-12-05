# 並行開発の段取りとローカルの動かし方

2〜3 名のエンジニアが衝突せずに進めるための作業の切り方（触るファイルが重ならない step の分け方、worktree の使い方、DB の migration の順番、dev サーバのポートと DB の分け方）と、ローカルで web を起動して画面を確かめるまでの手順。手順は実際のファイル（`package.json`・`docker-compose.yaml`・`env.ts`・seed・テストの設定）を読んで書いた。

調査日は 2026-12-03。「確かめたこと」はファイル・コマンドの結果で見たもの、「推測」は筆者の見立て。

## 目次

- [結論](#結論)
- [いまの環境の状態（確かめたこと）](#いまの環境の状態確かめたこと)
- [ローカルで web を動かす手順](#ローカルで-web-を動かす手順)
- [作業の切り方](#作業の切り方)
  - [波（wave）と担当](#波waveと担当)
  - [衝突しやすいファイル](#衝突しやすいファイル)
- [worktree の使い方](#worktree-の使い方)
- [DB の migration の順番](#db-の-migration-の順番)
- [dev サーバのポートと DB の分け方](#dev-サーバのポートと-db-の分け方)
- [テストの DB（全部 TRUNCATE される）](#テストの-db全部-truncate-される)
- [相互レビューの段取り](#相互レビューの段取り)
- [決めてほしいこと](#決めてほしいこと)

## 結論

| 項目 | 推奨 |
| --- | --- |
| 最初の PR | **テーマの置き換え**（web と admin の 68 ファイルを触るので、ほかより先にマージする）と、**テストの DB を worktree ごとに分ける小さな PR**（api のテストの設定 2 ファイル） |
| 切り方 | 機能ごとに担当を固定する（文法・プランと広告・学習パス）。共有の package（`@repo/domain`・`@repo/api-schema`・`@repo/db`）は新しいファイルを足すだけにし、バレル（`index.ts`）の追記は rebase で解く |
| migration | **新しいテーブルを足す PR は一度に 1 つだけマージする**。順番はプラン → 文法の記録 → 学習パス。後からマージする側は rebase して自分の migration を作り直す |
| worktree | `.claude/worktrees/<名前>` に作り、ルートの `.env.keys` を symlink、`pnpm install` と package の build をしてから使う |
| ポートと DB | worktree ごとに web / admin / api のポートを 100 ずつずらし、dev DB を `tech-english_dev_<名前>` に分ける（env を前に付けるだけで切り替えられる。dotenvx は既にある環境変数を上書きしない。確かめた） |
| テスト | 今は全員が `tech-english_test` と Redis の DB 1 を共有し、**同時に流すとお互いの TRUNCATE で落ちる**。分ける PR がマージされるまでは、api のテストを同時に流さない |

## いまの環境の状態（確かめたこと）

| 項目 | 状態 |
| --- | --- |
| Docker | 動いている。`tech-english-postgres`（`localhost:5433`）・`tech-english-redis`（`localhost:6380`）・`tech-english-clickhouse`（`localhost:8124` / `9003`）が 2 週間前から healthy。ほかのプロジェクトのコンテナが 5432・7100〜7140・9001〜9002 などを使っているが、tech-english のポートとは重ならない |
| DB | `tech-english_dev` と `tech-english_test` がある。どちらも migration が 24 件適用済みで、最後は `20261102013242_drop_passage_foreign_keys_of_audio`（main のフォルダの数と同じ） |
| dev DB の中身 | dev ユーザー（`alice@dev.local` の id 40、`bob@dev.local` の id 41）と、GitHub でログインした実ユーザーが 1 人。`passages` テーブルは公開中 1・下書き 9・却下 487・生成待ち 579。英和辞書（`dictionary_entries` テーブル）は 46,612 件 |
| dev サーバ | 3000・3030・8080 で待ち受けているものは無い（起動していない） |
| main の checkout | ルートに `.env.keys` と `node_modules` がある |
| worktree | `.claude/worktrees/kentakki416`（設計書の branch。`.env.keys` と `node_modules` は無い。コードの作業には使わない） |

## ローカルで web を動かす手順

main の checkout（`/Users/kentafujimori/workspace/local/project/tech-english`）で、ルート README の「ローカル開発を始める」と `docs/setup/api.md` を元にした手順。いまの環境で済んでいる手順には印を付けた。

```mermaid
flowchart TD
    a["1. Docker を起動し docker compose up -d<br/>（済み）"] --> b["2. .env.keys をルートに置く<br/>（済み）"]
    b --> c["3. pnpm install"]
    c --> d["4. package を build"]
    d --> e["5. db:migrate（済み）"]
    e --> f["6. seed：ユーザー・辞書・サンプルの問題<br/>（済み）"]
    f --> g["7. api と web を起動"]
    g --> h["8. dev ログイン<br/>/api/dev/login?as=alice"]
```

```bash
cd /Users/kentafujimori/workspace/local/project/tech-english

# 1. ミドルウェア（Postgres 5433 / Redis 6380 / ClickHouse 8124・9003）
docker compose up -d
docker compose ps                      # 3 つが healthy か

# 2. 復号の鍵。管理者から受け取ってルートに置く（各 app の .env.keys はここへの symlink）
ls -l .env.keys

# 3. 依存
pnpm install

# 4. package の build（web / api は package の dist を読む。api-schema を変えたときも必要）
pnpm turbo run build --filter="./packages/**"

# 5. migration（apps/api の .env.local を読んで packages/db に委譲する）
pnpm --filter api db:migrate

# 6. seed（どれも何度流してもよい）
pnpm --filter api db:seed                      # alice / bob と admin@dev.local
pnpm --filter api db:seed:dictionary           # 英和辞書（GitHub から取得）。単語の意味に要る
pnpm --filter api db:seed:sample-passages      # サンプルの問題（公開 1・下書き 2）。流すと状態が初期値に戻る

# 7. 起動（別々のターミナルで）。pnpm dev は mobile・cron・worker まで起動するので、画面の確認には絞る
pnpm --filter api dev                          # http://localhost:8080（PORT_API で変えられる）
pnpm --filter web dev                          # http://localhost:3000（PORT_WEB で変えられる）
curl -s http://localhost:8080/api/health       # {"status":"ok",...}
```

ログイン：

| 方法 | 手順 | 使う場面 |
| --- | --- | --- |
| dev ログイン（ブラウザ） | `http://localhost:3000/api/dev/login?as=alice`（または `bob`）を開く。web の Route Handler が api の `POST /api/auth/dev-login` を呼び、cookie を入れて `/` に移る | 手で画面を見る。production では 404 |
| token の注入（Playwright） | `pnpm --filter api issue-test-token 40` で access / refresh を出し、`app_access_token` / `app_refresh_token` の cookie に入れる（`verify-web-page` skill の手順）。access は 15 分で切れる | AI が画面を確かめる・スクショを撮る |
| admin | `pnpm --filter admin dev`（3030）→ `http://localhost:3030/api/dev/login` | 問題の確認画面のプレビューを見る |

補足：

- `bob` は何もしていないので、マイページの「はじめの一歩」（記録なし）の確認に使う。`alice` で 1 問解くと、カレンダー・連続日数・単語帳が埋まる
- 読み上げの音声は cron（`generate:audio`）がリポジトリ直下の `.storage/audio/` に書いたものを api が `/media` で配る。音声が無ければ再生のボタンは「準備中」になる（画面の確認には要らない）
- ClickHouse の migration（`pnpm --filter @repo/data-warehouse dwh:migrate`）と worker は、行動イベントを ClickHouse に入れるときだけ要る。web の画面の確認には要らない（api はイベントを Redis の Queue に積むだけ）
- web の `API_URL`・`NEXT_PUBLIC_APP_URL` は暗号化された `.env.local` にあり、値は復号しないと見えない。ローカルの既定は `http://localhost:8080` / `http://localhost:3000` の想定（推測。`env.ts` の `API_URL` の既定も 8080）

## 作業の切り方

### 波（wave）と担当

担当を機能で固定する（同じ機能の step を同じ人が続けると、前の step の文脈を引き継げる）。3 名の場合の例。2 名なら C の分を A と B で分ける。

| 波 | エンジニア A（文法） | エンジニア B（プランと広告・基盤） | エンジニア C（学習パス） |
| --- | --- | --- | --- |
| 0 | grammar-1（`@repo/grammar-content` と見本の章。新しい package だけ） | **テーマの置き換え**（web と admin のプレビュー）、テストの DB を分ける PR | path-1（domain の規則。新しいファイルだけ） |
| 1 | grammar-2（読むだけの API） | plan-1（domain・テーブル・`GET /api/user/plan`・コマンド）**migration ①** | path-1 の続き・レビュー |
| 2 | grammar-3（目次と節の画面） | plan-2（挑戦の上限と案内）、plan-3（広告の枠） | path-2（テーブル・API）**migration ③**（② の後） |
| 2 | grammar-4（記録のテーブル・確認問題）**migration ②** | | path-3（ボード。演出なし） |
| 3 | grammar-5（章末テスト・学習記録への合算） | plan-4（単語帳の上限・分析） | path-4（演出）→ path-5（マイページ・学習記録） |
| 随時 | grammar-6（中身の章。コードと独立） | | |

- 波 0 の 3 つは触るファイルが重ならない（テーマは既存の web の画面、grammar-1 と path-1 は新しいファイル）
- **既存の画面を触る step（grammar-3 の一部・plan-2・plan-3・path-5）は、テーマの PR のマージの後に始める**
- grammar-5 と path-5 は、どちらも学習記録の集計（`learning-record-repository.ts`）を触るので、grammar-5 を先にマージする

```mermaid
flowchart LR
    theme["テーマの置き換え"] --> g3["grammar-3"]
    theme --> p2["plan-2 / plan-3"]
    theme --> path3["path-3"]
    g1["grammar-1"] --> g2["grammar-2"] --> g3 --> g4["grammar-4（migration ②）"] --> g5["grammar-5"]
    plan1["plan-1（migration ①）"] --> p2
    plan1 --> g4
    path1["path-1"] --> path2["path-2（migration ③）"] --> path3 --> path4["path-4"]
    g4 --> path2
    g5 --> path5["path-5"]
    path4 --> path5
    testdb["テストの DB を分ける"] --> plan1
```

### 衝突しやすいファイル

複数の step が同じファイルに追記する所。どれも「行を足すだけ」なので、並び（ファイル名順・アルファベット順）を守れば rebase で機械的に解ける。

| ファイル | 触る step | 決めごと |
| --- | --- | --- |
| `packages/domain/src/index.ts` | grammar-1・plan-1・path-1 | バレルはファイル名順（CLAUDE.md の規約）。隣り合う行の衝突だけになる |
| `packages/schema/src/api-schema/index.ts` | grammar-2・plan-1・path-2 | 同上 |
| `packages/db/src/drizzle/schema/index.ts` と migration | plan-1・grammar-4・path-2 | [migration の順番](#db-の-migration-の順番) |
| `apps/api/src/index.ts`（DI の組み立て） | plan-1・grammar-2・grammar-4・path-2 | 機能ごとのまとまりで足す |
| `apps/api/src/repository/index.ts` | 同上 | ファイル名順 |
| `apps/api/src/const/index.ts`（`PUBLIC_PATHS`） | grammar-2 | 1 行 |
| `apps/web/src/components/ui/AppHeader.tsx`（ナビ） | grammar-3（文法）・path-3（学習パス） | **ナビの項目の追加は 1 つの小さな PR にまとめる**（並びはデザイナが決める。先に出した方が 2 つとも足す） |
| `apps/web/src/proxy.ts` | grammar-3（`/grammar` を公開に）・path-4（`.wasm` を matcher から除外） | 1 行ずつ |
| `apps/web/src/app/page.tsx`（マイページ） | plan-3（広告の枠）・path-5（小さなボード） | plan-3 を先に |
| `packages/events/src/event.ts` と `packages/schema/src/api-schema/event.ts` | plan-3 | 1 人だけ |
| `apps/api/src/service/attempt-service.ts` | plan-2 | 1 人だけ |

## worktree の使い方

1 人 1 つ（AI のエージェントも 1 つ）の worktree で作業する。リポジトリの決まりで置き場所は `.claude/worktrees/`（`.gitignore` 済み）。

```bash
REPO=/Users/kentafujimori/workspace/local/project/tech-english
WT=grammar                                   # worktree の名前（担当の機能）

# 1. main から branch を切って worktree を作る
git -C "$REPO" fetch origin
git -C "$REPO" worktree add "$REPO/.claude/worktrees/$WT" -b "feat/$WT-step1" origin/main
cd "$REPO/.claude/worktrees/$WT"

# 2. 復号の鍵（各 app の .env.keys は ../../.env.keys への symlink なので、worktree のルートに置く）
ln -s "$REPO/.env.keys" .env.keys

# 3. 依存と package の build（worktree には node_modules も dist も無い）
pnpm install
pnpm turbo run build --filter="./packages/**"

# 4. 読み上げの音声を使うときだけ（api は ../../.storage/audio を配る）
ln -s "$REPO/.storage" .storage
```

- 作業が終わったら `git -C "$REPO" worktree remove "$REPO/.claude/worktrees/$WT"`。worktree の DB も消す（下の手順）
- 1 つの step を 1 つの branch・1 つの PR にする。次の step は main（前の step のマージ後）から新しい branch を切る
- `git stash` は worktree の間で共有される。退避は WIP のコミットにする（stash を使うなら名前を付けて SHA で戻す）

## DB の migration の順番

migration のフォルダ名は `db:generate` を実行した日時（`YYYYMMDDhhmmss_名前`）で、名前の順に適用される。Drizzle 1.0（`1.0.0-rc.4` に固定）は適用済みかを名前で照合するので、別 branch で先に作った migration が後からマージされても飛ばされない（`docs/tech-stack/drizzle.md` で確かめた）。また、各 migration の `snapshot.json` は前の snapshot の ID（`prevIds`）を持つ（確かめた）。

それでも、並行して作ると次の 2 つが起きうるので、決まりを置く。

| 起きうること | 決まり |
| --- | --- |
| 2 つの branch が同じ親の snapshot から migration を作り、main で枝分かれになる。drizzle-kit 1.0 は枝の間の衝突（同じテーブルの変更など）を検査する仕組み（commutativity check）を持つが、この版での挙動はまだ試していない | **新しいテーブルを足す PR は一度に 1 つだけマージする。** 後からマージする側は、main を取り込んだら自分の migration のフォルダを消し、`pnpm --filter api db:generate --name=<名前>` で作り直す（親が main の最新になり、一直線に並ぶ） |
| 共有の dev DB に、作り直す前の migration が適用済みで残る（名前が変わるので、作り直した方が `already exists` で落ちる） | **dev DB を worktree ごとに分ける**（[次の節](#dev-サーバのポートと-db-の分け方)）。作り直したら自分の worktree の DB を作り直すだけで済む |

順番は **plan-1（`user_subscriptions`・`user_plan_changes`）→ grammar-4（`grammar_section_progress`・`grammar_activities`）→ path-2（`learning_path_completions`）**。3 つとも新しいテーブルだけで、既存のテーブルを変えない。`users` テーブルを変えないこと（[プランと広告の土台](./plans-and-ads-foundation.md) で列を足さない案を推した理由の 1 つ）で、migration どうしが同じテーブルに触らない。

## dev サーバのポートと DB の分け方

ポートは env で変えられる（確かめた：`apps/web` は `next dev -p ${PORT_WEB:-3000}`、`apps/admin` は `${PORT_ADMIN:-3030}`、`apps/api` は `PORT=${PORT_API:-8080}`）。`.env.local` の値は dotenvx が読むが、**dotenvx（1.75.1）は既にある環境変数を上書きしない**（確かめた：シェルで `FOO` を付けて `dotenvx run` すると、ファイルの `FOO` は入らない）。そのため、コマンドの前に env を付ければ `.env.local` を書き換えずに切り替えられる。

| worktree | web | admin | api | dev DB | テストの DB（分ける PR の後） | テストの Redis |
| --- | --- | --- | --- | --- | --- | --- |
| main（オーナー） | 3000 | 3030 | 8080 | `tech-english_dev` | `tech-english_test` | DB 1 |
| A（文法） | 3100 | 3130 | 8180 | `tech-english_dev_grammar` | `tech-english_grammar_test` | DB 2 |
| B（プラン） | 3200 | 3230 | 8280 | `tech-english_dev_plan` | `tech-english_plan_test` | DB 3 |
| C（学習パス） | 3300 | 3330 | 8380 | `tech-english_dev_path` | `tech-english_path_test` | DB 4 |

worktree の dev DB を作る：

```bash
WT=grammar
# main の dev DB を写す（ユーザー・辞書・サンプルの問題ごと。ユーザーの id も main と同じになる）。
# 写す元に接続があると失敗するので、main の api と Drizzle Studio を止めてから
docker exec tech-english-postgres psql -U postgres \
  -c "CREATE DATABASE \"tech-english_dev_$WT\" TEMPLATE \"tech-english_dev\""

# 自分の branch の migration を流す
DB_NAME=tech-english_dev_$WT pnpm --filter api db:migrate

# 作り直すとき（migration を作り直した後など）
docker exec tech-english-postgres psql -U postgres \
  -c "DROP DATABASE IF EXISTS \"tech-english_dev_$WT\" WITH (FORCE)"
```

起動（例：A）：

```bash
DB_NAME=tech-english_dev_grammar PORT_API=8180 pnpm --filter api dev
API_URL=http://localhost:8180 PORT_WEB=3100 pnpm --filter web dev
API_URL=http://localhost:8180 PORT_ADMIN=3130 pnpm --filter admin dev     # 要るときだけ
# ログイン：http://localhost:3100/api/dev/login?as=alice
```

注意：

- **ブラウザの cookie はポートで分かれない。** `localhost:3000` と `localhost:3100` は同じ `app_access_token` の cookie を使う。dev DB を main から写していれば、ユーザーの id が同じなので困らないが、空から作った DB だと id が違い、片方でログインするともう片方が 401 → ログアウトになる。手で見るときは worktree ごとにブラウザのプロファイルを分けるか、片方を `127.0.0.1:3100` で開く（ホスト名が違えば cookie も分かれる）。Playwright は context ごとに cookie が分かれる
- Redis の DB 0（refresh token・URL の取り込みのキャッシュ・行動イベントの Queue）は全員で共有してよい（キーが token の ID ごとに分かれるため）。worker を動かしていなければ、イベントの Queue に溜まるだけ
- api の `AUDIO_PUBLIC_URL_BASE` の既定は `http://localhost:${PORT}/media` なので、ポートを変えても音声の URL は自分の api を指す
- api の `.env.local` には `FRONTEND_URL`（既定 `http://localhost:3000`）があり、GitHub / Google のログインの戻り先などに使う。worktree では dev ログインだけを使う（OAuth は main の 3000 で確かめる）
- **止めるときはプロセスの木ごと止め、ポートだけで確かめない。** api の dev は `pnpm` → `dotenvx` → `tsx watch` → `node` の木になり、子を止めても `tsx watch` が残って作り直したり、ポートを持たないまま残ったりする（2026-12-04 に、消した worktree の `tsx watch` が 5 時間残っていた）。止めた後は `lsof -nP -iTCP:<ポート> -sTCP:LISTEN` に加えて、`ps -axo pid,command | grep '.claude/worktrees/<名前>'` で自分の worktree のプロセスが 0 であることを確かめてから worktree を消す

## テストの DB（全部 TRUNCATE される）

開発用の DB と分かれているかを確かめた。

| 守り | 場所 | 中身 |
| --- | --- | --- |
| DB 名の置き換え | `apps/api/test/vitest.setup.ts` | `DB_NAME` を **設定されていても** `tech-english_test` に置き換える |
| Redis の置き換え | 同上 | `REDIS_URL` の DB 番号を **設定されていても** 1 に置き換える（開発は DB 0） |
| TRUNCATE の前の確認 | `apps/api/test/controller/setup.ts` の `cleanupTestData` | 実際の接続先の DB 名が `_test` で終わらなければ止まる。そのうえで `public` スキーマの全テーブルを TRUNCATE |
| スクリプト | `apps/api/package.json` の `test` | `DB_NAME=tech-english_test` で migration を流してから vitest |

**開発用の DB（`tech-english_dev`）とは分かれている。** 2026-12-04 に #175 がマージされ、worktree ごとにテストの DB と Redis の番号を選べるようになった（使い方の正本は main の `docs/onboarding/testing.md`）。

- 何も付けなければ、今までどおり `tech-english_test` と Redis の DB 1 を使う。**同時に流すと互いの TRUNCATE・FLUSHDB で落ちる**ので、並行で作業するエンジニアは必ず自分専用の DB と番号で流す
- 自分専用で流す：`docker exec tech-english-postgres psql -U postgres -c 'CREATE DATABASE "tech-english_<名前>_test"'` で空の DB を作り、`TEST_DB_NAME=tech-english_<名前>_test TEST_REDIS_DB=<番号> pnpm --filter api test`。終わったら DB を DROP し、Redis の番号を空にする
- 名前は `_test` で終わり、英数字・`_`・`-` で 63 文字まで。番号は 2〜15（`TEST_DB_NAME` を既定以外にしたら 1 は止まる。0 は開発用なので常に止まる）。名前に `_dev` を入れない（D49 (8)）
- 番号の割り当て（統括が依頼の文に書く。重ならないように）：

| 番号 | 使う人 |
| --- | --- |
| 1 | 既定（env を付けないとき。並行のときは使わない） |
| 2 | エンジニア A |
| 3 | エンジニア C |
| 4 | エンジニア B |
| 5 | エンジニア E |
| 6 | エンジニア G |
| 7 | エンジニア F |
| 8〜11 | 新しいエンジニア（統括が割り当てる） |
| 12 | エンジニア D |
| 13 | エンジニア J |
| 14 | ディレクタ |
| 15 | 統括の確認 |

**turbo のキャッシュは worktree の間で共有される**（#175 の相互レビューで分かった）。ルートの `pnpm test`・`pnpm lint`・`pnpm typecheck` は、ほかの worktree が同じ commit で流した結果をキャッシュから返し、実際には流さないことがある。レビューや確認で「流して確かめた」と書くときは、`--force` を付けるか、`apps/api` などの app のディレクトリで直接流す。

マシンの負荷にも気をつける。2026-12-04 は、複数のエンジニアがテスト・dev の DB の作成・本番のビルドを同時に流して load average が 10〜14 になり、Postgres が 30 秒ほど応答しない時間があり、無関係のテストがタイムアウトで落ちた。テストがタイムアウトで落ちたら、まず負荷を疑い、落ちたファイルだけを流し直して切り分ける。

## 相互レビューの段取り

[relaunch の README](../README.md) のマージの条件（エンジニア 2 名以上の相互レビュー・画面の確認・ディレクタの OK）に合わせる。

```mermaid
flowchart LR
    pr["PR を出す<br/>（before / after のスクショ・lint・typecheck・test の結果）"] --> r1["別のエンジニアがレビュー<br/>（A→B→C→A の順に回す）"]
    r1 --> fix["直す"]
    fix --> r2["もう 1 人が確認（2 名以上）"]
    r2 --> check["レビューした人が自分の worktree で branch を動かし、画面を確かめる"]
    check --> dir["ディレクタが仕様と UI の品質を確かめて OK"]
    dir --> coderabbit["CodeRabbit の未解決のスレッドを確かめる"]
    coderabbit --> merge["マージ"]
```

- レビューする人は、自分の作業中の worktree を切り替えず、**レビュー用の worktree と DB を別に作って** 動かす（`git -C "$REPO" worktree add "$REPO/.claude/worktrees/review" origin/<branch>`、DB は `tech-english_dev_review` を main の DB から写す、ポートは 3400 / 3430 / 8480）。相手の migration を自分の作業用の DB に流さないため
- migration を含む PR は、レビューの時点で「main の最新の migration の後ろに並んでいるか」を見る（`packages/db/drizzle/migrations/` のフォルダ名の順）
- PR 本文にはコメントの規約の見直し（`coding-style` skill）を済ませたことを書く

## 決めてほしいこと

| # | 決めること | 推奨 | 決める人 |
| --- | --- | --- | --- |
| 1 | 担当の割り振り（機能ごとに固定） | 文法・プランと広告と基盤・学習パスの 3 つ | ディレクタ |
| 2 | テストの DB を worktree ごとに分ける PR を入れるか | 入れる（同時にテストを流せないと、3 人の作業が詰まる） | オーナー（テストの守りの変更なので） |
| 3 | ナビの項目（学習パス・文法）の並び | デザイナの案で 1 つの PR にまとめる | デザイナ / ディレクタ |
| 4 | worktree の dev DB を main の DB から写すか、空から作るか | 写す（ユーザーの id がそろい、辞書の取得も要らない） | エンジニアの間で決めてよい |
