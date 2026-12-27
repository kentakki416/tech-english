---
key: relative-pronouns.commas
title: カンマの有無で変わる意味 ── 絞り込む説明と、付け足す説明
summary: カンマの無い説明は「どれのことか」を絞り込み、カンマの有る説明は、もう決まっている名詞に情報を付け足す。消す・止める・再起動する範囲が変わるので、カンマを見落とさない。
kind: read
minutes: 10
status: published
examples:
  - id: deletes-merged-branches
    source: cli
    context_ja: ブランチを片付けるコマンドのヘルプ
    en: "Deletes the local branches [[that have been merged]] into `main`."
    ja: "`main` にマージ済みのローカルのブランチを消す。"
  - id: servers-that-are-in
    source: chat
    context_ja: メンテナンスの連絡
    en: "The servers [[that are in the EU region]] will be restarted tonight."
    ja: "EU リージョンにあるサーバーは、今夜再起動されます（ほかのリージョンのサーバーはそのまま）。"
  - id: servers-which-are-in
    source: chat
    context_ja: メンテナンスの連絡（対象のサーバーは前の文で伝えてある）
    en: "The servers, [[which are in the EU region]], will be restarted tonight."
    ja: "（それらの）サーバーは、今夜再起動されます。どれも EU リージョンにあります。"
  - id: main-branch-which-is-protected
    source: docs
    en: "The `main` branch, [[which is protected]], cannot be deleted."
    ja: "`main` ブランチは保護されていて、消せない。"
  - id: timeout-which-defaults
    source: api_reference
    en: "The `timeout` option, [[which defaults to 30 seconds]], sets how long to wait for a response."
    ja: "`timeout` オプションは、レスポンスを待つ時間を決める（既定は 30 秒）。"
  - id: cache-cleared-which-made
    source: issue
    context_ja: Issue の不具合の報告
    en: "The build cache was cleared, [[which made the next build slow]]."
    ja: "ビルドのキャッシュが消され、そのせいで次のビルドが遅くなった。"
exercises:
  - key: archive-projects-that
    type: choice
    source: docs
    context_ja: 管理画面の一括の操作の説明
    prompt_ja: "この操作でアーカイブされるのは、どのプロジェクトですか。"
    sentence: "Archive the projects that have not been updated for a year."
    choices:
      - "すべてのプロジェクト（どれも 1 年間更新されていない）"
      - "1 年以内に更新されたプロジェクトだけ"
      - "1 年間更新されていないプロジェクトだけ"
      - "この文からは分からない"
    answer: 2
    hint_ja: "`the projects` と `that` の間にカンマがあるかを確かめ、「再起動されるサーバー」の表のどちらの行の読み方になるかを決める。"
    explanation_ja: "the projects の後ろにカンマが無いので、that have not been updated for a year（1 年間更新されていない）は範囲を絞る説明。アーカイブされるのは、1 年間更新されていないものだけ。「すべてのプロジェクト」はカンマの有る文（the projects, which have not been updated ...）の読み方。「1 年以内に更新されたプロジェクトだけ」は not を落とした読み方。説明が範囲を決めているので「分からない」ではない。"
    mistake_ja: "説明を飾りとして外して読むと、Archive the projects（プロジェクトをアーカイブする）だけが残り、全部が対象だと思いやすい。カンマの無い説明は、外すと範囲が変わる。"
  - key: main-branch-which
    type: fill_blank
    source: docs
    context_ja: リポジトリの設定の説明
    prompt_ja: "空所に入る 1 語を入れてください。"
    sentence: "The `main` branch, ____ is protected, cannot be force-pushed."
    accepted: ["which"]
    hint_ja: "説明される名詞が人か物かと、空所の前にカンマがあることの 2 つを確かめ、「カンマの後ろで使える語」の表で入る語を 1 つに絞る。"
    explanation_ja: "The main branch は物で、1 つに決まっているブランチに情報を付け足す、カンマの有る説明なので which。that はカンマの後ろでは使わない。who は人に使う語。which is protected（保護されている）は情報を足すだけで、外しても force push できないブランチは変わらない。"
    mistake_ja: "物の説明だからと that を入れやすい。カンマで挟んだ説明には that を使わず、which（人なら who）にする。"
  - key: mobile-apps-which
    type: choice
    source: changelog
    context_ja: サポートの終わりのお知らせ
    prompt_ja: "6 月より後に更新されなくなるのは、どのアプリですか。"
    sentence: "Our mobile apps, which were released last year, will not be updated after June."
    choices:
      - "去年出したモバイルアプリだけ（ほかの年に出したモバイルアプリもある）"
      - "モバイルアプリの全部（どれも去年出した）"
      - "去年より前に出したモバイルアプリだけ"
      - "この文からは分からない"
    answer: 1
    hint_ja: "`Our mobile apps` の後ろに何があるかを見て、「再起動されるサーバー」の表のどちらの行の読み方になるかを決める。"
    explanation_ja: "Our mobile apps の後ろにカンマがあるので、which were released last year（去年出した）は付け足す説明で、範囲を絞らない。6 月より後に更新されなくなるのは私たちのモバイルアプリの全部で、どれも去年出したもの。「去年出したモバイルアプリだけ」はカンマの無い文（Our mobile apps that were released last year ...）の読み方。「去年より前に出した」は書かれていない。カンマで範囲が決まるので「分からない」ではない。"
    mistake_ja: "カンマを見落として「去年出したものだけ」と絞って読みやすい。カンマで挟まれた説明は、外しても対象が変わらない。"
  - key: client-retries-which
    type: choice
    source: docs
    context_ja: HTTP クライアントの再試行の説明
    prompt_ja: "この文の which が指しているものはどれですか。"
    sentence: "The client retries failed requests up to three times, which helps with short network outages."
    choices: ["The client", "failed requests", "three times", "失敗したリクエストを 3 回まで再試行すること"]
    answer: 3
    hint_ja: "`which` の後ろの動詞の -s から、指すものが 1 つか複数かを決める。そのうえで、この節の注意書きのとおり、`which` が名詞のかたまりのすぐ後ろにあるかと、前の名詞につないで意味が通るかを確かめる。"
    explanation_ja: "which の後ろの helps に -s が付いているので、指すものは 1 つ。複数の「failed requests」「three times」は合わない（指すなら help になる）。名詞を指す which は、その名詞（のかたまり）のすぐ後ろに置く。The client を指すなら The client, which helps ..., retries ... と書く。この文では間に本体の retries と failed requests up to three times が入っているので、「The client」ではない。which が指すのはカンマの前の部分の全体（The client retries failed requests up to three times）で、「失敗したリクエストを 3 回まで再試行すること」が、短いネットワークの途切れに役立つ。"
    mistake_ja: "すぐ前の three times や failed requests を指すと思いやすい。カンマの後ろの which はカンマの前の部分の全体を指すことがあり、動詞の -s と意味で確かめる。"
