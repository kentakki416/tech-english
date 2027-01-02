---
key: subjunctive-and-politeness.unreal-if
title: if と過去形 ── 事実と違うことを仮に置く
summary: if の中が過去形（be 動詞は were）で、本体に would・could・might + 原形があれば、今の事実と違うことを仮に置いた文のことが多い。そのときは過去の話ではなく、書かれていない今の事実は if の中の逆。If you were to ... は「仮に〜するとしたら」。if が無くても、would の文は仮に置いたことの結果を言うことが多い。書き手が事実を知らずに、過去のことや原因を条件にしているときは、逆にして読まない。
kind: read
minutes: 10
status: published
examples:
  - id: cache-empty-takes
    source: docs
    context_ja: キャッシュの説明
    en: "If the cache [[is]] empty, the first request [[takes]] longer."
    ja: "キャッシュが空なら、最初のリクエストは時間がかかる。"
  - id: cache-would-load
    source: code_review
    context_ja: PR のレビューのコメント
    en: "If this endpoint [[cached]] the result, the page [[would load]] much faster."
    ja: "このエンドポイントが結果をキャッシュしていれば、ページはずっと速く読み込まれるのだが。"
  - id: pure-could-cache
    source: code_review
    context_ja: PR のレビューのコメント
    en: "If this function [[were]] pure, we [[could cache]] its result."
    ja: "この関数が純粋な関数（同じ入力なら同じ結果を返し、ほかに影響しない関数）なら、結果をキャッシュできるのだが。"
  - id: default-would-break
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Changing the default timeout [[would break]] existing clients."
    ja: "既定のタイムアウトを変えると、今のクライアントが動かなくなってしまう。"
  - id: were-to-revoke-key
    source: docs
    context_ja: 署名の鍵の説明
    en: "[[If you were to revoke]] the signing key, every token signed with it [[would stop]] working."
    ja: "仮に署名の鍵を失効させるとしたら、その鍵で署名したトークンはすべて使えなくなる。"
  - id: ran-migration-yesterday
    source: chat
    context_ja: マイグレーションについてのやりとり
    en: "[[If you ran]] the migration yesterday, the new column [[should already exist]]."
    ja: "昨日マイグレーションを流したのなら、新しい列はもうあるはず。"
figures:
  - id: unreal-if-structure
    kind: sentence_diagram
    sentence: "If this endpoint cached the result, the page would load much faster."
    segments:
      - { text: "If", role: connector, label_ja: "もし" }
      - { text: "this endpoint", role: subject, label_ja: "主語" }
      - { text: "cached", role: verb, label_ja: "過去形（今の事実と違う）" }
      - { text: "the result,", role: object, label_ja: "何を" }
      - { text: "the page", role: subject, label_ja: "本体の主語" }
      - { text: "would", role: modal, label_ja: "〜だろう（仮に置いた結果）" }
      - { text: "load", role: base_verb, label_ja: "原形" }
      - { text: "much faster.", role: modifier, label_ja: "ずっと速く" }
    caption_ja: "if の中の過去形と、本体の would + 原形 で、今の事実と違うことを仮に置いている。書かれていない今の事実は「キャッシュしていない」。"
