---
key: lists-and-insertions.parallel-lists
title: A, B, and C ── 何と何が並んでいるか
summary: 3 つ以上を並べるときは、ふつう A, B, and C か A, B and C と書き、最後の and・or の前のカンマ（Oxford comma）は、付ける書き手も付けない書き手もいる。並ぶものは同じ形のことが多いので、and・or のすぐ後ろの語の形を見て、前から同じ形のものを探す。並びの前後の語は、並んだもの全部に掛かることが多いが、近い 1 つにだけ掛かることもあるので、意味と前後の文で確かめる。カンマの後ろが、前の名詞の言い直しのこともある。
kind: read
minutes: 10
status: published
examples:
  - id: admins-create-update-delete
    source: api_reference
    context_ja: ユーザーの管理の API の説明
    en: "Admins can [[create, update, or delete]] any user in the organization."
    ja: "管理者は、組織のどのユーザーでも、作る・更新する・消すことができる。"
  - id: config-json-yaml-toml
    source: cli
    context_ja: コマンドのヘルプ
    en: "The `config` command reads [[JSON, YAML or TOML]] files."
    ja: "`config` コマンドは、JSON・YAML・TOML のどれかで書いたファイルを読む。"
  - id: cleanup-three-actions
    source: docs
    context_ja: 夜間の片付けのジョブの説明
    en: "The cleanup job [[deletes expired sessions, archives old logs, and sends a report]] to the team channel."
    ja: "片付けのジョブは、期限切れのセッションを消し、古いログをアーカイブし、チームのチャンネルに報告を送る。"
  - id: runner-faster-no-root
    source: changelog
    context_ja: 新しいランナーのリリースノート
    en: "The new runner [[is faster, cheaper, and does not need]] root access."
    ja: "新しいランナーは、速くて安く、root の権限が要らない。"
  - id: restarts-two-services
    source: changelog
    context_ja: メンテナンスのお知らせ
    en: "This update restarts [[two services, the scheduler and the worker]]."
    ja: "この更新では、2 つのサービス（スケジューラーとワーカー）を再起動する。"
  - id: arguments-respectively
    source: api_reference
    context_ja: 関数の引数の説明
    en: "The first and second arguments are the key and the value, [[respectively]]."
    ja: "1 つめと 2 つめの引数は、それぞれキーと値。"
figures:
  - id: create-update-delete-structure
    kind: sentence_diagram
    sentence: "Admins can create, update, or delete any user in the organization."
    segments:
      - { text: "Admins", role: subject, label_ja: "主語（3 つの動詞に共通）" }
      - { text: "can", role: modal, label_ja: "助動詞（3 つの動詞に共通）" }
      - { text: "create, update, or delete", role: verb, label_ja: "動詞の並び（or の後ろが動詞なので、前の動詞と並ぶ）" }
      - { text: "any user", role: object, label_ja: "何を（3 つの動詞に共通）" }
      - { text: "in the organization", role: modifier, label_ja: "どこの" }
    caption_ja: "この文で並んでいるのは 3 つの動詞。前の Admins can と、後ろの any user は、3 つの動詞のどれにも掛かる。"
