---
key: progressive-and-future.will-and-going-to
title: will と be going to ── これからのこと
summary: will と be going to は、これからのことを言うことが多く、読むときはどちらも「これから〜する・〜なる」と読んでよいことが多い。will は意志・予測や、その条件ならそうなる、という仕様の動きも言い、won't は今のこと（何度やっても〜しない）にも使う。リリースノートの予告は、時の語（in v4・in a future release）を手がかりに、いつから変わるかを読む。is going to の後ろが名詞なら go の進行形で、これからの時の語が無ければ「今、〜へ行っている」。is about to は「まもなく〜する」で、まだしていない。
kind: read
minutes: 10
status: published
examples:
  - id: going-to-break-clients
    source: code_review
    context_ja: PR のレビューのコメント
    en: "This change [[is going to break]] older clients that still send the `v1` header."
    ja: "この変更を入れると、まだ v1 のヘッダーを送ってくる古いクライアントが動かなくなる。"
  - id: will-fail-without-key
    source: changelog
    context_ja: v3.4 のリリースノートの予告
    en: "Starting in v4, requests without an API key [[will fail]] with a 401 error."
    ja: "v4 から、API キーの無いリクエストは 401 エラーで失敗するようになる。"
  - id: not-going-to-backport
    source: issue
    context_ja: 不具合の報告への返事
    en: "We [[are not going to]] backport this fix to v2. Please upgrade to v3."
    ja: "この修正を v2 にバックポートする予定はありません。v3 に上げてください。"
  - id: traffic-going-to-canary
    source: chat
    context_ja: リリースの作業中のチャット
    en: "About 10% of the traffic [[is going to]] the canary now."
    ja: "今は、トラフィックの 10% ほどが、カナリア（新しい版を先に出したサーバー）へ流れている。"
  - id: about-to-delete-branches
    source: cli
    context_ja: ブランチを消すコマンドの確認
    en: "You [[are about to]] delete 3 branches. This cannot be undone. Continue? [y/N]"
    ja: "これから 3 つのブランチを消そうとしています。元に戻せません。続けますか。[y/N]"
figures:
  - id: going-to-structure
    kind: sentence_diagram
    sentence: "This change is going to break older clients."
    segments:
      - { text: "This change", role: subject, label_ja: "主語" }
      - { text: "is going to", role: auxiliary, label_ja: "これから（be going to）" }
      - { text: "break", role: base_verb, label_ja: "動詞の原形" }
      - { text: "older clients", role: object, label_ja: "何を" }
    caption_ja: "この is going to の後ろは動詞の原形の break で、これからのこと。is があっても、今壊している途中ではない。"
