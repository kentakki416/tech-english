---
key: passive-voice.practice
title: 練習：be 動詞を省いた受動態と、能動・受動の読み替え
summary: エラーメッセージや通知では、File not found.（ファイルが見つからなかった）のように be 動詞を省いた受動態が多い。省かれた語を補って読む練習と、受動態のまとめの練習をする。
kind: practice
minutes: 10
status: published
examples:
  - id: config-not-found
    source: error_message
    en: "Error: Config file [[not found]]: ./app.config.json"
    ja: "エラー：設定ファイルが見つからない：./app.config.json"
  - id: login-blocked
    source: log
    en: "WARN Login attempt [[blocked]]: too many failed attempts from 203.0.113.7"
    ja: "警告：ログインの試みが遮断された。203.0.113.7 からの失敗が多すぎる"
  - id: files-updated
    source: cli
    context_ja: 同期のコマンドの出力
    en: "3 files [[updated]], 1 file [[deleted]]."
    ja: "3 つのファイルが更新され、1 つのファイルが削除された。"
  - id: fixed-a-crash
    source: changelog
    context_ja: リリースノートの「修正」の項目
    en: "[[Fixed]] a crash when the input file is empty."
    ja: "入力ファイルが空のときに落ちる不具合を直した。"
  - id: pr-blocked-by
    source: pull_request
    context_ja: PR の説明
    en: "This PR [[is blocked by]] #123, so it [[can't be merged]] yet."
    ja: "この PR は #123 によって止められている（#123 が先に終わる必要がある）ので、まだマージできない。"
exercises:
  - key: request-rejected-full
    type: choice
    source: error_message
    prompt_ja: "Request rejected. の省かれた語を補った形として、正しいものはどれですか。"
    sentence: "Invalid token. Request rejected."
    choices:
      - "The request rejected something."
      - "Please reject the request."
      - "The request was rejected."
      - "The request will reject."
    answer: 2
    hint_ja: "`rejected` の後ろに「何を」があるかを見る。「短いメッセージは be 動詞を省く」の表で、省かれた語を補うとどうなるかを確かめる。"
    explanation_ja: "短いメッセージでは、主語の冠詞（The）と be 動詞（was）が省かれる。rejected の後ろに「何を」が無いので、リクエストは拒否「された」側で、補うと The request was rejected.（リクエストは拒否された）。「The request rejected something.」は「リクエストが何かを拒否した」、「The request will reject.」は「リクエストが（これから）拒否する」という能動態、「Please reject the request.」は「拒否してください」という命令の文。"
    mistake_ja: "Request が文の頭にあるので、リクエストがした動作（能動態）だと思いやすい。過去分詞の後ろに「何を」が無ければ、be 動詞が省かれた受動態を疑う。"
  - key: fixed-memory-leak
    type: choice
    source: changelog
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Fixed a memory leak in the image resizer."
    choices:
      - "画像の縮小の処理に、メモリリークが見つかった"
      - "画像の縮小の処理にあったメモリリークを直した"
      - "画像の縮小の処理が、メモリリークを直すようになった"
      - "画像の縮小の処理のメモリリークを、これから直す予定"
    answer: 1
    hint_ja: "`Fixed` の後ろに「何を」が続いているかを確かめ、「後ろに『何を』があれば、受動態ではない」の表のどちらの行に当たるかを考える。主語が省かれているなら、誰が直したのかも考える。"
    explanation_ja: "Fixed の後ろに a memory leak（何を）があるので、これは受動態ではなく、We fixed ... の We を省いた能動態の過去形。リリースノートの項目でよく見る形。「メモリリークが見つかった」は直したことが書かれていない、「メモリリークを直すようになった」は処理が直す側になっている、「これから直す予定」は will fix の意味。"
    mistake_ja: "-ed の形を見ると何でも受動態だと思いやすい。過去分詞（または過去形）の後ろに「何を」が続いていれば、主語を省いた能動態の文。"
  - key: error-occurred
    type: choice
    source: error_message
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "An unexpected error ____ while saving the file."
    choices: ["was occurred", "is occurred", "has been occurred", "occurred"]
    answer: 3
    hint_ja: "エラーが自分で起きたのか、誰かに起こされたのかを考える。`occur` が「何を」を取る動詞かどうかで、受動態にできるかが決まる。"
    explanation_ja: "occur（起きる）は「何を」を取らない動詞なので、受動態にできない。エラーは自分で「起きた」ので、過去形の occurred。was occurred・is occurred・has been occurred はどれも受動態の形で、誤り。"
    mistake_ja: "日本語の「エラーが発生した」を「発生させられた」と考えて、was occurred としやすい。occur / happen / exist / arrive のように「何を」を取らない動詞は、受動態にしない。"
  - key: option-will-be-removed
    type: reorder
    source: changelog
    prompt_ja: "「このオプションは v3 で削除される。」という意味になるように並べ替えてください。"
    tokens: ["removed", "in", "This", "will", "v3", "be", "option"]
    answers:
      - ["This", "option", "will", "be", "removed", "in", "v3"]
    hint_ja: "削除される側を主語にする。6-2 の「助動詞 + be + 過去分詞」で助動詞の付いた受動態の語の順を確かめ、「v3 で」に当たるかたまりはその後で置き場所を考える。"
    explanation_ja: "削除される側の This option を主語にし、will → be → removed（助動詞 + be + 過去分詞）で「これから削除される」。in v3（v3 で）は最後に置く。"
    mistake_ja: "will removed のように be を抜かしやすい。助動詞の後ろには動詞の原形が要るので、will removed は文の形にならない。助動詞の付いた受動態は、助動詞と過去分詞の間に be を挟む。"
  - key: can-be-overridden
    type: fill_blank
    source: docs
    prompt_ja: "能動態の文 You can override this value with a flag. を受動態に書き換えます。空所に入る語を入れてください（3 語）。"
    sentence: "This value ____ with a flag."
    accepted: ["can be overridden"]
    hint_ja: "能動態の文の「何を」を主語にし、`can` をどう残すかを「能動態と受動態の読み替え」の表で確かめる。`override` の過去分詞の綴りにも気を付ける。"
    explanation_ja: "能動態の目的語（this value）を受動態の主語にし、can override を can be overridden（上書きできる）にする。override の過去分詞は overridden。する側の you は、誰でもよいので書かない。"
    mistake_ja: "過去分詞を overrided としたり、d を 1 つ落として overriden としたりしやすい。override は ride と同じ変化で、過去分詞は overridden（d が 2 つ）。"
