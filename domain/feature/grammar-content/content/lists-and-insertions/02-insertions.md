---
key: lists-and-insertions.insertions
title: カンマ・ダッシュ・かっこの挿入 ── 外して骨組み、戻して意味
summary: 2 つのカンマ・2 つのダッシュ（—・–・--）・かっこで挟んだ部分は、文の途中に差し込んだ説明のことが多い。外すと骨組みが残るので、主語と動詞を探すときはくくって外し、意味を読むときは戻す。差し込みの中の except・not・単位・書き手の断りは、意味を大きく変える。ダッシュが 1 つだけのときは、その後ろから文の終わりまでが、前への説明や言い足しのことが多い。数と数をつなぐ –（範囲）や、語の頭に付いた --（コマンドのオプション）は、ふつう差し込みの印ではない。
kind: read
minutes: 10
status: published
examples:
  - id: workers-dash-list
    source: docs
    context_ja: 夜間の再起動の説明
    en: "All three workers [[— the importer, the mailer, and the indexer —]] restart at 2 a.m."
    ja: "3 つのワーカー（取り込み・メールの送信・索引づくり）は、どれも午前 2 時に再起動する。"
  - id: cache-as-far-as
    source: code_review
    context_ja: テストが不安定なことへのレビューのコメント
    en: "The cache, [[as far as I can tell,]] is never cleared between tests."
    ja: "私が見た限りでは、キャッシュはテストとテストの間で一度も消されていない。"
  - id: export-except-audit
    source: docs
    context_ja: データの書き出しの説明
    en: "Admins can export all project data [[(except audit logs)]] from the settings page."
    ja: "管理者は、設定のページから、プロジェクトのデータを全部（監査ログを除く）書き出せる。"
  - id: ttl-in-seconds
    source: api_reference
    context_ja: トークンの設定の説明
    en: "`ttl` [[(in seconds)]] sets how long a token stays valid. The default is 3600."
    ja: "`ttl`（秒）は、トークンが使える長さを決める。既定は 3600。"
  - id: migrate-single-dash
    source: docs
    context_ja: デプロイの手順
    en: "Run the migration before you deploy [[— the new code reads the new column]]."
    ja: "デプロイの前にマイグレーションを流す。新しいコードが、新しい列を読むからだ。"
  - id: open-ports-range
    source: docs
    context_ja: ファイアウォールの設定の手順
    en: "Open ports [[8000–8010]] for the workers."
    ja: "ワーカーのために、8000〜8010 番のポートを開ける。"
figures:
  - id: workers-dash-structure
    kind: sentence_diagram
    sentence: "All three workers — the importer, the mailer, and the indexer — restart at 2 a.m."
    segments:
      - { text: "All three workers", role: subject, label_ja: "主語（3 つのワーカー）" }
      - { text: "— the importer, the mailer, and the indexer —", role: modifier, label_ja: "ダッシュで挟んだ差し込み（3 つの中身）" }
      - { text: "restart", role: verb, label_ja: "動詞（-s が無く、複数の主語と合う）" }
      - { text: "at 2 a.m.", role: modifier, label_ja: "いつ" }
    caption_ja: "ダッシュの間を外すと All three workers restart at 2 a.m. が残る。差し込みの中の並びはカンマで区切るので、差し込みの両端をダッシュにすると、カンマと見分けやすい。"
