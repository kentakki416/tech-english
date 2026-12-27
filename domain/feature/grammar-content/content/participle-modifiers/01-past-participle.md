---
key: participle-modifiers.past-participle
title: 名詞 + 過去分詞 ── 「〜された」で後ろから説明する
summary: the value returned by this function のように、名詞のすぐ後ろの過去分詞のかたまりは、前の名詞を「〜された」と説明する。過去分詞が 1 語なら the uploaded file のように名詞の前に、ほかの語を連れていれば名詞の後ろに置く。
kind: read
minutes: 9
status: draft
examples:
  - id: value-returned
    source: api_reference
    en: "The value [[returned by this function]] is always a string."
    ja: "この関数が返す値は、いつも文字列になる。"
  - id: file-named
    source: docs
    context_ja: 環境構築の手順
    en: "Create a file [[named]] `.env` in the project root."
    ja: "プロジェクトのルートに、`.env` という名前のファイルを作る。"
  - id: options-listed
    source: docs
    en: "The options [[listed below]] are available only in production."
    ja: "下に挙げたオプションは、本番環境でだけ使える。"
  - id: files-changed
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Most of the files [[changed in this PR]] are tests, so this should be safe to merge."
    ja: "この PR で変更したファイルのほとんどはテストなので、マージしても問題ないはず。"
  - id: token-stored
    source: code_comment
    code: "// The token stored in the cookie expires after one hour.\nconst TOKEN_TTL_SECONDS = 3600"
    en: "The token [[stored in the cookie]] expires after one hour."
    ja: "cookie に保存したトークンは、1 時間で期限が切れる。"
  - id: uploaded-file
    source: error_message
    en: "Error: The [[uploaded]] file is larger than 10 MB."
    ja: "エラー：アップロードされたファイルが 10 MB より大きい。"
figures:
  - id: past-participle-structure
    kind: sentence_diagram
    sentence: "The value returned by this function is a string."
    segments:
      - { text: "The value", role: head, label_ja: "中心の名詞（何が）" }
      - { text: "returned by this function", role: modifier, label_ja: "後ろから説明（この関数に返された）" }
      - { text: "is", role: verb, label_ja: "文の動詞" }
      - { text: "a string", role: complement, label_ja: "どんなものか（文字列）" }
    caption_ja: "主語は The value returned by this function のかたまり。中心は value で、returned by this function が「この関数に返された」と後ろから説明する。文の動詞は is。"
exercises:
  - key: files-in-this-pr
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Please add tests for the files changed in this PR."
    choices:
      - "この PR のファイルを変更して、テストを足してください"
      - "この PR を変更したファイルに、テストを足してください"
      - "この PR で変更したファイルに、テストを足してください"
      - "この PR でこれから変更するファイルに、テストを足してください"
    answer: 2
    hint_ja: "文の動詞（`Please` の後ろ）を先に決め、`changed` から始まるかたまりがどの名詞を説明しているかを考える。「読み方：名詞 ← 過去分詞のかたまり」の手順で、そのかたまりを名詞の前に回して訳す。"
    explanation_ja: "the files changed in this PR は「この PR で変更された（＝変更した）ファイル」。changed in this PR が、前の名詞 files を後ろから説明している。ファイルは変更「された」側なので、過去分詞の changed。「この PR のファイルを変更して」は changed を「変更して」という指示の動詞と読んだもので、この文の動詞は add。「この PR を変更したファイル」はファイルが変更「する」側になっていて、受ける側を表す過去分詞の読み方と合わない。「これから変更する」は、過去分詞の「〜された」の意味と合わない。"
    mistake_ja: "日本語の語順につられて、changed を「変更した」と文の動詞のように読みやすい。この文の動詞は add で、changed in this PR は files の説明。"
  - key: branches-last-week
    type: reorder
    source: docs
    prompt_ja: "「先週消したブランチは、管理者が戻せる。」という意味になるように並べ替えてください。"
    tokens: ["by", "Branches", "week", "restored", "an", "deleted", "can", "last", "be", "admin."]
    answers:
      - ["Branches", "deleted", "last", "week", "can", "be", "restored", "by", "an", "admin."]
    hint_ja: "主語のかたまりは「先週消したブランチ」。「1 語なら名詞の前、ほかの語を連れていれば後ろ」で、説明の語を名詞の前と後ろのどちらに置くかを決める。「管理者が戻せる」は、6-2 の助動詞の付いた受動態で組む。"
    explanation_ja: "Branches deleted last week（先週消されたブランチ）が主語のかたまり。deleted は last week を連れているので、名詞 Branches の後ろに置く。文の動詞は can be restored（戻されることができる ＝ 戻せる）で、by an admin（管理者によって）が戻す側。"
    mistake_ja: "日本語の「先週消した → ブランチ」の順につられて、deleted last week を Branches の前に置きやすい。ほかの語を連れた過去分詞は、名詞の後ろに回す。"
  - key: code-to-email
    type: fill_blank
    source: docs
    context_ja: サインインの画面の案内
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Enter the code ____ (send) to your email address."
    accepted: ["sent"]
    hint_ja: "`the code` が「送る」側か「送られる」側かを先に決め、「名詞の後ろの過去分詞は、前の名詞の説明」の表と同じ形にする。`send` の変化の形に気を付ける。"
    explanation_ja: "コードはメールアドレスに「送られた」側なので、過去分詞にして名詞 code の後ろに置く。send は不規則動詞で、send → sent → sent と変わる。the code sent to your email address は「メールアドレスに送られた（＝届いた）コード」。"
    mistake_ja: "send の過去分詞を sended としやすい。また、コードが送る側だと考えて sending にすると「（何かを）送っているコード」になってしまう。"
  - key: function-init
    type: choice
    source: api_reference
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The function called `init` runs only once."
    choices:
      - "`init` という名前の関数は、1 回だけ動く"
      - "`init` に呼ばれた関数は、1 回だけ動く"
      - "`init` を呼んだ関数は、1 回だけ動く"
      - "関数は `init` を呼び、それを 1 回だけ動かす"
    answer: 0
    hint_ja: "`called` の直後に何が来ているか（`by` があるか、名前か）を見る。この節の `.env` の例文の後ろの説明を読み直す。"
    explanation_ja: "called の直後に名前（init）が来ているので、called は「〜という名前の」（named と同じ）。The function called init（init と呼ばれる関数）が主語のかたまりで、文の動詞は runs。「init に呼ばれた関数」なら called by init のように by が要る。「init を呼んだ関数」は関数が呼ぶ側になっていて、過去分詞の「〜された」と合わない。「関数は init を呼び」は called を文の動詞と読んだもので、それでは後ろの runs の居場所が無い。"
    mistake_ja: "called を「（関数を）呼んだ」と読みやすい。名詞の後ろの called / named の直後に名前が来ていたら、「〜という名前の」。"