exercises:
  - key: request-logs-could-find
    type: choice
    source: code_review
    context_ja: 障害の調べについてのコメント
    prompt_ja: "この文から分かる、今の事実はどれですか。"
    sentence: "If we kept the request logs for longer, we could find out when the errors started."
    choices:
      - "リクエストのログを長く残しているので、エラーがいつ始まったかを調べられる"
      - "以前はリクエストのログを長く残していたので、エラーがいつ始まったかを調べられた"
      - "リクエストのログを長く残していないので、エラーがいつ始まったかを調べられない"
      - "これからリクエストのログを長く残すので、エラーがいつ始まったかを調べられるようになる"
    answer: 2
    hint_ja: "この節の表で、if の中と本体の動詞の形がどの行に当たるかを見てから、「事実を、if の中を逆にして取り出す」の見出しの段落を見直す。"
    explanation_ja: "if の中は過去形の kept、本体は could + 原形の could find out。ログをどう残しているかは書き手のチーム（we）のことで、書き手は知っているので、今の事実と違うことを仮に置いた文。事実は if の中の逆で、リクエストのログを長く残しておらず、そのためエラーがいつ始まったかを調べられない。「長く残しているので、調べられる」は、仮に置いたことを事実と読んだもの。「以前は長く残していたので」は、過去形の kept を過去の話と読んだもの。本体が could + 原形で、過去の時の語も無いので、時は今。「これから長く残すので」は、仮に置いたことを決まった予定と読んだもの。決まった予定なら、if を使わずに We will keep ... のように書く。"
    mistake_ja: "kept を見て、以前の話と読みやすい。この文は、書き手が自分たちのログの残し方を知っていて、今の事実と違うことを仮に置いた文で、時は今。事実は if の中の逆（長く残していない）。"
  - key: tests-ran-parallel
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「テストが並列に流れれば、パイプラインは半分の時間で終わるのだが（今は 1 つずつ流れている）。」という意味になるように、（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "If the tests ____ (run) in parallel, the pipeline would finish in half the time."
    accepted: ["ran"]
    hint_ja: "この節の表で、本体が would + 原形の行の、if の中の形を確かめる。"
    explanation_ja: "和文に「今は 1 つずつ流れている」とあるので、今の事実と違うことを仮に置いた文で、本体は would finish（終わるだろう）。このときは if の中を過去形にする。run の過去形は、-ed を付けない ran。「run」は現在形で、22-3 の This would break if ... のように、実際に起こりうる条件を言う形になり、今は並列に流れていないという和文と合わない。「runs」も現在形で、主語の the tests は複数なので -s も付かない。"
    mistake_ja: "-ed を付けた runned や、現在形の run を入れやすい。和文のように今の事実と違うことを仮に置くときは、if の中を過去形にし、run の過去形は ran。"
  - key: were-to-drop-table
    type: reorder
    source: chat
    context_ja: データベースの整理の相談
    prompt_ja: "「仮にこのテーブルを消すとしたら、どのサービスが動かなくなりますか。」という意味になるように並べ替えてください。"
    tokens: ["would", "table,", "If", "drop", "which", "were", "break?", "you", "this", "services", "to"]
    answers:
      - ["If", "you", "were", "to", "drop", "this", "table,", "which", "services", "would", "break?"]
    hint_ja: "この節の「If you were to ...」の見出しの例文と同じ形で、カンマの付いた語までを組む。その後ろに、which で始まる問いを続ける。"
    explanation_ja: "前半は If you were to drop this table,（仮にこのテーブルを消すとしたら）。were to + 原形で、まだ決めていないことを仮に置く。後半は which services would break?（どのサービスが動かなくなるか）。which services が主語の問いなので、do を使わずに which services + would + 原形の順にする。would は、仮に置いたことの結果。"
    mistake_ja: "問いの形から、which の後ろに would を先に置いて which would services break? としやすい。which services が主語なので、主語の後ろに would を置く。"
  - key: pulled-this-morning-should
    type: choice
    source: chat
    context_ja: ビルドが落ちたときのやりとり
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "If you pulled the latest changes this morning, the build should pass now."
    choices:
      - "今朝、最新の変更を取り込んだのなら、今はビルドが通るはずだ"
      - "今朝、最新の変更を取り込まなかったので、今はビルドが通らない"
      - "仮に最新の変更を取り込むとしたら、ビルドは通るはずだ"
      - "今朝、最新の変更を取り込んだので、ビルドは通った"
    answer: 0
    hint_ja: "この節の「逆にしない、過去形の if」の見出しの最初の段落と、if の中の過去形に付いた語・本体の形を照らす。"
    explanation_ja: "if の中は過去形の pulled だが、this morning（今朝）で過去の時が決まっていて、本体は would ではなく should pass now（今は通るはず）。相手が今朝取り込んだかは書き手に分からないので、本当にあったかもしれない過去のことを条件にしている。「取り込まなかったので、通らない」は、過去形の if を事実と違う仮定と読み、逆にしたもの。「仮に取り込むとしたら」は、If you were to ... と同じ、これからの仮定と読んだもの。this morning があるので、これからの話ではない。「取り込んだので、通った」は、条件の if を事実と読み、should pass now を過去のことと読んだもの。"
    mistake_ja: "if の中の過去形を見て、事実と違う仮定と読み、逆にしやすい。本体に would・could・might が無く、this morning のような過去の時の語があれば、本当にあったかもしれない過去の条件のことが多い。"
---

## if の中の過去形と、本体の would

3-4 で、if の中は、これからのことでもふつうは現在形で書くと読んだ（`if the file is missing`）。そうなりうる条件で、本体は現在形か will になる。

