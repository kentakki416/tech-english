# M0-5 公開する問題の確認の一覧

> **公開済み（2026-12-26、ディレクタ A。オーナーの「チームが推奨どおり公開してよい」を受けて。D252）**
>
> - オーナーの DB（`tech-english_dev`）で、候補の 47 件を admin の API（公開の条件の検査を通る `POST /api/admin/passage/:id/publish`）で公開した。公開中は **48 問（Easy 10・Normal 37・Hard 1）**。ユーザーの `GET /api/passage` で 48 件・Easy 10 件を確かめた
> - **Easy に直した 5 件**：1927・1966・2011（下の「利用者として解いてみた結果」で易しかったもの）、994（Running on Startup。213 語、993 と同じ FastAPI の配備の話で、語が平易）、162（Before you use context。203 語、文が短い）。制限時間は「計算式で再計算」と同じ式で直した
> - **1063**：用語集の「enables」に意味（〜を可能にする）を入れた。あわせて、Q3 の根拠が段落 11 を指し、解説が途中で切れた別の話だったので、根拠を段落 3 の「enables clean patterns …」に、解説を書き直してから、要確認を外して公開した
> - **設問の和訳に残っていた「paragraph N」を「段落 N」に直した**：993（D76 (1)）のほか、983・1013・1030・1103・1632・189・503 の計 8 件 12 か所
> - **1745 は公開していない**（下書きのまま。個人の学習用のライセンス）
> - 退避：公開の前の `pg_dump` を `/private/tmp/claude-501/s/636899376328/scratchpad/da/backup-tech-english_dev-before-m0-5.sql` に置いた（scratchpad なので、要るなら別の場所へ写す）。戻すときは `DROP DATABASE "tech-english_dev" WITH (FORCE)` → `CREATE DATABASE` → `docker exec -i tech-english-postgres psql -q -U postgres -d tech-english_dev < <退避のファイル>`
> - 確かめ用の写し `tech-english_dev_k_m05` は DROP した。以下は 2026-12-05 の時点の記録

M0-5（公開中の問題を 30 問以上〈Easy 10 問以上〉にする）で作った下書きを、オーナーが確かめて公開するための一覧。O18 のとおり、チーム（エンジニア K）が下書きまで作り、公開はオーナーが最後に確かめて行う。

最終更新：2026-12-05（エンジニア K）。数と状態は main の開発の DB（`tech-english_dev`）のもの。

## 目次