---

## 名詞の後ろの過去分詞は、前の名詞の説明

第 6 章では、be 動詞 + 過去分詞で「〜される」を読んだ。過去分詞は be 動詞が無くても、**名詞のすぐ後ろ** に置いて、その名詞を「〜された」と説明できる。

::figure{#past-participle-structure}

`The value returned by this function` は「この関数によって返された値」。中心は `value` で、`returned by this function` が「どんな値か」を後ろから説明している。

::example{#value-returned}

| 書かれている形 | 読み方 | 訳 |
| --- | --- | --- |
| `the value returned by this function` | 値 ← この関数に返された | この関数が返す値 |
| `a file named .env` | ファイル ← .env と名付けられた | `.env` という名前のファイル |
| `the options listed below` | オプション ← 下に挙げられた | 下に挙げたオプション |
| `the files changed in this PR` | ファイル ← この PR で変更された | この PR で変更したファイル |

日本語にするときは、「この PR で変更された」より「この PR で変更した」「この関数が返す」のように、する側から訳した方が自然なことが多い。意味は同じ。

## 読み方：名詞 ← 過去分詞のかたまり

1. 名詞のすぐ後ろに過去分詞があったら、そこから名詞の説明が始まる
2. 説明は、過去分詞に続く `by ~`・`in ~`・`below` などを含めて、**文の動詞かカンマの手前まで**
3. 説明を名詞の前に回して、「〜された（名詞）」「〜した（名詞）」とつなぐ

::example{#file-named}

名詞の後ろの `named` は「〜という名前の」。`called` も同じ意味で使い、`a variable called count` は「count という名前の変数」。直後に名前が来ていたら、この意味で読む。

::example{#options-listed}

`listed below` は「下に挙げた」。`the steps described above`（上で説明した手順）のように、ドキュメントの中のほかの場所を指すときによく出る。

::example{#files-changed}

::example{#token-stored}

## 1 語なら名詞の前、ほかの語を連れていれば後ろ

過去分詞が 1 語だけなら、ふつうの形容詞と同じく名詞の **前** に置く。`by ~` や `in ~` などを連れて長くなると、名詞の **後ろ** に回る。

| 1 語（名詞の前） | ほかの語を連れる（名詞の後ろ） |
| --- | --- |
| `the uploaded file`（アップロードされたファイル） | `the file uploaded by the user`（ユーザーがアップロードしたファイル） |
| `the selected items`（選ばれた項目） | `the items selected in the list`（一覧で選んだ項目） |
| `a merged branch`（マージされたブランチ） | `a branch merged into main`（main にマージしたブランチ） |

ただし、`the errors found`（見つかったエラー）や `the people involved`（関わった人）のように、1 語でも名詞の後ろに来る言い方もある。迷ったら、後ろに置かれた過去分詞も前の名詞の説明として読めばよい。

::example{#uploaded-file}

:::note{tone="pitfall"}
6-4 の `File not found.` は、be 動詞を省いた **文**（ファイルが見つからなかった）。この節の `the file uploaded by the user` は **名詞のかたまり**（ユーザーがアップロードしたファイル）で、文の一部になる。どちらなのかの見分け方は 9-3 で扱う。
:::
