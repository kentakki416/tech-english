---
key: present-simple-specs.practice
title: 練習：when / if の中は、これからのことでも現在形
summary: 仕様の文は「〜したら、〜する」の形が多い。when / if / until / before / after / once で始まるかたまりの中は、これから起きることでも、ふつうは will を使わず現在形で書く。
kind: practice
minutes: 10
status: published
examples:
  - id: dialog-closes
    source: docs
    context_ja: 画面の動きの説明
    en: "When the user [[clicks]] Cancel, the dialog [[closes]] without saving."
    ja: "ユーザーが Cancel を押すと、ダイアログは保存せずに閉じる。"
  - id: throws-if-missing
    source: api_reference
    en: "If the file [[does not exist]], the method [[throws]] an error."
    ja: "ファイルが無ければ、そのメソッドはエラーを投げる。"
  - id: poll-until-finished
    source: code_comment
    code: "// Keep polling until the job finishes.\nwhile (!(await isJobFinished(jobId))) await sleep(1000);"
    en: "Keep polling until the job [[finishes]]."
    ja: "ジョブが終わるまで、問い合わせを続ける。"
  - id: waits-before-retry
    source: docs
    en: "The worker [[waits]] five seconds before it [[retries]] the request."
    ja: "ワーカーは、リクエストをやり直す前に 5 秒待つ。"
  - id: once-merged
    source: pull_request
    context_ja: PR の説明
    en: "Once this PR [[is]] merged, the old endpoint [[will stop]] working."
    ja: "この PR がマージされたら、古いエンドポイントは動かなくなる。"
exercises:
  - key: when-upload-finishes
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "When the upload ____, the progress bar disappears."
    choices: ["will finish", "finishes", "finished", "finish"]
    answer: 1
    hint_ja: "空所は `When` で始まるかたまりの中にある。「時・条件のかたまりの中では、ふつうは will を使わない」と本体の `disappears` の時制を合わせて考え、主語の `the upload` に合う形を選ぶ。"
    explanation_ja: "When で始まる「〜したとき」のかたまりの中は、これから起きることでも現在形で書く。主語 the upload は 1 つなので finishes。will finish は、この when のかたまりの中では使わない。finished は過去のことで、本体の disappears（現在形）と合わない。finish は -s が足りない。"
    mistake_ja: "アップロードが終わるのは「これから」なので will finish を選びやすい。時や条件を表すかたまりの中では、ふつうは will を使わない。"
  - key: if-token-invalid
    type: choice
    source: api_reference
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "If the token ____ invalid, the server returns 401."
    choices: ["will be", "was", "be", "is"]
    answer: 3
    hint_ja: "`If` で始まるかたまりの中の時制を、「時・条件のかたまりの中では、ふつうは will を使わない」で確かめる。本体の `returns` が「いつもそうなる」仕様の形であることも手がかりになる。"
    explanation_ja: "If（もし〜なら）のかたまりの中は現在形。本体の returns も現在形で、「トークンが無効なら、いつも 401 を返す」という仕様の文になる。will be だと「このあと無効になる見込みなら」という別の意味になり、「無効なら 401 を返す」という仕様の文にならない。was は過去で、本体の現在形と合わない。be は時制を持たない形。"
    mistake_ja: "「無効になるだろう」と考えて will be にしやすい。仕様の「もし〜なら、〜する」は、両側とも現在形で書くのが基本。"
  - key: until-installation-completes
    type: fill_blank
    source: docs
    context_ja: インストールの手順
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Do not close the window until the installation ____ (complete)."
    accepted: ["completes"]
    hint_ja: "空所が `until` で始まるかたまりの中にあることに目を付け、「時・条件のかたまりの中では、ふつうは will を使わない」を見直す。「1 語」の指定と、主語の `the installation` が 1 つか複数かも確かめる。"
    explanation_ja: "until（〜するまで）のかたまりの中なので、インストールが終わるのはこれからでも現在形。主語 the installation は 1 つなので completes。"
    mistake_ja: "「終わるまで」を未来と考えて will complete にしやすいが、until のかたまりの中では、ふつうは will を使わない。1 語という指定にも合わない。"
  - key: when-server-responds
    type: reorder
    source: api_reference
    prompt_ja: "「サーバーが応答したら、クライアントは接続を閉じる。」という意味になるように並べ替えてください。"
    tokens: ["closes", "the", "server", "connection", "When", "client", "the", "responds,", "the"]
    answers:
      - ["When", "the", "server", "responds,", "the", "client", "closes", "the", "connection"]
    hint_ja: "「仕様の文の型：When X, Y.」の例文と同じ形に組む。日本語の「サーバー」と「クライアント」がそれぞれどちらのかたまりの主語かを先に決め、カンマの付いた語でかたまりを区切る。"
    explanation_ja: "When the server responds,（サーバーが応答したら）が条件のかたまりで、カンマの後ろが本体の the client closes the connection（クライアントが接続を閉じる）。どちらも現在形で、くり返し起きる決まった動きを表す。"
    mistake_ja: "server と client を入れ替えると、「クライアントが応答したら、サーバーが接続を閉じる」という別の意味になる。カンマの付いた responds, が、条件のかたまりの終わりのしるし。"
  - key: cache-cleared-when
    type: choice
    source: docs
    prompt_ja: "この文から分かる、キャッシュが消されるときとして正しいものはどれですか。"
    sentence: "The cache is cleared when the user signs out."
    choices:
      - "ユーザーがサインアウトするたびに消される"
      - "ユーザーがサインアウトした後、次にサインインしたときに消される"
      - "次にユーザーがサインアウトする 1 回だけ消される"
      - "ユーザーがサインアウトする前に消される"
    answer: 0
    hint_ja: "`is cleared` と `signs out` の時制を先に確かめる。そのうえで「仕様の文の型：When X, Y.」で、when のかたまりと本体が両方とも現在形のときの意味を見直す。"
    explanation_ja: "is cleared も signs out も現在形なので、「サインアウトすると、いつもキャッシュが消される」という決まった動き。だから「サインアウトするたびに」。次のサインインの話も、サインアウトの前の話も書かれていない。次の 1 回だけのことを言うなら、本体を will be cleared のように書くことが多い。"
    mistake_ja: "when を「〜した後のいつか」とあいまいに読むと、「次にサインインしたときに消される」のように取りやすい。when のかたまりと本体が両方とも現在形なら、「〜すると、いつもそうなる」と読む。"
