---
key: lists-and-insertions.eg-ie-and-colons
title: e.g.・i.e. とコロン・セミコロン ── 後ろは例か、言い換えか
summary: e.g.（for example）の後ろは例で、ほかにもあることが多い。i.e.（that is）の後ろは前の言い換えで、前と同じものをはっきり言い直す。書き手が取り違えることもあるので、etc. や数の語でも確かめる。コロンの後ろは、前の文が予告したものや、前の文の中身で、一覧のことも、説明や理由のこともある。セミコロンは、つながりの強い 2 つの文をつなぐか、カンマを含む項目の並びを区切る。
kind: read
minutes: 12
status: draft
examples:
  - id: region-eg
    source: docs
    context_ja: 始め方の手引き
    en: "Choose a region close to your users [[(e.g., `eu-west` for users in Europe)]]."
    ja: "利用者に近いリージョンを選ぶ（たとえば、ヨーロッパの利用者なら `eu-west`）。"
  - id: lts-ie
    source: docs
    context_ja: 対応する版の説明
    en: "We support only LTS releases, [[i.e.,]] the even-numbered versions."
    ja: "対応するのは LTS の版だけ、つまり番号が偶数の版だけ。"
  - id: errors-colon-list
    source: api_reference
    context_ja: エンドポイントのエラーの説明
    en: "The endpoint returns [[three kinds of errors:]] validation errors, auth errors, and rate-limit errors."
    ja: "このエンドポイントが返すエラーは 3 種類。入力の検証のエラー・認証のエラー・回数の上限のエラー。"
  - id: build-failed-colon-reason
    source: chat
    context_ja: ビルドが落ちたことへの返事
    en: "The build failed for [[one reason:]] the lock file was out of date."
    ja: "ビルドが落ちた理由は 1 つ。ロックファイルが古かった。"
  - id: cache-optional-semicolon
    source: docs
    context_ja: キャッシュの設定の説明
    en: "The cache is [[optional; without it]], every request reads from the database."
    ja: "キャッシュは無くてもよい。無ければ、どのリクエストもデータベースから読む。"
  - id: job-steps-semicolons
    source: docs
    context_ja: データを移すジョブの説明
    en: "The job has three steps: export, which reads the tables[[; transform,]] which removes duplicate rows[[; and load,]] which writes the rows to the warehouse."
    ja: "ジョブの手順は 3 つ。表を読む export、重なった行を消す transform、行を倉庫に書く load。"
