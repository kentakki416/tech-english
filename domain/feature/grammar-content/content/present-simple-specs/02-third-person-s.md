---
key: present-simple-specs.third-person-s
title: 三単現の -s ── 主語が 1 つなら動詞に -s
summary: 現在形で、主語が he / she / it や単数の名詞のとき、動詞に -s を付ける。付け方の決まり（-s / -es / -ies、has）と、-s を合わせる相手（主語の中心の名詞）の見極め方を押さえる。
kind: read
minutes: 9
status: published
examples:
  - id: client-retries
    source: api_reference
    en: "The client [[retries]] once if the request times out."
    ja: "リクエストがタイムアウトしたら、クライアントは 1 回やり直す。"
  - id: rule-matches
    source: docs
    context_ja: リンターの設定の説明
    en: "The rule [[matches]] any file that ends with `.test.ts`."
    ja: "このルールは、`.test.ts` で終わるどのファイルにも当てはまる。"
  - id: cli-has-modes
    source: docs
    context_ja: README の「使い方」の節
    en: "The CLI [[has]] two modes: interactive and batch."
    ja: "CLI には 2 つのモードがある。対話式と一括処理。"
  - id: each-worker-handles
    source: code_comment
    code: "// Each of the workers handles one queue at a time.\nworkers.forEach((worker) => worker.start());"
    en: "[[Each]] of the workers [[handles]] one queue at a time."
    ja: "ワーカーはそれぞれ、一度に 1 つのキューを受け持つ。"
  - id: test-passes-locally
    source: chat
    context_ja: チームのチャット
    en: "The test [[passes]] on my machine, but it [[fails]] in CI."
    ja: "そのテストは私の環境では通るけど、CI では失敗する。"
figures:
  - id: third-person-structure
    kind: sentence_diagram
    sentence: "This option applies to all requests."
    segments:
      - { text: "This option", role: subject, label_ja: "主語（1 つ）" }
      - { text: "applies", role: verb, label_ja: "動詞 + -es（y を i に）" }
      - { text: "to all requests", role: modifier, label_ja: "飾り（何に）" }
    caption_ja: "主語が 1 つで現在形なので、apply が applies になる。"
exercises:
  - key: copies-input
    type: choice
    source: api_reference
    prompt_ja: "空所に入る正しい形を選んでください。"
    sentence: "This function ____ the input and returns a new object."
    choices: ["copy", "copies", "copys", "copyes"]
    answer: 1
    hint_ja: "「-s の付け方」で、`copy` のように y で終わる動詞の行を見る。y のすぐ前の文字が子音か母音かで、付け方が変わる。"
    explanation_ja: "主語 This function は 1 つで、仕様を表す現在形なので -s が要る。copy は「子音 p + y」で終わるので、y を i に変えて -es を付け、copies にする。後ろの returns と形もそろう。copy は -s が無く、copys と copyes は綴りの誤り。"
    mistake_ja: "y で終わる動詞にそのまま -s を付けて copys としやすい。y の前が子音なら y を i に変えて -es（retry → retries、apply → applies）、母音なら -s だけ（stay → stays）。"
  - key: each-plugin-has
    type: fill_blank
    source: docs
    prompt_ja: "（ ）の動詞を現在形の正しい形にして、空所に入れてください（1 語）。"
    sentence: "Each of the plugins ____ (have) its own settings file."
    accepted: ["has"]
    hint_ja: "「-s は『主語の中心』に合わせる」で、`Each of ...` が 1 つとして扱われるか複数として扱われるかを確かめる。そのうえで、`have` に -s を付けるときの形を「-s の付け方」で見る。"
    explanation_ja: "主語の中心は Each（それぞれ）で、単数として扱う。have は形が変わる動詞で、主語が 1 つのときは has になる。後ろの its（単数の持ち主）も、主語が単数であることを示している。"
    mistake_ja: "すぐ前の plugins（複数）につられて have にしやすい。また、have に -s を付けて haves と書くのも誤り。"
  - key: list-is-updated
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "The list of open issues ____ updated every hour."
    choices: ["are", "be", "being", "is"]
    answer: 3
    hint_ja: "「-s は『主語の中心』に合わせる」のとおり、`of` のかたまりを外して主語の中心を決める。それが 1 つか複数かと、`every hour` が表す時制から、be 動詞の形を選ぶ。"
    explanation_ja: "主語の中心は The list（一覧、1 つ）で、of open issues（未解決の Issue の）はその説明。every hour（1 時間ごと）のくり返しなので現在形で、単数に合う is。are は複数の主語に、be と being は時制を持たない形なので、ここでは文の動詞にならない。"
    mistake_ja: "すぐ前の issues（複数）につられて are を選びやすい。of のかたまりを外して、主語の中心を見てから決める。"
  - key: hook-runs-linter
    type: reorder
    source: docs
    context_ja: Git のフックの説明
    prompt_ja: "「このフックは、毎回コミットの前にリンターを実行する。」という意味になるように並べ替えてください。"
    tokens: ["linter", "each", "This", "before", "runs", "the", "commit", "hook"]
    answers:
      - ["This", "hook", "runs", "the", "linter", "before", "each", "commit"]
    hint_ja: "主語と動詞を先に組み、「何を」を続ける。「毎回コミットの前に」に当たる語は 1 つのかたまりにまとめ、図の `This option applies to all requests.` で飾りがどこにあるかを見て、置き場所を考える。"
    explanation_ja: "主語 This hook（このフック、1 つ）→ 三単現の runs → 何を the linter → いつ before each commit（コミットの前に毎回）。くり返し決まって起きる動きなので現在形。"
    mistake_ja: "日本語の順に「毎回コミットの前に」を先に置きたくなるが、大文字の This が文の頭に来る。「いつ」のかたまりは文の最後に回す。"