exercises:
  - key: traffic-half-going-to
    type: choice
    source: chat
    context_ja: リリースの作業中のチャット
    prompt_ja: "この 2 つの文の意味として正しいものはどれですか。"
    sentence: "Half of the traffic is going to the new version now. We are going to move the rest tomorrow morning."
    choices:
      - "今はまだ新しい版へ流れておらず、明日の朝に半分を移す予定だ"
      - "今は半分が新しい版へ流れていて、残りは明日の朝に移す予定だ"
      - "今は半分が新しい版へ流れていて、残りも今移している途中だ"
      - "今は半分が新しい版へ流れていて、残りを明日の朝に移すかは、まだ決まっていない"
    answer: 1
    hint_ja: "この節の「going to の後ろを見る」の表を見直す。"
    explanation_ja: "1 つめの文の is going to の後ろは、名詞の the new version。これは go（行く）の進行形で、now（今）が付いているので、今、半分のトラフィックが新しい版へ流れている。2 つめの文の are going to の後ろは、動詞の原形の move で、これからのこと。残りは明日の朝に移す。「今はまだ新しい版へ流れておらず」は、1 つめの文の is going to を、後ろの名詞を見ずに「これから」と読んだもの。「残りも今移している途中」は、2 つめの文の are going to move を、are + -ing の形から今の途中と読んだもの。「まだ決まっていない」は、are going to を、するかどうか分からない言い方と読んだもの。are going to move は、明日の朝に移すことを、これからすることとして書いている。"
    mistake_ja: "going to を見ると、どちらも「これから」と読みやすい。1 つめの文の going to の後ろは名詞の the new version で、now の付いた go の進行形。今、新しい版へ流れている。2 つめの文の後ろは動詞の原形の move で、これからのこと。"
  - key: client-will-refresh-token
    type: choice
    source: api_reference
    context_ja: SDK のクライアントの説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "If the access token has expired, the client will refresh it before it sends the request."
    choices:
      - "アクセストークンの期限が切れていれば、クライアントは、そのたびに、リクエストを送る前に新しくする"
      - "次の版から、アクセストークンの期限が切れていれば、クライアントが新しくするようになる"
      - "アクセストークンの期限が切れていれば、クライアントが新しくすることも、しないこともある"
      - "アクセストークンは、クライアントがリクエストを送る前に、これから 1 回だけ新しくされる"
    answer: 0
    hint_ja: "この節の「気をつけること」を見直す。"
    explanation_ja: "if のかたまり（期限が切れていれば）はトークンの状態で、後ろの will refresh は、その条件ならそうなる、という仕様の will。現在形の refreshes とほぼ同じ意味で、期限が切れていれば、そのたびに、送る前に新しくする。has expired は「期限が切れた（今は切れている）」（20-1）。「次の版から…ようになる」は、仕様の will を、リリースノートの予告と読んだもの。この文には、in v4・starting in v4 のような、いつから変わるかを言う語が無い。「新しくすることも、しないこともある」は、will を may（5-3）のように弱く読んだもの。「これから 1 回だけ」は、will を、これから 1 回だけ起きることと読んだもの。if のかたまりは、その条件になったときのことを言っている。"
    mistake_ja: "will を見ると、次の版から変わる予告と読みやすい。if のかたまりが状態（期限が切れていれば）なら、後ろの will は、その条件ならそうなる、という仕様のことが多い。この文には、いつから変わるかを言う時の語が無い。"
  - key: xml-removed-future-release
    type: choice
    source: cli
    context_ja: コマンドのヘルプ
    prompt_ja: "この文から分かることとして正しいものはどれですか。"
    sentence: "The `--format=xml` option is deprecated and will be removed in a future release."
    choices:
      - "--format=xml は、次の版で消される"
      - "--format=xml は、もう使えなくなっていて、これからの版で消される"
      - "--format=xml は、今はまだ使えるが、これからのどこかの版で消される"
      - "--format=xml は、今の版で消されている途中だ"
    answer: 2
    hint_ja: "この節の「いつから変わるかを、時の語で読む」の表を見直す。"
    explanation_ja: "is deprecated は「非推奨になっている」という今の状態（6-1）で、ふつうは、まだ使えるが、使うのを勧めない、という意味。will be removed は「これから消される」で、いつかは in a future release（これからの版のどれか）。どの版かは書いていない。「次の版で消される」は、in a future release を、次の版（in the next release）と読んだもの。「もう使えなくなっていて」は、is deprecated を、もう消されたことと読んだもの。消されるのはこれから（will be removed）。「今の版で消されている途中」は、will be removed を、is being removed（21-1）と読んだもの。"
    mistake_ja: "a future release を「次の版」と読みやすい。future は「これからの」で、どの版かは、この文には書かれていない。どの版で消えるかは、in v5 のように版の名前が書かれたお知らせで確かめる。"
  - key: repository-about-to-be-archived
    type: reorder
    source: cli
    context_ja: リポジトリの設定のコマンドの確認
    prompt_ja: "「このリポジトリは、まもなくアーカイブされます。」という意味になるように並べ替えてください。"
    tokens: ["be", "This", "about", "archived.", "is", "to", "repository"]
    answers:
      - ["This", "repository", "is", "about", "to", "be", "archived."]
    hint_ja: "この節の「まもなく：is about to」の見出しの段落を見直す。"
    explanation_ja: "主語は This repository（このリポジトリ）。is about to（まもなく〜する）の後ろは動詞の原形で、リポジトリはアーカイブされる側なので、受け身の be archived（6 章）を続ける。is about to の to の後ろは動詞の原形なので、is ではなく be。まもなくなので、まだアーカイブされていない。"
    mistake_ja: "「アーカイブされます」から、is を archived. のすぐ前に置きたくなる。is は about to の前に置き、to の後ろに原形の be を続けて、される側の be archived にする。"