exercises:
  - key: agent-loads-and-connects
    type: choice
    source: docs
    context_ja: エージェントの起動の説明
    prompt_ja: "起動したときにエージェントがすることとして、正しいものはどれですか。"
    sentence: "On startup, the agent loads the config file and the saved tokens and connects to the server."
    choices:
      - "設定ファイルを読み込み、保存したトークンがサーバーにつなぐ"
      - "設定ファイルと保存したトークンを読み込み、サーバーにつなぐ"
      - "設定ファイルと、保存したトークンと、サーバーを読み込む"
      - "設定ファイルと、サーバーにつなぐための保存したトークンを読み込む"
    answer: 1
    hint_ja: "「and・or のすぐ後ろの形から、何と何が並んでいるかを探す」の見出しを見直し、2 つの and のそれぞれで、すぐ後ろの語が名詞か動詞かを見る。"
    explanation_ja: "最初の and の後ろは the saved tokens（名詞）で、前の名詞の the config file と並び、2 つとも loads の「何を」。後ろの and の後ろは connects（-s の付いた動詞）で、前から同じ形の動詞を探すと loads がある。主語の the agent が、loads ... と connects to the server の 2 つの動詞のかたまりを共にする。「保存したトークンがサーバーにつなぐ」は、the saved tokens を connects の主語と読んだもの。tokens は複数なので、-s の付いた connects の主語にはならない。「サーバーを読み込む」は、connects to the server を、loads の「何を」の並びの 1 つと読んだもの。「サーバーにつなぐための保存したトークン」は、and connects を、tokens を説明する語と読んだもの。"
    mistake_ja: "2 つの and を同じ働きと読んで、the saved tokens and connects を 1 つのかたまりにしやすい。and のすぐ後ろが名詞か動詞かで、前の何と並ぶかが変わる。connects は動詞なので、同じ形の loads と並ぶ。"
  - key: maintenance-two-clusters
    type: choice
    source: changelog
    context_ja: メンテナンスのお知らせ
    prompt_ja: "メンテナンスで更新するものとして、正しいものはどれですか。"
    sentence: "During the maintenance window, we will upgrade two clusters, staging and production, and the shared cache."
    choices:
      - "staging と production の 2 つのクラスターと、共有のキャッシュ"
      - "2 つのクラスターのほかに、staging と production と、共有のキャッシュ"
      - "staging・production・共有のキャッシュの、3 つのクラスター"
      - "2 つのクラスターだけで、staging・production・共有のキャッシュは、そのクラスターの中身"
    answer: 0
    hint_ja: "「カンマの後ろが、前の名詞の中身のこともある」の見出しを見直し、数の語の two と、後ろに並ぶものの数を比べる。"
    explanation_ja: "staging と production は、クラスターの名前。two clusters の後ろのカンマからの staging and production は、2 つのクラスターの中身を言い直したもの、と読むのがふつう。数の two と、並んだ 2 つが合い、後ろのカンマで言い直しが閉じている。その後ろの and the shared cache は、名詞のかたまりで、前の two clusters と並ぶ upgrade の「何を」。更新するのは、2 つのクラスター（staging と production）と、共有のキャッシュ。「2 つのクラスターのほかに、staging と production」は、言い直しを、別のものの並びと読んだもの。「3 つのクラスター」は、two を読み落とし、共有のキャッシュもクラスターの並びに入れたもの。「2 つのクラスターだけ」は、and the shared cache までを言い直しと読んだもの。そう読むと、クラスターの中身が 3 つになり、two と合わない。"
    mistake_ja: "カンマで区切られたものを数えて、staging と production を、two clusters と別のものと読みやすい。前に数の語があり、その数だけ並び、後ろの語が前の名詞の種類に入る（staging・production はクラスターの名前）なら、前の名詞の言い直しと読むのがふつう。"
  - key: min-max-respectively
    type: choice
    source: cli
    context_ja: コマンドのオプションの説明
    prompt_ja: "`--max 10` を付けて起動したときの意味として、正しいものはどれですか。"
    sentence: "`--min` and `--max` set the smallest and largest number of workers, respectively."
    choices:
      - "ワーカーの数は、少なくても 10 から"
      - "ワーカーの数は、ちょうど 10"
      - "ワーカーの数は、多くても 10 まで"
      - "ワーカーの番号は、10 まで"
    answer: 2
    hint_ja: "「カンマの後ろが、前の名詞の中身のこともある」の見出しの後ろの、respectively の例文を見直し、2 つの並びを書いた順に組にする。"
    explanation_ja: "respectively（それぞれ）は、2 つの並びを書いた順に組にする。前の --min が smallest（いちばん小さい数）に、後ろの --max が largest（いちばん大きい数）に当たる。--max 10 は、ワーカーの数のいちばん大きい値を 10 にするので、ワーカーは多くても 10。「少なくても 10 から」は、組を逆の順に取り、--max を smallest に当てたもの。「ちょうど 10」は、respectively を読み落とし、--max が、いちばん小さい数といちばん大きい数の両方を決める、と読んだもの。「ワーカーの番号」は、number of workers（ワーカーの数）を、ワーカーに付けた番号と読んだもの。"
    mistake_ja: "respectively を読み落として、--min と --max のどちらも、いちばん小さい数といちばん大きい数の両方を決める、と読みやすい。respectively があると、前の並びと後ろの並びを、書いた順に、前は前と、後ろは後ろと組にする。"
  - key: bot-three-abilities
    type: reorder
    source: docs
    context_ja: リポジトリのボットの説明
    prompt_ja: "「このボットは、issue にラベルを付け、プルリクエストを閉じ、報告を投稿できる。」という意味になるように並べ替えてください。"
    tokens: ["pull", "The", "post", "issues,", "can", "and", "reports.", "label", "bot", "requests,", "close"]
    answers:
      - ["The", "bot", "can", "label", "issues,", "close", "pull", "requests,", "and", "post", "reports."]
      - ["The", "bot", "can", "close", "pull", "requests,", "label", "issues,", "and", "post", "reports."]
    hint_ja: "「3 つ以上は、ふつう A, B, and C の形で並べる」の見出しを見直し、カンマの付いた語とピリオドの付いた語から、並びの区切りと終わりを探す。"
    explanation_ja: "主語の The bot と助動詞の can の後ろに、3 つの動詞のかたまり（label issues・close pull requests・post reports）を並べる。3 つ以上の並びは、ふつう最後の 1 つの前にだけ and を置き、ほかはカンマで区切る。カンマの付いた issues, と requests, が、並びの区切り。ピリオドの付いた reports. が文の終わりなので、and の後ろは post reports。can は 3 つの動詞のどれにも掛かる。1 つめと 2 つめを入れ替えた The bot can close pull requests, label issues, and post reports. も、同じ意味なので正解。"
    mistake_ja: "and を、1 つめと 2 つめの動詞のかたまりの間に置きやすい。3 つの並びでは、and は最後の 1 つ（ピリオドの付いた reports. の post）の前に置くことが多い。"
