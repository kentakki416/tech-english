---
key: inanimate-subjects.allow-and-make
title: allow と make ── 物が主語の文は「〜で」「〜すると」と読む
summary: 技術文書は、オプション・変更・-ing のかたまりのような物・ことを主語にして、allow・let・enable（〜できるようにする）や make（〜にする・〜させる）で、人や物がどうなるかを言うことが多い。日本語にするときは、主語を「〜を使うと」「〜で」「〜すると」と読み替え、動詞の後ろの人・物を日本語の主語にすると、自然に読める。
kind: read
minutes: 10
status: published
examples:
  - id: dry-run-lets-you
    source: cli
    context_ja: コマンドのヘルプ
    en: "The `--dry-run` flag [[lets you see]] the changes without applying them."
    ja: "`--dry-run` フラグを付けると、変更を適用せずに、その中身を見られる。"
  - id: index-makes-faster
    source: pull_request
    context_ja: インデックスを足す PR の説明
    en: "The new index [[makes this query]] about ten times [[faster]]."
    ja: "新しいインデックスで、このクエリはおよそ 10 倍速くなる。"
  - id: images-make-load-slowly
    source: code_review
    context_ja: 画面の PR へのレビューのコメント
    en: "Large images [[make the page load]] slowly on mobile."
    ja: "画像が大きいと、モバイルではページの読み込みが遅くなる。"
  - id: compression-reduces
    source: changelog
    context_ja: リリースノートの「改善」の項目
    en: "[[Enabling compression reduces]] the size of most responses by about 70%."
    ja: "圧縮を有効にすると、たいていのレスポンスは 7 割ほど小さくなる。"
  - id: drain-this-allows
    source: docs
    context_ja: デプロイの仕組みの説明
    en: "The load balancer stops sending new requests to a server before it restarts. [[This allows you to deploy]] without downtime."
    ja: "ロードバランサーは、サーバーが再起動する前に、そのサーバーに新しいリクエストを送るのをやめる。こうしておくと、サービスを止めずにデプロイできる。"
figures:
  - id: dry-run-structure
    kind: sentence_diagram
    sentence: "The --dry-run flag lets you see the changes without applying them."
    segments:
      - { text: "The --dry-run flag", role: subject, label_ja: "主語（物）。「〜を付けると」と読む" }
      - { text: "lets", role: verb, label_ja: "〜できるようにする" }
      - { text: "you", role: object, label_ja: "誰が（日本語ではここを主語にする）" }
      - { text: "see the changes", role: complement, label_ja: "you がすること（変更の中身を見る）" }
      - { text: "without applying them", role: modifier, label_ja: "どのように（適用せずに）" }
    caption_ja: "英語の主語はフラグだが、変更を見るのは you。日本語では、フラグを「付けると」と条件にし、you がすることを「〜できる」で言う。you は訳さないことが多い。"