exercises:
  - key: retention-eg
    type: choice
    source: docs
    context_ja: データを残す長さの設定の説明
    prompt_ja: "テストのプロジェクトで `retention` を 3 日にすることについて、この文から言えるものはどれですか。"
    sentence: "For test projects, set `retention` to a short value (e.g., 7 days)."
    choices:
      - "7 日は決まった値なので、3 日にはできない"
      - "7 日は短い値の下限なので、3 日では短すぎる"
      - "7 日は短い値の例なので、3 日にしてもよい"
      - "7 日は短い値の上限なので、3 日にしなければならない"
    answer: 2
    hint_ja: "「e.g. は例、i.e. は言い換え」の表で、e.g. の行を見直す。"
    explanation_ja: "e.g. は for example（たとえば）で、かっこの中の 7 days は、短い値の例の 1 つ。この文が決めているのは short value（短い値）にすることで、3 日も短い値なので、この文と合う。「決まった値」は、e.g. を i.e.（つまり）と読み、7 日を短い値の言い直しと読んだもの。「下限」「上限」は、例の 7 日を境の値と読んだもの。この文の e.g. の後ろの 7 days は例で、上限や下限とは書いていない。"
    mistake_ja: "かっこの中の 7 days を、その値にしなければならないと読みやすい。e.g. は「たとえば」で、後ろは例。この文が求めているのは、短い値にすること。"
  - key: idempotent-ie
    type: fill_blank
    source: code_comment
    context_ja: ジョブの関数の説明のコメント
    prompt_ja: "「このジョブは冪等、つまり 2 回動かしても、1 回動かしたときと結果が同じだ。」という意味になるように、空所に入る語を入れてください（略語でもよい）。"
    sentence: "This job is idempotent, ____, running it twice has the same result as running it once."
    accepted: ["i.e.", "ie", "that is", "in other words"]
    hint_ja: "「e.g. は例、i.e. は言い換え」の表で、前の言い換えを言う語を見直す。"
    explanation_ja: "空所の後ろの running it twice has the same result as running it once（2 回動かしても、1 回と結果が同じ）は、前の idempotent（冪等）の意味を言い直したもの。言い換えを言うのは i.e.（that is・in other words）。e.g. を入れると「たとえば」になり、後ろが冪等の例の 1 つ、と読める。ここは語の意味の説明なので、i.e. が合う。"
    mistake_ja: "和文の「つまり」を so と読みやすい。so は「だから」で、後ろは前から起きる結果。後ろが前の語の意味の言い直しなら、i.e.・that is を使う。"
  - key: one-required-colon
    type: choice
    source: docs
    context_ja: 設定ファイルの説明
    prompt_ja: "この文から言えるものはどれですか。"
    sentence: "Only one setting is required: `api_key`. Every other setting has a default value."
    choices:
      - "api_key は、設定が要る項目の例の 1 つで、ほかにも設定が要る項目がある"
      - "api_key を設定すると、ほかの設定の既定の値が決まる"
      - "api_key にも既定の値があるので、どの設定も書かなくてよい"
      - "設定が要るのは api_key だけで、ほかの設定は書かなくても既定の値になる"
    answer: 3
    hint_ja: "「コロンの後ろは、前が予告したものの中身」の見出しを見直し、コロンの前の語が、後ろにいくつのものを予告しているかを見る。"
    explanation_ja: "コロンの前の Only one setting is required（要る設定は 1 つだけ）が予告した 1 つが、コロンの後ろの api_key。次の文の Every other setting has a default value は、ほかの設定には既定の値がある、つまり書かなくてよい。「例の 1 つ」は、コロンの後ろを e.g. の後ろのように例と読んだもの。前の Only one が、要る設定は 1 つと言っている。「ほかの設定の既定の値が決まる」は、2 つの文を原因と結果と読んだもの。「api_key にも既定の値がある」は、Every other（ほかの全部）の other を読み落としたもの。"
    mistake_ja: "コロンの後ろを、例の並びの始まりと読みやすい。コロンの前の Only one setting が 1 つと予告していて、後ろの api_key がその中身の全部。"
  - key: approvers-semicolons
    type: choice
    source: docs
    context_ja: リリースの承認の決まり
    prompt_ja: "チェックリストへの署名も要るのは、誰ですか。"
    sentence: "Three roles can approve a release: the on-call engineer; the team lead, who must also sign the checklist; and any admin."
    choices:
      - "3 つの役割の全員"
      - "チームのリーダーだけ"
      - "当番のエンジニアとチームのリーダー"
      - "チームのリーダーと管理者"
    answer: 1
    hint_ja: "「セミコロンは、2 つの文をつなぐか、項目を区切る」の見出しの後ろの、項目の区切りにセミコロンを使う例文を見直し、セミコロンで区切った項目を 1 つずつ書き出す。"
    explanation_ja: "コロンの後ろの並びは、セミコロンで 3 つの項目に区切られている（the on-call engineer ／ the team lead, who must also sign the checklist ／ any admin）。who must also sign the checklist は、チームのリーダーの項目の中のカンマの後ろにあり、the team lead にだけ付く付け足し（10-3）。署名も要るのはチームのリーダーだけ。「全員」は、who の付け足しを、3 つの役割の全部に掛けたもの。「当番のエンジニアとチームのリーダー」は、the on-call engineer の後ろのセミコロンを項目の区切りと読まず、当番のエンジニアまで who に含めたもの。「チームのリーダーと管理者」は、who の付け足しを、後ろの and any admin にも掛けたもの。"
    mistake_ja: "who must also sign the checklist を、並んだ役割の全部に掛けて読みやすい。セミコロンで区切った項目ごとに分けると、who の付け足しは、同じ項目の the team lead にだけ付く。"
  - key: verbose-level-eg
    type: reorder
    source: docs
    context_ja: ログの設定の注意
    prompt_ja: "「本番では、ログのレベルを細かい値（たとえば debug）にしないでください。」という意味になるように並べ替えてください。"
    tokens: ["to", "Do", "(e.g.,", "level", "a", "in", "set", "verbose", "value", "not", "the", "debug)", "log", "production."]
    answers:
      - ["Do", "not", "set", "the", "log", "level", "to", "a", "verbose", "value", "(e.g.,", "debug)", "in", "production."]
    hint_ja: "「e.g. は例、i.e. は言い換え」の見出しの後ろの、最初の例文を見直す。かっこの e.g. は、何の例かを言う語のすぐ後ろに置く。"
    explanation_ja: "命令の Do not set（設定しない）の後ろに、何を の the log level と、どの値に の to a verbose value（細かい値に）を続ける。かっこの (e.g., debug) は、a verbose value の例なので、そのすぐ後ろに置く。どこで の in production で終わる。ピリオドの付いた production. が文の終わり。"
    mistake_ja: "かっこの (e.g., debug) を、the log level のすぐ後ろに置きやすい。和文の「細かい値（たとえば debug）」のとおり、debug は細かい値の例なので、a verbose value のすぐ後ろに置く。"
