---
key: noun-clauses.whether-and-if
title: whether と if ── 「〜かどうか」のかたまり
summary: whether + 文 は「〜かどうか」で、1 つの名詞として動詞の「何を」や、前置詞の後ろ、文の主語になる。check / see / know / not sure の後ろの if も「〜かどうか」で、条件の if（〜なら）とは、if の前が「確かめる・分かる・たずねる」の語か、言い切った動作かで見分ける。whether A or B は「A か B か」。
kind: read
minutes: 9
status: published
examples:
  - id: check-whether-running
    source: docs
    context_ja: コンテナの確かめ方
    en: "Run `docker ps` to check [[whether the container is running]]."
    ja: "`docker ps` を実行して、コンテナが動いているかどうかを確かめる。"
  - id: format-whether-or
    source: cli
    context_ja: コマンドのヘルプ
    en: "The `--format` option controls [[whether the output is JSON or plain text]]."
    ja: "`--format` オプションは、出力を JSON にするかプレーンテキストにするかを決める。"
  - id: see-if-still-happens
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Could you run it again and see [[if the error still happens]]?"
    ja: "もう一度動かして、エラーがまだ起きるかどうか見てもらえますか。"
  - id: whether-retried-depends
    source: api_reference
    context_ja: クライアントのやり直しの説明
    en: "[[Whether a request is retried]] depends on its status code."
    ja: "リクエストがやり直されるかどうかは、そのステータスコードによる。"
  - id: regardless-of-whether
    source: api_reference
    context_ja: パスワードの再設定のエンドポイント
    en: "The response is the same [[regardless of whether the email address is registered]]."
    ja: "メールアドレスが登録されているかどうかに関係なく、応答は同じになる。"
figures:
  - id: whether-subject-structure
    kind: sentence_diagram
    sentence: "Whether a request is retried depends on its status code."
    segments:
      - { text: "Whether a request is retried", role: subject, label_ja: "主語（やり直されるかどうか）" }
      - { text: "depends on", role: verb, label_ja: "本体の動詞（〜による）" }
      - { text: "its status code", role: object, label_ja: "何に（ステータスコード）" }
    caption_ja: "Whether から retried までが 1 つのかたまりで、文の主語。かたまりの中の is retried は本体の動詞ではなく、本体の動詞はその後ろの depends on。"