- [結論](#結論)
- [決めてほしいこと：Easy が足りない](#決めてほしいことeasy-が足りない)
- [今回したこと](#今回したこと)
- [新しく作った下書き（39 件）](#新しく作った下書き39-件)
- [前からある下書きと公開済みの問題](#前からある下書きと公開済みの問題)
- [利用者として解いてみた結果](#利用者として解いてみた結果)
- [公開の手順](#公開の手順)
- [やり直すとき](#やり直すとき)

## 結論

- 公開してよい候補は 47 件ある：新しく作った下書き 39 件と、前からある下書き 8 件
  - 全部を公開すると、公開中の問題は 48 問になる（今の公開中の 1 問を含む）
  - 1 件だけ（1063）は、用語集の語句の意味を入れてから公開する
- **Easy は全部を公開しても 5 問で、完了条件の 10 問に 5 問足りない**。生成のモデルは、39 件のうち 36 件を Normal にした（下の「決めてほしいこと」）
- 1745（Claude Blog）は公開しない。個人の学習用のライセンス（`LicenseRef-personal-use`）のソースから作った下書きで、公開してはいけない
- 生成の検査
  - 解答キーを見ない検証のモデルの回答は、新しく作った 39 件の全部の設問で正解と一致した
  - 要確認が付いたのは 1063 の 1 件だけ
  - 公開の条件も確かめた：DB の写し（`tech-english_dev_k_m05`）で 47 件の公開を試すと、1063 の 1 件だけが止まった（用語集の「enables」の意味が空）
- 費用は 40 件の生成で $1.95（Claude API）。音声（読み上げ）は作っていない

## 決めてほしいこと：Easy が足りない

生成のモデル（`claude-sonnet-5-5`）は、本文を読んで難易度を決める。今回は Easy を取りやすい題材を選び直しても、39 件のうち Easy は 3 件、Normal は 36 件だった。

選び直した題材は次のとおり。

- 入門の説明と FAQ を優先した
- FastAPI の会話調の説明と、React の「Learn」を多めに入れた

Easy は今の公開中の 1 問（119）と前からある下書きの 1 件（983）を足しても 5 問で、完了条件の 10 問に 5 問足りない。

| 案 | 内容 | 費用 | 推奨 |
| --- | --- | --- | --- |
| A | オーナーが確かめるときに、読みやすい Normal を Easy に直す。admin の問題の画面の「基本情報」タブで難易度を変えられる | なし | **推奨**。下の「利用者として解いてみた結果」では、Normal の 3 件（1927・1966・2011）も設問はほぼ本文どおりで易しかった |
| B | 下書きをさらに生成して Easy を探す。今回の当たり方（40 件で 3 件）だと、5 件を得るには 60 件ほど要る | 約 $3（1 件 $0.05） | 40 件の上限を超えるので、統括の許可が要る |
| C | 生成のプロンプトの難易度の目安を見直す（コードの変更。別の step） | 次の生成から | 難易度の付け方をそろえるなら長い目で要る |

## 今回したこと

1. main の開発の DB を `pg_dump` で退避した（戻し方は [やり直すとき](#やり直すとき)）
2. admin でソースを 3 つ登録し、「今すぐ収集」で本文候補を作った。分野がフロントエンド（React・Vue・Vite）と FastAPI に寄っていたので、インフラ・言語のソースを足した。ライセンスは admin の読み込みが検出したものを、リポジトリの LICENSE の本文でも確かめた

   | ソース | 取得元（対象パス） | ライセンス | 本文候補 |
   | --- | --- | --- | --- |
   | Kubernetes 公式ドキュメント | `kubernetes/website`（`content/en/docs/concepts/**`） | CC-BY-4.0 | 201（文書数の上限で打ち切り） |
   | Docker 公式ドキュメント | `docker/docs`（`content/manuals/engine/{storage,network,containers}/**`・`content/manuals/compose/**`） | Apache-2.0 | 142 |
   | TypeScript 公式ドキュメント | `microsoft/TypeScript-Website`（`packages/documentation/copy/en/handbook-v2/**`、branch `v2`） | CC-BY-4.0（コードは `LICENSE-CODE` で別） | 21 |

   - Docker は、最初の対象パス（`content/get-started`）が今のリポジトリに無く 0 件だったので、対象パスと除外パス（リリースノートなど）を直して収集し直した
   - 既存のソース（React・Vue・Vite・FastAPI）は収集し直していない
3. 本文候補から 40 件を選び、cron の `generate:questions --passage-id=N` で 1 件ずつ生成した
   - 選んだ件の条件：200〜520 語、コードのブロックが 2 つ以下、説明の文が中心のもの
   - ソースと分野が偏らないように交互に並べ、この作業の下書きが 40 件になったら止める仕組みで流した
   - 結果は下書き 39 件と、失敗 1 件
   - 失敗した 142（React の「Formatting」）は、選択肢の和訳の欠けで検査に 2 回落ちた。状態は `collected` に戻り、`generation_attempt_count` が 1 になった
4. 費用
   - 生成：`claude-sonnet-5-5`、入力 40,517・キャッシュの読み 204,608・キャッシュの書き 4,448・出力 176,429 トークンで $1.88
   - 検証：`claude-haiku-4-5` で $0.08
   - 合計 $1.95（1 件あたり約 $0.05）
   - 流す前の見込み：1 件 $0.05〜0.07、40 件で $2〜3、最悪（全部 2 回生成して出力の上限まで）で $14
5. 公開の条件を、DB の写しで確かめた。`tech-english_dev` を写した `tech-english_dev_k_m05` で 47 件の公開を試した。main の開発の DB では何も公開していない

## 新しく作った下書き（39 件）

難易度・長さ・検査は生成のときの値。「検証モデル一致」は、解答キーを見ない別のモデル（`claude-haiku-4-5`）がすべての設問で正解と同じ選択肢を選んだこと。

| ID | 題（取得元へのリンク） | ソース（ライセンス） | 難易度 | 長さ | 生成の検査 | メモ |
| --- | --- | --- | --- | --- | --- | --- |
| 141 | [Your editor](https://github.com/reactjs/react.dev/blob/main/src/content/learn/editor-setup.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 271 語・3 問・5:00 | 検証モデル一致 |  |
| 162 | [Before you use context](https://github.com/reactjs/react.dev/blob/main/src/content/learn/passing-data-deeply-with-context.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 203 語・3 問・4:00 | 検証モデル一致 |  |
| 174 | [Why Incremental Adoption?](https://github.com/reactjs/react.dev/blob/main/src/content/learn/react-compiler/incremental-adoption.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 215 語・3 問・4:00 | 検証モデル一致 |  |
| 183 | [Differences between refs and state](https://github.com/reactjs/react.dev/blob/main/src/content/learn/referencing-values-with-refs.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 264 語・3 問・4:30 | 検証モデル一致 |  |
| 186 | [Step 1: Trigger a render](https://github.com/reactjs/react.dev/blob/main/src/content/learn/render-and-commit.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 243 語・3 問・4:30 | 検証モデル一致 |  |
| 189 | [Rules of keys](https://github.com/reactjs/react.dev/blob/main/src/content/learn/rendering-lists.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 311 語・4 問・5:30 | 検証モデル一致 |  |
| 1059 | [Frequently Asked Questions](https://github.com/vuejs/docs/blob/main/src/about/faq.md) | Vue 公式ドキュメント（CC-BY-4.0） | Easy | 285 語・3 問・5:00 | 検証モデル一致 | Vue の FAQ の同じページから 5 問（1059〜1063）。多ければ間引く |
| 1060 | [Is Vue 2 Still Supported?](https://github.com/vuejs/docs/blob/main/src/about/faq.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 226 語・3 問・4:00 | 検証モデル一致 | 同上 |
| 1061 | [Is Vue reliable?](https://github.com/vuejs/docs/blob/main/src/about/faq.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 245 語・3 問・4:30 | 検証モデル一致 | 同上 |
| 1062 | [Is Vue lightweight?](https://github.com/vuejs/docs/blob/main/src/about/faq.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 209 語・3 問・4:00 | 検証モデル一致 | 同上 |
| 1063 | [Does Vue scale?](https://github.com/vuejs/docs/blob/main/src/about/faq.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 281 語・3 問・4:30 | 検証モデル一致、要確認：Q3：対象の語句「enables」を用語集に追加しました。意味を入力してください | 同上。用語集の「enables」の意味を入れてから公開する（コピーの DB で公開を試すと、この 1 件だけ止まった） |
| 1065 | [Releases](https://github.com/vuejs/docs/blob/main/src/about/releases.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 295 語・3 問・4:30 | 検証モデル一致 |  |
| 1099 | [Performance](https://github.com/vuejs/docs/blob/main/src/guide/best-practices/performance.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 237 語・3 問・4:00 | 検証モデル一致 |  |
| 1103 | [Production Deployment](https://github.com/vuejs/docs/blob/main/src/guide/best-practices/production-deployment.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 204 語・3 問・4:00 | 検証モデル一致 |  |
| 503 | [Building for Production](https://github.com/vitejs/vite/blob/main/docs/guide/build.md) | Vite 公式ドキュメント（MIT） | Normal | 215 語・3 問・4:00 | 検証モデル一致 |  |
| 520 | [Getting Started](https://github.com/vitejs/vite/blob/main/docs/guide/index.md) | Vite 公式ドキュメント（MIT） | Normal | 296 語・3 問・4:30 | 検証モデル一致 |  |
| 984 | [Parallel Burgers](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/async.md) | FastAPI 公式ドキュメント（MIT） | Normal | 416 語・4 問・6:30 | 検証モデル一致 | 983（前からある下書き）と同じページの続き（ハンバーガーの例え） |
| 988 | [Other forms of asynchronous code](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/async.md) | FastAPI 公式ドキュメント（MIT） | Normal | 226 語・3 問・4:00 | 検証モデル一致 |  |
| 993 | [Program and Process](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/deployment/concepts.md) | FastAPI 公式ドキュメント（MIT） | Easy | 335 語・4 問・6:30 | 検証モデル一致 |  |
| 994 | [Running on Startup](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/deployment/concepts.md) | FastAPI 公式ドキュメント（MIT） | Normal | 213 語・3 問・4:00 | 検証モデル一致 |  |
| 998 | [Memory per Process](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/deployment/concepts.md) | FastAPI 公式ドキュメント（MIT） | Normal | 336 語・4 問・5:30 | 検証モデル一致 |  |
| 1013 | [About HTTPS](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/deployment/https.md) | FastAPI 公式ドキュメント（MIT） | Normal | 440 語・4 問・6:30 | 検証モデル一致 |  |
| 1014 | [Let's Encrypt](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/deployment/https.md) | FastAPI 公式ドキュメント（MIT） | Normal | 261 語・3 問・4:30 | 検証モデル一致 |  |
| 1029 | [Short](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/features.md) | FastAPI 公式ドキュメント（MIT） | Normal | 248 語・3 問・4:30 | 検証モデル一致 |  |
| 1632 | [Background Tasks](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/background-tasks.md) | FastAPI 公式ドキュメント（MIT） | Normal | 220 語・3 問・4:00 | 検証モデル一致 |  |
| 1857 | [Motivation](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/configuration/configmap.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 299 語・3 問・4:30 | 検証モデル一致 |  |
| 1871 | [Secrets](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/configuration/secret.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 258 語・3 問・4:30 | 検証モデル一致 |  |
| 1927 | [Why you need Kubernetes and what it can do](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/_index.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 483 語・5 問・7:30 | 検証モデル一致 |  |
| 1931 | [Role of kubectl](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/kubectl.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 256 語・3 問・4:30 | 検証モデル一致 |  |
| 1937 | [Understanding Kubernetes objects](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/working-with-objects/_index.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 376 語・4 問・6:00 | 検証モデル一致 |  |
| 1952 | [When to Use Multiple Namespaces](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/working-with-objects/namespaces.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 200 語・3 問・4:00 | 検証モデル一致 |  |
| 2011 | [The Compose file](https://github.com/docker/docs/blob/main/content/manuals/compose/intro/compose-application-model.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 206 語・3 問・4:00 | 検証モデル一致 |  |
| 2013 | [Introduction](https://github.com/docker/docs/blob/main/content/manuals/compose/intro/history.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 253 語・3 問・4:30 | 検証モデル一致 |  |
| 2072 | [When to use bind mounts](https://github.com/docker/docs/blob/main/content/manuals/engine/storage/bind-mounts.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 265 語・3 問・4:30 | 検証モデル一致 |  |
| 2112 | [A volume's lifecycle](https://github.com/docker/docs/blob/main/content/manuals/engine/storage/volumes.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 262 語・3 問・4:30 | 検証モデル一致 |  |
| 1955 | [Static type-checking](https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/Basics.md) | TypeScript 公式ドキュメント（CC-BY-4.0） | Normal | 220 語・3 問・4:00 | 検証モデル一致 |  |
| 1959 | [Strictness](https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/Basics.md) | TypeScript 公式ドキュメント（CC-BY-4.0） | Normal | 258 語・3 問・4:30 | 検証モデル一致 |  |
| 1966 | [About this Handbook](https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/The Handbook.md) | TypeScript 公式ドキュメント（CC-BY-4.0） | Normal | 266 語・3 問・4:30 | 検証モデル一致 |  |
| 1974 | [Understanding Errors](https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/Understanding Errors.md) | TypeScript 公式ドキュメント（CC-BY-4.0） | Normal | 305 語・4 問・5:30 | 検証モデル一致 |  |

## 前からある下書きと公開済みの問題

2026-10 に前の版のプロンプト（`2026-10-19` / `2026-10-19.2`）で作ったもの。今回は作り直していない。

| ID | 題（取得元へのリンク） | ソース（ライセンス） | 難易度 | 長さ | 生成の検査 | メモ |
| --- | --- | --- | --- | --- | --- | --- |
| 116 | [Using React for an entire subroute of your existing website](https://github.com/reactjs/react.dev/blob/main/src/content/learn/add-react-to-an-existing-project.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 220 語・3 問・4:00 | 検証モデル一致 |  |
| 117 | [Using React for a part of your existing page](https://github.com/reactjs/react.dev/blob/main/src/content/learn/add-react-to-an-existing-project.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 375 語・4 問・6:00 | 検証モデル一致 |  |
| 119 | [Responding to events](https://github.com/reactjs/react.dev/blob/main/src/content/learn/adding-interactivity.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 325 語・4 問・6:00 | 検証モデル一致 | 公開済み |
| 121 | [Updating objects in state](https://github.com/reactjs/react.dev/blob/main/src/content/learn/adding-interactivity.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 216 語・3 問・4:00 | 検証モデル一致 |  |
| 1127 | [Why Composition API?](https://github.com/vuejs/docs/blob/main/src/guide/extras/composition-api-faq.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 431 語・4 問・6:30 | 検証モデル一致 |  |
| 1131 | [Comparison with React Hooks](https://github.com/vuejs/docs/blob/main/src/guide/extras/composition-api-faq.md) | Vue 公式ドキュメント（CC-BY-4.0） | Hard | 398 語・4 問・6:00 | 検証モデル一致 |  |
| 513 | [TypeScript Compiler Options](https://github.com/vitejs/vite/blob/main/docs/guide/features.md) | Vite 公式ドキュメント（MIT） | Normal | 382 語・4 問・6:00 | 検証モデル一致 |  |
| 983 | [Concurrency and Burgers](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/async.md) | FastAPI 公式ドキュメント（MIT） | Easy | 580 語・5 問・9:30 | 検証モデル一致 |  |
| 1030 | [Unlimited "plug-ins"](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/features.md) | FastAPI 公式ドキュメント（MIT） | Normal | 401 語・4 問・6:30 | 検証モデル一致 |  |
| 1745 | EVAL DESIGN（サイトの `/blog/automating-eval-design-and-hillclimbing/`） | Claude Blog（LicenseRef-personal-use） | Normal | 382 語・4 問・6:00 | 検証モデル一致 | **公開しない**（個人の学習用のライセンス） |

## 利用者として解いてみた結果

DB の写し（`tech-english_dev_k_m05`。47 件を公開した状態）で、web を alice で開いて確かめた。

**流れ**

- 読解の一覧は 47 問になり、Easy・Normal・Hard の絞り込みで分けて選べる
- 問題を開き、「開始する」→ 解答 → 提出 → 結果まで、引っかかるところは無かった（993 を通しで解いて 4 / 4）
- 結果の出典に、ソースの名前・取得元のページ・取得時点のコミット・ライセンスと「一部を抜粋・改変しています」が出る
- 音声は作っていないので、読み上げは「読み上げの音声を準備中です」と出る

**解いた 4 件**

先に自分で答えてから正解と比べた。

| ID | 題 | 難易度 | 結果 | 難しさ | 設問の質 | 解説が学びになるか |
| --- | --- | --- | --- | --- | --- | --- |
| 993 | Program and Process（FastAPI） | Easy | 4 / 4 | 易しい。「program」と「process」の違いという身近な題材で、Easy にふさわしい | 要旨・詳細・語義（terminated）・推論が 1 問ずつで、型がそろっている | 誤りの選択肢がなぜ違うかまで書かれている。「paused では不可逆の意味に合わない」のように語の違いが学べる |
| 1927 | Why you need Kubernetes and what it can do | Normal | 5 / 5 | 本文は機能の列挙が長いが、設問は易しめ | 語義（advertise を「利用者に知らせる」）は文脈を読まないと解けず、良い問題 | 段落の番号を挙げて根拠を示している |
| 1966 | About this Handbook（TypeScript） | Normal | 3 / 3 | 本文の第 1 段落は抽象的で読みごたえがある。設問は本文の言い換えを選ぶもので、Normal として妥当 | 選択肢が長い文で、本文の言い換えを見分ける練習になる | 「static」の意味から、実行時の選択肢を外す説明があり、用語の理解につながる |
| 2011 | The Compose file（Docker） | Normal | 3 / 3 | 206 語・3 問と短く、実務の知識（`compose.yaml` が優先、マージの規則）がそのまま身につく | 詳細の 2 問は本文の言い回しにほぼ一致し、易しい | リストは追記、単純な値は上書き、という対比を解説で押さえている |

**気づいたこと**

- 学習意欲
  - 実務で出会う題材（プロセス、K8s、Compose、TypeScript の目的）なので、「読めば仕事に使える」感じがあり、続けたくなる
  - 一方で、Easy が 5 問しかないので、英語が苦手な人が最初に選べる問題が少ない
- 詳細の設問は本文の語句をそのまま含む選択肢が正解になりやすい。Normal でも易しく感じたので、案 A（読みやすい Normal を Easy に直す）は内容の面でも無理が無い
- 993 の語義の設問の和訳が「paragraph 10 の "terminated" に最も近い意味は ...」と英語の混じった訳になっている。直すなら admin の「設問」タブで設問文の和訳を「段落 10 の…」に直す。ほかの 3 件は「段落」と訳されていた
- 用語集は基本的な語（plus・extra・particular など）まで入っている。B1〜B2 の利用者には多めだが、困ることは無い

## 公開の手順

オーナーが OK を出したら、main の checkout（`/Users/kentafujimori/workspace/local/project/tech-english`）で admin を開いて公開する。

1. api と admin を起動し、ログインする

   ```bash
   pnpm --filter api dev      # http://localhost:8080
   pnpm --filter admin dev    # http://localhost:3030
   ```

   `http://localhost:3030/api/dev/login` でログインする（dev admin）。
2. 「問題」の一覧を状態「下書き」で絞り、この一覧の ID の問題を開く
3. 各タブで中身を確かめる
   - 本文・設問・和訳・用語集
   - 「基本情報」タブの難易度（Easy にするならここで直す。制限時間は難易度で変わるので、直したら同じタブの「計算式で再計算」を押す）
   - 直したら「保存」
4. 「公開する」を押す
   - 公開の条件に合わないときは、画面に理由が出る（今回の写しで止まったのは 1063 だけ）
   - 1063 は「用語集」タブで「enables」の文脈での意味を入れ、要確認を解除してから公開する
5. 公開しないものは「却下」を押し、理由を入れる（1745 の Claude Blog は必ず却下するか、下書きのまま残す）
6. 公開した数を確かめる

   ```bash
   docker exec tech-english-postgres psql -U postgres -d tech-english_dev -c "select difficulty, count(*) from passages where status = 'published' group by 1 order by 1"
   ```

7. 読み上げの音声は、ローカルでは `pnpm --filter cron generate:audio`（`TTS_PROVIDER` の既定は `fake` で無音の音声。費用はかからない）で作れる。作らなくても問題は解ける（「準備中」と出る）

## やり直すとき

main の開発の DB を、この作業の前に戻すとき（ほかのエージェントがこの DB を写していないことを確かめてから）。

```bash
B=/Users/kentafujimori/workspace/local/project/tech-english/.claude/worktrees/_db-backups/tech-english_dev-before-m0-5-20261205-181933.dump
docker exec tech-english-postgres psql -U postgres -c 'DROP DATABASE "tech-english_dev" WITH (FORCE)'
docker exec tech-english-postgres psql -U postgres -c 'CREATE DATABASE "tech-english_dev"'
docker exec -i tech-english-postgres pg_restore -U postgres -d tech-english_dev --no-owner < "$B"
```

戻すと次のものが消える。

- 登録した 3 つのソース（id 85〜87）と、その本文候補 364 件
- 新しく作った下書き 39 件
- 142 の失敗の記録

DB の写し `tech-english_dev_k_m05`（確かめに使ったもの）は、要らなければ `DROP DATABASE "tech-english_dev_k_m05" WITH (FORCE)` で消してよい。