---

## e.g. は例、i.e. は言い換え

e.g. と i.e. は、どちらもラテン語の語句を略した形で、かっこの中や、カンマの後ろに置くことが多い。

| 書かれている形 | 元の意味 | 後ろにあるもの |
| --- | --- | --- |
| `e.g.` | for example（たとえば） | 例。ほかにもあることが多い |
| `i.e.` | that is（つまり・すなわち） | 前の言い換え。前と同じものを、はっきり言い直す |
| `for example`・`for instance`・`such as`（19-3）・`including` | たとえば・〜のような・〜を含めて | 例。ほかにもあることが多い |
| `that is`・`in other words`・`namely` | つまり・言い換えると | 前の言い換え |

後ろにカンマを付けるか（`e.g.,`）、付けないか（`e.g.`）は、書き手や文書で違う。e.g.・i.e. を使わず、for example・that is と書くドキュメントもある。

::example{#region-eg}

eu-west は、近いリージョンの例の 1 つ。ヨーロッパの利用者には eu-west を、ほかの地域の利用者には、その地域に近いリージョンを選ぶ。

::example{#lts-ie}

i.e. の後ろの the even-numbered versions（番号が偶数の版）は、LTS の版の言い換え。対応するのは偶数の版で、奇数の版には対応しない。

## 取り違えもあるので、手がかりで確かめる

e.g. と i.e. は、書き手が取り違えて書くこともある。後ろが全部か一部かで読みが変わる所（対応する版・消えるデータ・使える値）は、ほかの手がかりでも確かめる。次の手がかりがあれば、右の読みのことが多い。

| 手がかり | 読み方 |
| --- | --- |
| 後ろの並びの終わりに `etc.`・`and so on` | 例の一部（ほかにもある） |
| 前に数の語（two regions）があり、その数だけ並ぶ | 全部を言い直している |
| 後ろが並びではなく、1 つの説明（safe to retry） | 前の語の意味の言い直し |

:::note{tone="pitfall"}
`(i.e., PNG, JPEG, etc.)` のように、i.e. の後ろの並びが etc. で終わっていたら、書き手は例のつもりで書いた、と読むことが多い。全部が大事な所（アップロードできる形式の全部など）は、一覧の表やほかの説明で確かめる。
:::

## コロンの後ろは、前が予告したものの中身

コロン（:）の前は、ふつう文として言い切れる形で、後ろに何が来るかを予告する語（three kinds of errors・one reason・the following）があることが多い。後ろはその中身で、一覧のことも、説明や理由のこともある。予告する語が無いときも、後ろは前の文の説明や中身のことが多い。

::example{#errors-colon-list}

three kinds of errors が予告した 3 つが、コロンの後ろに並ぶ。数の three と、並んだ 3 つが合う。

::example{#build-failed-colon-reason}

コロンの後ろは一覧ではなく、one reason の中身の 1 つの文。ロックファイルが古かったことが、落ちた理由。コロンの後ろを大文字で始めるか、小文字で始めるかも、書き手で違う。

| コロンがあるが、文を区切っていない形 | 読み方 |
| --- | --- |
| `Note:`・`Default: 30` | 見出しや札の後ろに、その中身 |
| `12:30` | 時刻 |
| `localhost:3000` | ホストとポート |
| `timeout: 30`（設定ファイル） | キーと値 |

## セミコロンは、2 つの文をつなぐか、項目を区切る

::example{#cache-optional-semicolon}

セミコロン（;）の前後は、どちらも文（The cache is optional と every request reads ...）。ピリオドで分けてもよい 2 つの文を、つながりが強いので 1 つにしている。後ろは、前の文の説明・結果・対比のことが多い。17-1 の `; however,` や、15-3 の `; otherwise,` も、この形。

::example{#job-steps-semicolons}

項目の中にカンマがある並びは、項目の区切りにセミコロンを使うことがある。この文の項目は、export, which reads the tables のように、which の付け足し（10-3）でカンマを含む。カンマで区切ると、項目の区切りと付け足しのカンマが混ざるので、区切りをセミコロンにしている。

:::note{tone="pitfall"}
セミコロンがあっても、前後が文とは限らない。コロンの後ろの並びの中のセミコロンは、項目の区切りのことが多い。セミコロンの前後に、それぞれ主語と動詞があるかで見分ける。
:::