exercises:
  - key: reminders-worker-not-api
    type: choice
    source: issue
    context_ja: リマインダーのメールが止まらないという報告への返事
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The background worker — not the API server — sends the reminder emails, so restarting the API does not stop them."
    choices:
      - "リマインダーのメールを送るのは API サーバーなので、API を再起動するとメールは止まる"
      - "リマインダーのメールはワーカーと API サーバーの両方が送るので、API を再起動してもメールは止まらない"
      - "リマインダーのメールを送るのはバックグラウンドのワーカーなので、API を再起動してもメールは止まらない"
      - "リマインダーのメールを送るのはバックグラウンドのワーカーだが、API を再起動するとメールも止まる"
    answer: 2
    hint_ja: "「2 つの印で挟んだ部分は、差し込みのことが多い」の見出しを見直し、ダッシュの間を外してから主語と動詞を探す。"
    explanation_ja: "ダッシュの間の not the API server を外すと、The background worker sends the reminder emails が残り、送るのはワーカー。差し込みの not the API server は「API サーバーではなく」と、送る側でないものをはっきりさせている。so の後ろの them はリマインダーのメールで、API を再起動しても、送っているワーカーは止まらないので、メールも止まらない。「送るのは API サーバー」は、差し込みの中の the API server を主語と読み、not を読み落としたもの。「両方が送る」は、not を and と読んだもの。「API を再起動するとメールも止まる」は、does not stop の not を読み落としたもの。"
    mistake_ja: "ダッシュの間の the API server を、sends の主語と読みやすい。ダッシュの間を外すと、主語は The background worker。差し込みの not は「〜ではなく」で、送る側から API サーバーを外している。"
  - key: projects-restore-free-plan
    type: choice
    source: docs
    context_ja: プロジェクトを消したときの説明
    prompt_ja: "無料のプランで、20 日前に消したプロジェクトについて、この文から言えるものはどれですか。"
    sentence: "Deleted projects are kept for 30 days (14 days on the free plan) and can be restored during that time."
    choices:
      - "残る長さは 30 日なので、まだ戻せる"
      - "30 日と 14 日を合わせた 44 日のうちなので、まだ戻せる"
      - "無料のプランには戻す機能が無いので、戻せない"
      - "無料のプランで残るのは 14 日なので、もう戻せない"
    answer: 3
    hint_ja: "「外すのは、骨組みを探すときだけ」の見出しを見直し、かっこの中が、かっこの外のどの数を言い直しているかを見る。"
    explanation_ja: "かっこの中の 14 days on the free plan は、かっこの前の 30 days の代わりに、無料のプランのときの日数を言っている。無料のプランでは、消したプロジェクトが残るのは 14 日で、その間だけ戻せる。20 日前に消したものは 14 日を過ぎているので、もう戻せない。「30 日なので、まだ戻せる」は、かっこの中を外したまま読んだもの。「44 日」は、かっこの中の日数を 30 日に足したもの。「戻す機能が無い」は、かっこの中を、無料のプランでは戻せないことと読んだもの。かっこの中が言っているのは残る日数で、14 日のうちなら戻せる。"
    mistake_ja: "かっこの中を外したまま読んで、どのプランでも 30 日残ると読みやすい。かっこの中の 14 days on the free plan は、無料のプランのときの日数で、外の 30 days に代わる。"
  - key: jobs-paused-except
    type: fill_blank
    source: changelog
    context_ja: メンテナンスのお知らせ
    prompt_ja: "「メンテナンスの間、ジョブは止まるが、夜間のバックアップは止まらない。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "All jobs (____ the nightly backup) are paused during the maintenance."
    accepted: ["except", "excluding"]
    hint_ja: "「外すのは、骨組みを探すときだけ」の見出しを見直し、かっこの中の 1 語で、All jobs の範囲がどう変わるかを考える。"
    explanation_ja: "except（〜を除いて）を入れると、(except the nightly backup) が All jobs から夜間のバックアップを除き、バックアップはメンテナンスの間も動く、と読める。excluding も同じ意味で使える。including を入れると「夜間のバックアップも含めて」で、和文と逆になる。かっこの中の 1 語で止まるジョブの範囲が変わるので、かっこの中も読む。"
    mistake_ja: "かっこの中を、止まるジョブの例と読んで、including を入れやすい。夜間のバックアップは止まらないので、All jobs から外す語を入れる。名詞の the nightly backup の前に置いて「〜を除いて」と言う語には、except や、-ing の形の excluding がある。"
  - key: importer-as-far-as
    type: reorder
    source: code_review
    context_ja: 取り込みの処理へのレビューのコメント
    prompt_ja: "「取り込みの処理は、私が見た限りでは、失敗した行をやり直さない。」という意味になるように並べ替えてください。"
    tokens: ["far", "does", "The", "as", "failed", "importer,", "I", "see,", "not", "can", "retry", "as", "rows."]
    answers:
      - ["The", "importer,", "as", "far", "as", "I", "can", "see,", "does", "not", "retry", "failed", "rows."]
    hint_ja: "「外すのは、骨組みを探すときだけ」の見出しの後ろの、最初の例文を見直す。カンマの付いた語から、差し込みの始まりと終わりを探す。"
    explanation_ja: "主語の The importer の後ろのカンマから、差し込みの as far as I can see（私が見た限りでは）を入れ、カンマの付いた see, で閉じる。その後ろに文の動詞の does not retry（やり直さない）と、何を の failed rows（失敗した行）を続ける。差し込みを外すと The importer does not retry failed rows. が残る。as far as I can see は、書き手が全部を確かめたわけではない、という断りなので、意味を読むときは戻す。"
    mistake_ja: "差し込みを文の頭に置いて、as far as I can see から始めやすい。文の頭に置けるのは、大文字で始まる The（I は文の途中でも大文字で書く語）。カンマの付いた importer, と see, が、差し込みの前後の印になる。"