---

## 要点：主語が 1 つなら、現在形の動詞に -s

現在形の動詞は、主語が **I と you 以外の、1 つのもの** なら -s を付ける。

| 主語 | 動詞 |
| --- | --- |
| `The function` / `It` / `This option` | `returns` |
| `The functions` / `They` / `These options` | `return` |
| `I` / `You` / `We` | `return` |

人称は 3 つある。一人称は話し手（`I`・`we`）、二人称は聞き手（`you`）、三人称はそれ以外のすべて（`he`・`she`・`it`・`they` と、`the function` のような名詞）。この -s を「三単現の -s」と呼ぶ。三人称・単数（1 つ）・現在形 の 3 つがそろったときだけ付く、という意味の呼び名で、一人称の複数の `we` にも、三人称の複数の `they` にも付かない。

::figure{#third-person-structure}

## -s の付け方

- ふつうは -s：`returns`、`accepts`、`runs`
- s / x / ch / sh / o で終わる動詞は -es：`passes`、`fixes`、`matches`、`pushes`、`does`、`goes`
- 子音 + y で終わる動詞は、y を i に変えて -es：`retries`、`applies`、`copies`
- 母音 + y で終わる動詞は -s だけ：`displays`、`stays`
- 形が変わる：`have` → `has`、`be` → `is`

::example{#client-retries}

::example{#rule-matches}

::example{#cli-has-modes}

## -s は「主語の中心」に合わせる

第 1 章・第 2 章と同じく、動詞の形は、すぐ前の名詞ではなく主語の中心に合わせる。

- `Each of the workers handles ...`：`each`（それぞれ）は単数として扱う
- `The list of files is sorted by name.`：中心は `list`（1 つ）
- `data` は、`The data is ...`（単数）と `The data are ...`（複数）の両方が使われる。技術文書では単数が多い

::example{#each-worker-handles}

::example{#test-passes-locally}

:::note{tone="tip"}
-s の付いた語は、名詞の複数形（`builds`）のこともあれば、三単現の動詞（`fails`）のこともある。主語のすぐ後ろにあれば動詞、the / two / all などの後ろにあれば名詞、とたいていは位置で見分けられる。
:::