exercises:
  - key: cache-makes-dashboard-load
    type: choice
    source: pull_request
    context_ja: キャッシュを足す PR の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The new cache makes the dashboard load in under a second."
    choices:
      - "新しいキャッシュで、ダッシュボードは 1 秒ごとに読み込み直される"
      - "新しいキャッシュは、1 秒かからずに読み込めるダッシュボードを作る"
      - "新しいキャッシュで、ダッシュボードは 1 秒かからずに読み込まれる"
      - "ダッシュボードが 1 秒かからずに読み込まれると、新しいキャッシュができる"
    answer: 2
    hint_ja: "この節の「make + X + 形容詞・動詞の原形」の見出しと表を見直す。"
    explanation_ja: "make + the dashboard + load は「ダッシュボードを読み込ませる」。make の後ろの名詞に動詞の原形の load が続くので、この make は「作る」ではなく「〜させる」の意味。主語の新しいキャッシュを「〜で」にし、ダッシュボードを日本語の主語にすると「新しいキャッシュで、ダッシュボードは 1 秒かからずに読み込まれる」。「1 秒ごとに読み込み直される」は、in under a second（1 秒かからずに）を every second（1 秒ごとに）と読み違えたもの。「1 秒かからずに読み込めるダッシュボードを作る」は、make を「作る」と読み、load in under a second を the dashboard の説明と読んだもの。キャッシュが作るのはダッシュボードではなく、ダッシュボードの読み込みの速さ。「読み込まれると、新しいキャッシュができる」は、キャッシュとダッシュボードの、どちらがどちらを変えるかを逆にしたもの。"
    mistake_ja: "make を「作る」と覚えていて、キャッシュが、速く読み込めるダッシュボードを作ると読みやすい。make の後ろの名詞に動詞の原形（load）が続いたら、「その名詞に〜させる」。主語の物を「〜で」にして読む。"
  - key: option-lets-skip
    type: fill_blank
    source: cli
    context_ja: コマンドのオプションの説明
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。「このオプションを使うと、確認の問いかけを飛ばせる。」"
    sentence: "This option ____ (let) you skip the confirmation prompt."
    accepted: ["lets"]
    hint_ja: "この節の「できるようにする：allow・let・enable」の表を見直す。"
    explanation_ja: "「このオプションを使うと、〜できる」は、オプションを主語にした S lets you + 動詞の原形 で書く。主語の This option は 3 人称で 1 つなので、現在形の let に -s を付けて lets。let の後ろの you skip は、to の無い原形の skip なので、lets you skip の形になる。原形と同じ let のままの現在形は、主語が I・you・複数のときで、This option のような 3 人称の 1 つには使わない。過去形も let で、今できることを言う和文と合わない。"
    mistake_ja: "let は過去形も同じ形なので、-s を付け忘れやすい。主語が 3 人称の 1 つ（This option）の現在形なら lets。"
  - key: small-prs-makes-faster
    type: reorder
    source: code_review
    context_ja: 大きな PR へのレビューのコメント
    prompt_ja: "「変更を小さな PR に分けると、レビューが速く進む。」という意味になるように並べ替えてください。"
    tokens: ["into", "reviews", "Splitting", "PRs", "faster.", "makes", "small", "changes"]
    answers:
      - ["Splitting", "changes", "into", "small", "PRs", "makes", "reviews", "faster."]
    hint_ja: "この節の「-ing のかたまり・This が主語の文」の見出しと、「make + X + 形容詞・動詞の原形」の表を見直す。"
    explanation_ja: "和文の「〜を分けると」は、-ing のかたまり Splitting changes into small PRs（変更を小さな PR に分けること）を主語にして書く。動詞は makes で、make + reviews + faster で「レビューを速くする」。faster. は、make の後ろの名詞がどうなるかを言う形容詞で、文の終わり。small・changes・reviews の置き場所を入れ替えた並び（Splitting small changes into PRs ...、Splitting reviews into small PRs makes changes faster. など）も語からは組めるが、どれも「変更を小さな PR に分ける」と「レビューが速くなる」の文にならず、和文と合わない。"
    mistake_ja: "和文の「レビューが」につられて、reviews を文の頭に置きたくなる。文の頭に置ける大文字の語は Splitting だけ（PRs は略語の大文字）なので、-ing のかたまりを主語にし、makes の後ろに reviews と faster. を続ける。"
  - key: sdk-refresh-this-lets
    type: choice
    source: api_reference
    context_ja: SDK の認証の説明
    prompt_ja: "2 つめの文の意味として正しいものはどれですか。"
    sentence: "The SDK caches the access token and refreshes it a minute before it expires. This lets long-running jobs keep calling the API without signing in again."
    choices:
      - "こうしておくと、長く動くジョブは、サインインし直さずに API を呼び続けられる"
      - "長く動くジョブがサインインし直さずに API を呼び続けるので、SDK は前もってトークンを更新する"
      - "こうしておくと、長く動くジョブは、API を呼ぶたびにサインインし直す"
      - "こうしておくと、長く動くジョブは、トークンの期限が切れる 1 分前まで、サインインし直さずに API を呼べる"
    answer: 0
    hint_ja: "この節の「-ing のかたまり・This が主語の文」の見出しを見直す。"
    explanation_ja: "This は、前の文で言ったこと全体（SDK がトークンを持っておき、期限の 1 分前に更新すること。19-2）。This が lets の主語なので「こうしておくと」と読み、lets の後ろの long-running jobs を日本語の主語にする。keep calling は「呼び続ける」、without signing in again は「サインインし直さずに」。「呼び続けるので、SDK は前もってトークンを更新する」は、This lets を This is because（16-2）のように読み、どちらが理由かを逆にしたもの。This の後ろは、前の文から起きることを言っている。「API を呼ぶたびにサインインし直す」は、without を読み落としたもの。「期限が切れる 1 分前まで」は、前の文の a minute before it expires を、呼べる期限と読んだもの。SDK はその時にトークンを更新するので、ジョブは期限の後も呼び続けられる。"
    mistake_ja: "前の文の a minute before it expires が目に残り、ジョブが呼べるのは期限の 1 分前まで、と読みやすい。This は前の文の全体で、トークンを更新し続けることが、ジョブに呼び続けさせている。"