---

## will と be going to は「これから」

6-2 で `will be removed`（これから削除される）を、5-4 で警告の will（このまま進めば確実にそうなる）を読んだ。will + 動詞の原形 は、これから起きること・そうなることを言い、「〜するつもり」という意志（`I'll fix it.`）や、「〜だろう」という予測（`This will take a while.`）にもなる。**be going to + 動詞の原形**（am / is / are going to）も、これからのこと。

::figure{#going-to-structure}

::example{#going-to-break-clients}

レビューの指摘で、この変更を入れたら起きることを、今のコードを見て言っている。is going to は is + -ing の形をしているが、今壊している途中ではない。入れる前に見直してほしい、という指摘として読めることが多い。

| 書かれている形 | 読み方 |
| --- | --- |
| `will` + 動詞の原形 | これから〜する・〜なる（意志・予測にも） |
| `is going to` + 動詞の原形 | これから〜する・〜なる |
| `will not`（`won't`）/ `is not going to` | これから〜しない（`won't` は今のことにも。下の段落） |
| `is about to` + 動詞の原形 | まもなく〜する（まだしていない） |
| `'ll` | will の短い形（`We'll`・`It'll`） |

`won't` は、今のことにも使う。`The app won't start.` は「（何度やっても）アプリが起動しない」で、これからの話ではない。不具合の報告やチャットで多い形。

will と be going to は、「その場で決めたことは will、前から決めていたことは be going to」のように分けて習うことがある。技術文書を読むときは、この違いで意味が大きく変わることは少ない。どちらも「これから」と読み、いつのことかは時の語で、どれだけ確かかは probably（たぶん）・may（5-3）のような語で読む。

## いつから変わるかを、時の語で読む

::example{#will-fail-without-key}

Starting in v4 は「v4 から」。予告なので、v4 より前の今の版では、API キーの無いリクエストもまだ通る、と読める。リリースノートの予告は、**今どうか** と **いつから変わるか** を分けて読む。

| 時の語 | 読み方 |
| --- | --- |
| `in v4` / `starting in v4` | v4 で / v4 から |
| `on June 1` / `after June 30` | 6 月 1 日に / 6 月 30 日の後に |
| `in two weeks` | 2 週間後に（7-1） |
| `in a future release` | これからの版のどれかで（どの版かは書いていない） |

::example{#not-going-to-backport}

are not going to は「これから〜しない」。v2 にこの修正を入れる予定は無い、と言っている。だから 2 つめの文が、v3 に上げるように言っている。backport は、新しい版の修正を、古い版にも入れること。

## going to の後ろを見る

::example{#traffic-going-to-canary}

ここの is going to の後ろは、動詞の原形ではなく、名詞の the canary。これは go（行く）の進行形で、「〜へ行っている」。now が付いているので、トラフィックは今もうカナリアへ流れている。go の進行形も、`Traffic is going to the new region next week.` のように、これからの時の語が付けば予定のことがある（21-3）。

| 書かれている形 | 読み方 |
| --- | --- |
| `is going to` + 動詞の原形（`is going to move`） | これから〜する |
| `is going to` + 名詞（`is going to the canary`） | 今、〜へ行っている（go の進行形。これからの時の語が付けば予定のことも。21-3） |

## まもなく：is about to

::example{#about-to-delete-branches}

is about to + 動詞の原形 は「まもなく〜する・〜しようとしている」。まだ消していない。続けるかを聞いているので、消すものが合っているかを、ここで確かめる（5-4 の警告の will と同じく、確かめる前に読む）。

:::note{tone="pitfall"}
3-4 で、仕様の文の本体は現在形で書く、と読んだ。実際のドキュメントは、同じ仕様を will でも書く。`If the config file is missing, the CLI will create one with the default values.` の will は、次の版の予告ではなく、その条件ならそうなる、という動き。現在形の `creates` とほぼ同じ意味で読む。if のかたまりが状態（設定ファイルが無ければ）なら、後ろの will は仕様のことが多い。in v4・starting in v4 のような、いつから変わるかを言う語は、予告の手がかりになる。
:::