---

## カンマの無い説明は、「どれのことか」を絞り込む

::example{#deletes-merged-branches}

消すのは、ローカルのブランチのうち、`main` に **マージ済みのものだけ**。マージしていないブランチは残る。説明の `that have been merged into main` を外すと「ローカルのブランチを消す」になり、消すものが全部に広がる。カンマの無い説明は名詞の範囲を決める部分で、外すと意味が変わる。

## カンマの有る説明は、決まっている名詞に付け足す

同じ説明でも、カンマで挟むと働きが変わる。

::example{#servers-that-are-in}

::example{#servers-which-are-in}

| 文 | 再起動されるサーバー |
| --- | --- |
| `The servers that are in the EU region will be restarted.` | EU リージョンにあるものだけ（ほかのリージョンにもサーバーがある） |
| `The servers, which are in the EU region, will be restarted.` | 話に出ているサーバーの全部（どれも EU リージョンにある） |

カンマの有る説明は、どのサーバーかを絞らない。「ちなみに、どれも EU リージョンにある」と情報を足すだけで、外しても再起動されるサーバーは変わらない。

1 つに決まっている名詞（`the main branch`・`this option`・名前の付いたもの）を説明するときは、絞り込む必要が無いので、カンマの有る説明になるのがふつう。

::example{#main-branch-which-is-protected}

::example{#timeout-which-defaults}

## カンマの後ろで使える語

| 説明 | 使う語と働き |
| --- | --- |
| カンマ無し（絞り込む） | `that` / `which` / `who` を使う。外すと名詞の範囲が広がり、意味が変わる。説明されるのは、候補が複数あるうちのどれか（`the branches`・前の節の `the file`） |
| カンマ有り（付け足す） | `which` / `who` を使う（`that` は使わない）。外しても範囲は変わらない（情報が 1 つ減るだけ）。説明されるのは、1 つに決まっているもの、または話に出ている全部 |

カンマの無い `which`（10-1 の `The script which generates the API client`）も、`that` と同じく絞り込む。**見分けるのは語ではなく、カンマ**。

第 1 章では、骨組みを探すために、カンマで挟んだ補足と、章末テストの `The tool that you installed earlier` の説明を外した。このように、カンマの無い説明も、骨組みを探すときはくくってよい。ただし意味を読むときは、カンマの無い説明を戻してから読む。

## カンマの後ろの which が、カンマの前の部分の全体を指すとき

::example{#cache-cleared-which-made}

:::note{tone="pitfall"}
カンマの後ろの `which` は、すぐ前の名詞ではなく、**カンマの前の部分の全体** を指すことがある。上の文の `which` は `The build cache` ではなく、「ビルドのキャッシュが消されたこと」を指す。キャッシュそのものが次のビルドを遅くしたのではない。名詞を指す `which` は、その名詞（のかたまり）のすぐ後ろに来る。カンマの前が上の `was cleared` のように名詞のかたまりで終わっていないときや、前の名詞につないで意味が通らないときは、カンマの前の部分の全体を当てはめてみる（指す語を追う読み方は、後の章でくわしく扱う）。
:::