exercises:
  - key: check-if-cache-enabled
    type: choice
    source: docs
    context_ja: ベンチマークの手順
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Check if the cache is enabled before you run the benchmark."
    choices:
      - "キャッシュが有効なときだけ、ベンチマークを動かす前に確かめる"
      - "ベンチマークを動かす前に、キャッシュを有効にしておく"
      - "キャッシュが有効かどうかは、ベンチマークを動かすと分かる"
      - "ベンチマークを動かす前に、キャッシュが有効かどうかを確かめる"
    answer: 3
    hint_ja: "「動詞の後ろの if も『〜かどうか』」の表で、if のすぐ前の Check が、確かめる語か、言い切った動作かを確かめる。"
    explanation_ja: "if のすぐ前の Check（確かめる）は「何を」を取る語で、if the cache is enabled が確かめる中身の「キャッシュが有効かどうか」。if のかたまりを外すと Check before you run the benchmark. が残り、Check の「何を」が無くなることからも分かる。確かめるのは、ベンチマークを動かす前。「有効なときだけ…確かめる」は、if の前が確かめる語の Check であることを読み落とし、if を条件（〜なら。15 章）と読んだもの。「有効にしておく」は、Check if を Make sure（そうなっているようにする。4-2）と読んだもの。Check if は確かめることで、有効にすることまでは言っていない。「ベンチマークを動かすと分かる」は、before you run（動かす前に）を読み落とし、確かめる時を後ろにずらしたもの。"
    mistake_ja: "if を見ると「もし〜なら」と読み、キャッシュが有効なときの手順と思いやすい。check・see・know のような「確かめる・分かる」の語のすぐ後ろの if は、その中身を言う「〜かどうか」。"
  - key: page-regardless-whether
    type: fill_blank
    source: docs
    context_ja: 公開の設定の説明
    prompt_ja: "「ユーザーがログインしているかどうかに関係なく、このページは表示される。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "This page is shown regardless of ____ the user is logged in."
    accepted: ["whether"]
    hint_ja: "「文の頭と前置詞の後ろの『〜かどうか』」で、of のような前置詞の後ろに「〜かどうか」を置くときの語を確かめる。"
    explanation_ja: "regardless of（〜に関係なく）の of は前置詞で、後ろに「ユーザーがログインしているかどうか」を 1 つの名詞として置く。前置詞の後ろの「〜かどうか」は、ふつう whether。if は check・see のような語の後ろでは「〜かどうか」になるが、前置詞の後ろにはふつう置かない。くだけた文章では regardless of if も見かけるが、この教材では前置詞の後ろは whether にそろえる。that（〜ということ）のかたまりは、in that・except that のような決まった形を除いて、前置詞の後ろにほぼ置けない。"
    mistake_ja: "「〜かどうか」を見て、チャットでよく見る if を入れやすい。of のような前置詞の後ろでは、whether を使う。"
  - key: whether-parallel-workers
    type: choice
    source: docs
    context_ja: ジョブの設定の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Whether the jobs run in parallel depends on the number of workers."
    choices:
      - "ジョブが並列で動くかどうかは、ワーカーの数で決まる"
      - "ジョブは並列で動き、その速さはワーカーの数で決まる"
      - "ワーカーの数は、ジョブが並列で動くかどうかで決まる"
      - "ジョブが並列で動いても動かなくても、ワーカーの数は変わらない"
    answer: 0
    hint_ja: "「文の頭と前置詞の後ろの『〜かどうか』」の図で、主語のかたまりがどこで終わり、本体の動詞がどれかを確かめる。"
    explanation_ja: "Whether から parallel までが 1 つのかたまりで、文の主語（ジョブが並列で動くかどうか）。本体の動詞は、かたまりの後ろの depends on（〜による・〜で決まる）。「ジョブは並列で動き」は、Whether を読み落とし、かたまりの中の run を本体の動詞と読んだもの。そう読むと、後ろの depends の主語が無くなる。「ワーカーの数は、…で決まる」は、depends on の向きを逆にしたもの。決まるのは主語の側（並列で動くかどうか）。「動いても動かなくても」は、Whether を「〜でも〜でなくても」と読んだもの。その読み方になるのは、かたまりの後ろにカンマと、主語 + 動詞 のそろった文が続くとき。"
    mistake_ja: "文の頭の Whether の後ろの run を、文の動詞と読みやすい。文の頭の Whether のかたまりは、本体の動詞（depends）の手前までで、全体が主語。"
  - key: test-checks-whether-deleted
    type: reorder
    source: code_comment
    context_ja: テストのコードのコメント
    prompt_ja: "「このテストは、古いファイルが消されたかどうかを確かめる。」という意味になるように並べ替えてください。"
    tokens: ["deleted.", "the", "This", "whether", "files", "test", "were", "old", "checks"]
    answers:
      - ["This", "test", "checks", "whether", "the", "old", "files", "were", "deleted."]
    hint_ja: "「whether + 文 は『〜かどうか』」のとおり、本体（このテストは確かめる）を先に組み、checks の「何を」を、つなぐ語 + 主語 + 動詞 で後ろに続ける。"
    explanation_ja: "本体は This test checks（このテストは確かめる）。checks の「何を」は whether the old files were deleted（古いファイルが消されたかどうか）で、whether の後ろに主語の the old files と動詞の were deleted を続ける。This old test checks whether the files were deleted. も文としては組めるが、「古いテスト」になり、和文の「古いファイル」と合わない。"
    mistake_ja: "日本語の「〜かどうかを確かめる」の順につられて、whether のかたまりを checks の前に置きたくなる。英語では、動詞の checks の後ろに「何を」を置く。"