---

## 3 つ以上は、ふつう A, B, and C の形で並べる

2 つを並べるときは `A and B`（A と B）・`A or B`（A か B）。3 つ以上を並べるときは、ふつうは最後の 1 つの前にだけ and・or を置き、ほかはカンマで区切る。箇条書きに近い所では、`Supported: JSON, YAML, TOML` のように and・or を置かずにカンマだけで並べることも、`A and B and C` と and を重ねることもある。

| 書かれている形 | 読み方 |
| --- | --- |
| `A, B, and C` / `A, B and C` | A と B と C（全部） |
| `A, B, or C` / `A, B or C` | A か B か C（ふつう、どれを選んでもよい） |
| `A, B, and/or C` | どれか 1 つでも、いくつでもよい |

最後の and・or の前のカンマは Oxford comma（serial comma）と呼ぶ。付ける書き手も、付けない書き手もいて、文書ごとの書き方の決まりでそろえていることが多い。付いていなくても、ふつうは意味は変わらない。not の後ろで or が並ぶときは、25-1 の読み方になる。

::figure{#create-update-delete-structure}

::example{#admins-create-update-delete}

管理者にできることは、作る・更新する・消すの 3 つ。どれについても、相手は組織のどのユーザーでもよい。

## and・or のすぐ後ろの形から、何と何が並んでいるかを探す

並ぶものは、同じ形（名詞・動詞・-ing・形容詞・文）にそろえることが多い。だから、**and・or のすぐ後ろの語の形を見て、前から同じ形の語を探す** と、並びの始まりが分かることが多い。

::example{#config-json-yaml-toml}

or の後ろの TOML は名詞。前から名詞を探すと JSON・YAML があり、3 つが後ろの files に掛かる。最後の or の前にカンマが無いが、3 つの並びと読む。

::example{#cleanup-three-actions}

and の後ろの sends は、-s の付いた動詞。前から同じ形を探すと deletes と archives があり、3 つの動詞のかたまりが、主語の The cleanup job を共にする。

::example{#runner-faster-no-root}

形がそろっていない並びもある。and の後ろの does not need は動詞のかたまりで、すぐ前の faster・cheaper（形容詞）とは形が違う。前から動詞を探すと is があり、`is faster, cheaper` と `does not need root access` の 2 つのかたまりが並んでいる、と読む。

## 並びの前後の語が、どこまで掛かるか

並びの前の主語・助動詞や、後ろの「何を」は、並んだもの全部に掛かることが多い。前に付く形容詞や、後ろの前置詞のかたまりは、全部に掛かることも、いちばん近い 1 つにだけ掛かることもあり、形だけでは決まらない。意味が通るかと、前後の文で確かめる。

| 並び | 掛かり方 |
| --- | --- |
| `Admins can create, update, or delete any user.` | Admins can と any user は、3 つの動詞のどれにも掛かる |
| `read and write access` | access は read と write の両方に掛かる（読む権限と書く権限） |
| `deletes ..., archives ..., and sends a report to the team channel` | to the team channel は、意味から sends a report にだけ掛かる（セッションをチャンネルに消す、とは読めない） |
| `new users and admins` | new が admins にも掛かるか（新しい管理者だけか、管理者の全部か）は、この形だけでは決まらない |

## カンマの後ろが、前の名詞の中身のこともある

::example{#restarts-two-services}

two services の後ろのカンマからの the scheduler and the worker は、3 つめ・4 つめのサービスではなく、2 つのサービスの中身を言い直したもの。数の two と、後ろに並んだ 2 つが合い、スケジューラーもワーカーもサービスの名前。数の語があっても、後ろの語が前の名詞の種類に入るかを、意味で確かめる。`The stack has two web servers, a database, and a cache.` は、two の後ろに 2 つ並ぶが、データベースとキャッシュは web サーバーの種類に入らないので、3 つの並び。数の語が無いときは、並びの 1 つか、前の名詞の言い直しかを、意味と前後の文で判断する。

::example{#arguments-respectively}

respectively（それぞれ）は、2 つの並びを、書いた順に組にする。1 つめの引数がキー、2 つめの引数が値。

:::note{tone="pitfall"}
カンマの数で、並んでいるものを数えない。項目の中に and が入る（`read and write access`）、カンマの後ろが前の名詞の言い直し（`two services, the scheduler and the worker`）、カンマで挟んだ差し込み（27-2）、といった形があるため。and・or のすぐ後ろの形から、何と何が並んでいるかを先に探してから数える。
:::