---

## 2 つの印で挟んだ部分は、差し込みのことが多い

1-3 では、カンマで挟んだ補足をくくって外し、文の骨組みを探した。ダッシュ（—・–・--）とかっこ（ ）も、同じように、文の途中に説明を差し込む。2 つの印で挟んだ部分は、外しても骨組みが残ることが多い。

| 印 | 差し込むことが多いもの |
| --- | --- |
| `, ... ,`（カンマ 2 つ） | 補足・書き手の断り（as far as I can tell）・which の付け足し（10-3） |
| `— ... —`（ダッシュ 2 つ） | 目立たせたい補足・カンマを含む並び |
| `( ... )`（かっこ） | 単位・既定の値・略語・例（e.g.。27-3）・除くもの |

::figure{#workers-dash-structure}

::example{#workers-dash-list}

差し込みの中は、3 つのワーカーの名前の並び（27-1）。外すと All three workers restart at 2 a.m. で、動詞の restart は、複数の workers に合う。

ダッシュの書き方は、書き手や文書で揺れる。長いダッシュ（—）を空白なしで語につなぐ書き方（`workers—the importer`）、空白を挟む書き方（`workers — the importer`）、短いダッシュ（–）に空白を挟む書き方があり、ふだんの文字だけで書く所では `--` で代えることもある。ふつう、どれも同じ働きと読んでよい。

## 外すのは、骨組みを探すときだけ

差し込みを外すのは、主語と動詞を見つけるため。意味を読むときは戻す。差し込みの中に、書き手の断り・除くもの・単位があると、外したままでは読み違える。

::example{#cache-as-far-as}

外すと The cache is never cleared between tests. で、言い切った文に見える。差し込みの as far as I can tell（私が見た限りでは）は、書き手が全部を確かめたわけではない、という断り。

::example{#export-except-audit}

かっこの中を外すと「データを全部書き出せる」になり、監査ログも入ると読み違える。except audit logs は、all project data から監査ログを除く。

::example{#ttl-in-seconds}

(in seconds) は、値の単位。外すと、既定の 3600 が秒かミリ秒か分からない。秒なので、3600 は 1 時間。

:::note{tone="tip"}
1-3 の「飾りは後回しにするもので、読み飛ばすものではない」と同じ。差し込みの中の except・not・only・単位・断り（as far as I know・I think）は、骨組みをつかんだら戻して読む。`A (but not B)` の but not も、かっこの外の A から B を外している。17-3 の not A but B とは順が逆で、打ち消されるのは but の後ろの B。
:::

## ダッシュが 1 つだけのとき

::example{#migrate-single-dash}

ダッシュが 1 つだけで、閉じるダッシュが無いときは、ダッシュの後ろから文の終わりまでが、前への説明・理由・言い足しのことが多い。この文では、新しいコードが新しい列を読むことが、先にマイグレーションを流す理由になっている。後ろが前の中身を言う点で、コロン（27-3）と近い。閉じるダッシュがあるかは、文の終わりまで見て確かめる。

## 差し込みの印に見えて、違うもの

次の形の記号は、ふつう差し込みの印ではない。

| 形 | 読み方 |
| --- | --- |
| `8000–8010`・`pages 10-20` | 数と数の間の – や - は、範囲（〜から〜まで）のことが多い。`2027-01-02` のような日付の - は、年・月・日の区切り |
| `--force`・`--dry-run` | 語の頭に付いた -- は、コマンドのオプションの名前 |
| `read-only`・`long-running` | 語と語の間のハイフンは、2 語を 1 語にまとめる印（14-2） |
| `A, B, and C` のカンマ | 並びのカンマ（27-1） |

::example{#open-ports-range}

8000–8010 は、8000 番から 8010 番までのポート。ダッシュの前後に空白が無く、数と数をつないでいる。

:::note{tone="pitfall"}
カンマが 2 つあっても、差し込みとは限らない。`Create, update, or delete a user.` のカンマの間の update は、前の Create と同じ形（動詞）で、並びのカンマ。`The cache, which is shared across workers, and the queue are cleared.` のカンマの間の which is shared across workers は、前の The cache と形の違う付け足しで、差し込み（後ろの and the queue は The cache と並ぶ）。カンマの間が前と同じ形なら、並びか、前の名詞の言い直しのことが多い（27-1。数の語や意味で見分ける）。形の違う説明なら、差し込みのことが多い。
:::