---

## 物が主語の文を、日本語の主語で言い直す

12-3 で、`This option allows users to sign in with SSO.` を「このオプションを使うと、ユーザーが SSO でサインインできる」と訳した。英語の技術文書は、このように **物・こと（オプション・フラグ・変更・エラー）を主語にして**、それが人や物に何をさせるかを言うことが多い。日本語で「このフラグは、あなたに〜させる」と言うことは少ないので、次のように読み替えると自然になる。

1. 主語の物・ことを、「〜を使うと」「〜を付けると」「〜で」「〜すると」と、条件や手段にする
2. 動詞の後ろの人・物（you・users・this query）を、日本語の主語にする。you は、読む人のことで、訳さないことが多い
3. 動詞を、「〜できる」「〜になる」「〜する」と言い換える

::figure{#dry-run-structure}

::example{#dry-run-lets-you}

直訳の「`--dry-run` フラグは、あなたが変更を見ることを許す」も意味は同じ。日本語では、フラグを付ける人の側から「〜を付けると、〜を見られる」と言う方が読みやすい。

## できるようにする：allow・let・enable

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `S allows X to` + 動詞 | S を使うと（S で）、X は〜できる（12-3） |
| `S enables X to` + 動詞 | 同じく、X は〜できる |
| `S lets X` + 動詞の原形 | 同じく、X は〜できる。let の後ろは to の無い原形 |

allow・enable は X の後ろに to を付け、let は付けない（`lets you see`）。どれも、S があることで X が〜できる、と読む。X が you なら、日本語では X を書かずに「〜できる」とだけ言うことが多い。

## make + X + 形容詞・動詞の原形

make の後ろの名詞に、形容詞か動詞の原形が続くときは、make は「作る」ではなく、「X を〜にする」「X に〜させる」。主語が物なら、「S で、X が〜になる」「S で・S があると（S のせいで）、X が〜する」と読むと自然なことが多い。

::example{#index-makes-faster}

make + this query + faster で「このクエリを速くする」。日本語では、インデックスを「〜で」にして、このクエリを主語にする。

::example{#images-make-load-slowly}

make + the page + load で「ページを読み込ませる」。主語の画像を「画像が大きいと」と条件にすると、何が起きるかが読みやすい。望まない結果を言う文は、「〜のせいで」と訳すこともある（`A typo in the config made the server crash.`：設定の打ち間違いのせいで、サーバーが落ちた）。

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `S makes X` + 形容詞 | S で、X が〜になる |
| `S makes X` + 動詞の原形 | S で・S があると（S のせいで）、X が〜する |

## -ing のかたまり・This が主語の文

13-1 で、`Running the full test suite takes about ten minutes on CI.` を「テストを全部動かすと、CI で 10 分ほどかかる」と訳した。主語が -ing のかたまり（〜すること）なら、「〜すると」と条件にして読むと自然なことが多い。

::example{#compression-reduces}

19-2 で、後ろに名詞の無い This が、前の文で言ったこと全体を指すのを読んだ。This が allow・let・make の主語で、前の文で言ったこと全体を指しているなら、「こうしておくと」「これで」と読むと自然。望まない結果を言う文なら、「このせいで」と読むと自然（`The retry has no delay. This makes the worker flood the API.`：やり直しに間が無く、このせいで、ワーカーが API にリクエストを送りすぎる）。前の文の名詞 1 つを指すこともあるので、19-2 のとおり入れて読んで決める。

::example{#drain-this-allows}

This は、前の文の全体（再起動の前に、そのサーバーに新しいリクエストを送るのをやめること）。こうしておくと、サービスを止めずにデプロイできる。

:::note{tone="pitfall"}
主語を「〜を使うと」と読み替えても、誰が何をするかは英文のまま。you は読む人のことだが、動詞の後ろに the script・users のように物や人が書いてあれば、その物・人が、後ろの動作をする側。`This setting lets the script overwrite existing files.` で、今あるファイルを上書きするのはスクリプトで、設定を変えた人ではない。言い換えた後に、日本語の主語が、動詞の後ろの人・物になっているかを確かめる。
:::