---

## 短いメッセージは be 動詞を省く

エラーメッセージ・通知・ログは短くしたいので、主語の冠詞（`The`）と be 動詞を省くことが多い。過去分詞が残るので、**受動態として補って読む**。

| 書かれている形 | 補った形 | 意味 |
| --- | --- | --- |
| `File not found.` | `The file was not found.` | ファイルが見つからなかった |
| `Access denied.` | `Access was denied.` | アクセスが拒否された |
| `Changes saved.` | `The changes were saved.` | 変更が保存された |
| `Connection refused.` | `The connection was refused.` | 接続が拒否された |

::example{#config-not-found}

::example{#login-blocked}

::example{#files-updated}

## 後ろに「何を」があれば、受動態ではない

リリースノートの項目は、`Fixed ...` や `Added ...` のように -ed で始まることが多い。これは受動態ではなく、`We fixed ...` の `We` を省いた能動態の過去形。見分け方は、**後ろに「何を」があるかどうか**。

| 文 | 後ろに「何を」 | 読み方 |
| --- | --- | --- |
| `Fixed a crash.` | ある（a crash） | （私たちは）不具合を直した |
| `Crash fixed.` | 無い | 不具合が直された |

短いメッセージでは、語の順も目安になる。名詞の後ろの -ed の語は、be 動詞を省いた受動態のことが多い。文の頭の -ed の語は、`Fixed a crash.` のように「何を」が続けば主語を省いた能動態。`Removed in v2.`（`This option was removed in v2.` を短くした形）のように「何を」が続かなければ、受動態のことが多い。目安になるのは、後ろに「何を」があるかどうか。ただし、コミットメッセージの `Moved to lib/.` は、「何を」が続かないが、主語と「何を」（移したファイル）を省いた能動態の「lib/ に移した」とも読める。受動態の「lib/ に移された」と読んでも意味はほとんど変わらないので、迷ったら変更の内容から決めてよい。

::example{#fixed-a-crash}

## 能動態と受動態の読み替え

| 能動態（する側が主語） | 受動態（される側が主語） |
| --- | --- |
| `The admin disabled the account.` | `The account was disabled (by the admin).` |
| `You can change this value.` | `This value can be changed.` |
| `We will rename this flag in v4.` | `This flag will be renamed in v4.` |

能動態の「何を」が、受動態の主語になる。時制と助動詞はそのまま be の側に移す。

::example{#pr-blocked-by}

:::note{tone="pitfall"}
`occur`（起きる）・`happen`（起きる）・`exist`（ある）のように「何を」を取らない動詞は、受動態にしない。`An error was occurred.` は誤りで、`An error occurred.` が正しい。

エラーメッセージの `The token is expired.`（トークンは期限切れになっている）は受動態ではない。`expire`（期限が切れる）もふつうは「何を」を取らない動詞で、`expired` はここでは「期限切れの」という状態を表す語として使われている（`The token has expired.` とも書く）。
:::