::example{#cache-empty-takes}

キャッシュが空のことは実際にあり、そのときは最初のリクエストが遅い。仕様の決まりを言っている。

if の中が **過去形** で、本体に **would・could・might + 原形** があると、**今の事実と違うこと** を仮に置いて話していることが多い。そのときの時は今かこれからで、過去のことを言っているのではない。

::example{#cache-would-load}

::figure{#unreal-if-structure}

書き手は、今のエンドポイントは結果をキャッシュしていない、と見ている。そのうえで、キャッシュすれば速くなる、と言っている。レビューなら、キャッシュを足すことを勧めている。

| 書かれている形 | 読み方 |
| --- | --- |
| `If` + 現在形, 現在形 / `will` | そうなりうる条件。そうなったら、そうなる（3-4・15 章） |
| `If` + 過去形, `would` / `could` / `might` + 原形 | 今の事実と違うことを仮に置くことが多い。そのときの事実は if の中の逆（逆にしない場合は、この節の最後の見出し） |

本体の would は「〜だろう」、could は「〜できるだろう」、might は「〜かもしれない」。

## 事実を、if の中を逆にして取り出す

事実と違う仮定と読めたら、書かれていない今の事実を、if の中を逆にして取り出す。

::example{#pure-could-cache}

事実は「この関数は純粋な関数ではない（呼ぶたびに結果が変わるか、ほかに影響する）」で、そのため結果をキャッシュできない。if の中の be 動詞は、主語が this function のように 1 つでも、書き言葉では were を使うことが多い。チャットや話し言葉では was も使う（`If it was pure, ...`）。意味は同じ。

:::note{tone="pitfall"}
cached・were を見て、すぐに「キャッシュした」「〜だった」と過去に訳さない。本体の would・could・might + 原形と合わせて、「（今は違うが）もし〜なら」と読めるかを、まず確かめる。
:::

## if が無い would ── 仮に置いたことの結果

レビューでは、if を書かずに、would だけで「（そうしたら）〜になってしまう」と言うことが多い。仮に置いたことは、主語や前の文にある。

::example{#default-would-break}

仮に置いたことは、主語の Changing the default timeout（既定のタイムアウトを変えること）。まだ変えてはいない。変えたら今のクライアントが動かなくなる、という心配を言っている。

would・could は、仮定のほかに、過去のことを言うときにも使う。`We would deploy every Friday back then.`（そのころは毎週金曜にデプロイしていた。過去の習慣）や、`I could not reproduce it yesterday.`（昨日は再現できなかった。5-1 の「できた」の could）のように、back then・yesterday のような過去の時の語があれば、仮定ではなく過去のことと読むことが多い。`The release note said the fix would ship in v2.`（リリースノートには、直しは v2 で出ると書いてあった）のように、said・thought の後ろの would は、過去から見たこれからのことを言うことが多い。これも仮定ではない。

## If you were to ... ── 仮に〜するとしたら

If + 主語 + were to + 原形は、「仮に〜するとしたら」。これから先の、まだ決めていないことや、起きてほしくないことを仮に置く。were があっても、過去の話ではない。

::example{#were-to-revoke-key}

鍵を失効させることは、まだしていない。仮に失効させたらどうなるかを先に言って、失効させる前に知っておくことを書いている。

## 逆にしない、過去形の if

if の中が過去形でも、事実と違う仮定とは限らない。本体に would・could・might が無く、現在形・should・命令の形なら、本当にあったかもしれない過去のことを条件にしていることが多い。yesterday・this morning のような過去の時の語が付くことも多い。

::example{#ran-migration-yesterday}

相手が昨日流したかは、書き手には分からない。流したのなら、新しい列はもうあるはず（should は 5-2 の「〜のはず」）。事実と違う仮定ではないので、逆にして読まない。

本体に would があっても、書き手が事実を知らずに、原因や場合を推し量っていることがある。`If the error was caused by the cache, clearing it would fix it.`（エラーの原因がキャッシュなら、キャッシュを消せば直るはずだ）は、原因がキャッシュかをまだ知らずに、そうだった場合を考えている。「原因はキャッシュではない」と逆にして読まない。事実と違う仮定か、分からないことを条件にしているかは、前後の文（`Let's try that first.` のように、それを試そう・確かめようとしているか）で、書き手が事実を知っているかを見て決める。