---

## whether + 文 は「〜かどうか」

whether は、後ろの文をまとめて「〜かどうか」という 1 つの名詞にする。18-1 の that（〜ということ）が中身を言い切るのに対して、whether は **そうなのか、そうでないのか** を決めずに置く。

::example{#check-whether-running}

check の「何を」は、whether the container is running（コンテナが動いているかどうか）。`docker ps` は動いているコンテナを一覧に出すので、一覧に出れば動いている。

whether の後ろに `A or B` があれば「A か B か」。

::example{#format-whether-or}

`whether or not ...` と `whether ... or not` は、ただの「〜かどうか」と同じ意味。whether の後ろに to + 動詞 が続くと「〜するかどうか」で、12-1 の how to と同じく主語を書かない（`You can choose whether to keep the old data.`：古いデータを残すかどうかを選べる）。

## 動詞の後ろの if も「〜かどうか」

check・see・know・ask・find out・not sure の後ろでは、if も whether と同じ「〜かどうか」になる。チャットやレビューでは、if がよく使われる。

::example{#see-if-still-happens}

see（見て確かめる）の中身は、if the error still happens（エラーがまだ起きるかどうか）。第 15 章の if（〜なら）と同じ語だが、ここでは条件ではない。見分けるには、if のすぐ前の語を見る。

| 書かれている形 | 読み方 |
| --- | --- |
| `Check if the port is free.` | 確かめる語の後ろ。空いているかどうかを確かめる |
| `See if the error still happens.` | 見て分かる語の後ろ。エラーがまだ起きるかどうか見る |
| `Restart the server if the port is free.` | 言い切った動作（再起動する）の条件。空いていたら、再起動する（15 章） |

1. if の前が、check・see・know・ask・find out・not sure のような「確かめる・分かる・たずねる」の語で、if の後ろがその中身なら「〜かどうか」
2. 本体が「〜する」と言い切っていて、if の後ろがそれをするときの条件なら、15 章の条件の if

check・find out のように「何を」を必ず取る語なら、if のかたまりを外すと「何を」が欠けるので、「〜かどうか」と決まる。ただし see・not sure は、外しても文が残る（`Let's see.`・`I'm not sure.`）ので、外して残るからといって条件とは決まらない。3-4 の「気をつけること」で読んだとおり、「〜かどうか」の if と whether の中は、これからのことなら will を使う（`I'm not sure if this change will break the build.`）。条件の if の中は、これからのことでもふつうは will を使わないので、let me know（知らせて）の後ろの if のようにどちらにも読めるときは、if の中の will が「〜かどうか」のしるしになることが多い。ただし、`Let me know if you'll be late.`（遅れるなら知らせて）のように、これから起きること（遅れる）を条件にして前もって頼む文では、遅れるのは知らせた後のことなので、will があっても条件のことがある。

## 文の頭と前置詞の後ろの「〜かどうか」

whether のかたまりは、文の主語にもなる。主語のかたまりは、本体の動詞の手前まで。

::figure{#whether-subject-structure}

::example{#whether-retried-depends}

前置詞（of・on・about など）の後ろにも、whether のかたまりを置ける。文の頭（主語）と前置詞の後ろでは、ふつう if ではなく whether を使う。

::example{#regardless-of-whether}

`regardless of whether ...` は「〜かどうかに関係なく」。登録されていてもいなくても同じ応答を返すので、応答からは、そのメールアドレスが登録されているかどうかが分からない。

:::note{tone="pitfall"}
文の頭の Whether のかたまりの後ろに、カンマと、主語 + 動詞 のそろった文が続いたら、主語ではなく「〜でも〜でなくても」。`Whether or not you use Docker, the steps below are the same.`（Docker を使っても使わなくても、下の手順は同じ）は、17-2 の even if と同じく、本体は変わらない。カンマが無く、かたまりのすぐ後ろに動詞（`depends`・`is`）が来たら、主語の「〜かどうかは」と読む。
:::