---

## 仕様の文の型：When X, Y.

`When the user clicks Cancel, the dialog closes.` は、起きるのは「これから」でも、when の中も本体も現在形。仕様は「そうなったら、いつもそうなる」という決まりなので、本体も現在形になる。

::example{#dialog-closes}

::example{#throws-if-missing}

## 時・条件のかたまりの中では、ふつうは will を使わない

次の語で始まるかたまりの中は、未来のことでも現在形で書く。

| 語 | 意味 | 例 |
| --- | --- | --- |
| `when` | 〜したとき | `when the page loads` |
| `if` | もし〜なら | `if the file is missing` |
| `until` | 〜するまで | `until the server responds` |
| `before` / `after` | 〜の前に / 後に | `before it retries the request` |
| `once` | いったん〜したら | `once the build passes` |

::example{#poll-until-finished}

::example{#waits-before-retry}

本体の側は、いつも起きる仕様なら現在形、これから 1 回だけ起きることなら will も使う。

::example{#once-merged}

`Once this PR is merged`（この PR がマージされたら）の中は現在形の `is` で、本体の「古いエンドポイントが動かなくなる」はこれから 1 回だけ起きることなので `will stop`。

:::note{tone="pitfall"}
`I don't know when the build will finish.`（ビルドがいつ終わるか分からない）のように、when が「いつ〜するか」という意味で文の目的語になっているときは、will を使う。if が「〜かどうか」という意味で目的語になっているときも同じで、`I'm not sure if this change will break the build.`（この変更でビルドが壊れるかどうか分からない）のように will を使う。この節の決まりが当てはまるのは、「〜したとき」「もし〜なら」「〜するまで」のように時や条件を表すかたまり。

条件の if の中でも、本体の動作の結果として後で起きることを言うときは、will を使うことがある（現在形でも書ける）。`We can add the index now if it will make the nightly report faster.`（夜間のレポートが速くなるのなら、今インデックスを足してよい）の will make the nightly report faster（夜間のレポートを速くする）は、インデックスを足した結果として、後で起きること。
:::
