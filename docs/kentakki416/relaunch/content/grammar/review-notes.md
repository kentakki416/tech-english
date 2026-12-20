# 見直しの記録

文法の解説書・第 1 部（基礎編）の下書きについて、書いた後の見直しで直したことと、オーナーに特に見てほしい箇所をまとめる。ファイル名は章のディレクトリからの相対、`#` の後ろは設問のキーか例文の id。

## 目次

- [特に見てほしい箇所（上位 5 つ）](#特に見てほしい箇所上位-5-つ)
- [形について決めてほしいこと](#形について決めてほしいこと)
- [見直しのやり方](#見直しのやり方)
- [章ごとの記録](#章ごとの記録)

## 特に見てほしい箇所（上位 5 つ）

正解が 1 つに決まるか・説明が誤解を生まないかに直結する順に並べた。

| # | 箇所 | なぜ見てほしいか |
| ---: | --- | --- |
| 1 | **実際の英文で揺れる言い方を、正解と不正解に分けた設問**<br/>`phrasal-verbs/test.yaml#login-verb`・`phrasal-verbs/01-basics.md#login-page`（動詞の login）<br/>`prepositions/03-of-and-collocations.md#specific-to`（specific for）<br/>`prepositions/01-in-on-at.md#imports-at-top`（on the top of）<br/>`noun-phrases/02-a-and-the.md#an-api-key` と本文の表（a HTTP）<br/>`modal-strength/test.yaml#need-to-sign-in`（You ought to / You are to） | どれも書き言葉の決まりとしては正解が 1 つだが、実際の画面や文書では不正解にした言い方も見かける。「誤り」と言い切ってよいか、`accepted` に足すか、設問ごと替えるかを決めてほしい |
| 2 | **may / might / may not の読み分けと、助動詞の強さの順位**<br/>`modal-strength/03-may-might.md`（本文の「読み分けの手がかり」と may not の表）<br/>`modal-strength/04-practice.md`（will ＞ should ＞ may ＞ might / could の表）<br/>`modal-strength/02-must-should.md`（RFC 2119 / RFC 8174 の説明と大文字の MUST / SHOULD / MAY の表） | may の 2 つの意味の見分け方（主語が you で選べる行動なら許可、物なら可能性）と may not の 2 通りの読み方は傾向で、決まりではない。可能性の強さの順位も感覚的。RFC の説明は引用せずに言い換えたので、中身が正確かを見てほしい |
| 3 | **教えるための近道として単純にした説明**<br/>`sentence-core/01-subject-verb.md`（There は「形を整える語」、後ろの名詞が「意味の上の主語」）<br/>`present-simple-specs/01-why-present.md`（現在形の中心は「いつもそうなる」）<br/>`passive-voice/03-by-and-phrases.md`（used to の見分けは「主語が物なら使われる、人なら慣れている」）<br/>`prepositions/01-in-on-at.md`・`02-by-with-for.md`（前置詞の「絵」と基本の意味）<br/>`phrasal-verbs/03-particles.md`（小さな語の「向き」） | 中学生にも分かるように単純にした。どれも「多い」「手がかり」と添え、例外を本文か pitfall に書いたが、言い過ぎていないか、逆に例外の書き足りなさで誤解を生まないかを見てほしい |
| 4 | **時・条件のかたまりでは will を使わない、の言い方**<br/>`present-simple-specs/04-practice.md`（本文の表と pitfall、`cache-cleared-when`） | 例外として挙げたのは「when が『いつ〜するか』の意味で目的語になる場合」だけ。if が「〜かどうか」の意味のとき（`I don't know if it will work.`）も will を使うが、本文には書いていない。足すかどうか |
| 5 | **短い定型のメッセージの例文**<br/>`sentence-core/01-subject-verb.md#port-in-use`（Port 3000 is already in use.）<br/>`modal-strength/test.yaml#could-not-resolve`（Could not resolve host）<br/>`modal-strength/01-can-could.md#could-not-connect`、`noun-phrases/02-a-and-the.md#connect-database`（Could not connect to the database）<br/>`prepositions/04-practice.md#lockfile-up-to-date`（#371 で手順書の文に替えたので、この項目から外れた。D231） | 特定の製品の文を写したものではないが、短い定型なので、実在のツールのメッセージと言い回しがほぼ同じになっている。品質ゲートの G4（写していない）の確認で、このままでよいか、言い回しを変えるかを決めてほしい |

## 形について決めてほしいこと

| # | 決めること | 今の下書き | 推奨 |
| ---: | --- | --- | --- |
| F1 | 4 択の `sentence` に空所 `____` の無い問題を認めるか | 114 問中 59 問が空所の無い形（「この文の主語はどれ」「この文の意味として正しいもの」「この語の働きは」）。読む力を確かめる問題で、技術文書を読むための教材には欠かせない | 認める。画面は、空所が無ければ文をそのまま出し、`prompt_ja` を問いとして出す |
| F2 | 並べ替えのチップに句読点を付けるか | 文の切れ目を示して正解を 1 つに絞るために、`default,` / `start,` / `production.` のように付けたものがある（ピリオドは `passive-voice/01-basics.md#setting-ignored` だけ） | 付けてよい。採点は語の並びの比較なので影響しない |
| F3 | 読む節にも確認問題を 3〜4 問付けるか | 依頼の条件（各節 3 問以上）に合わせて、読む節にも 3〜4 問付けた。そのため読む節の目安は 9〜10 分で、分析の提言の「読む節 3〜5 分・確認問題は 1〜2 問か無し」より長い | 今のままにし、印（読む / 解く）は本文の量で分ける。短くしたくなったら、読む節の 4 問目を章末テストに移す |
| F4 | 設計書の形に足した項目（`kind` / `minutes` / `mistake_ja` / `goals_ja`、章末テストの `title` / `status`、構文図の `role` の一覧）を採るか | README の「設計書の形に足した項目」のとおり | 採る。package の Zod のスキーマに足す |

## 見直しのやり方

- 章を書き終えるたびに `validate.py` で形を検査した（YAML として読み込めるか、例文・設問の数、正解の番号の範囲、並べ替えの正解が渡す語の並べ替えか、本文が使ってよい記法だけか、など）。最後の結果は全 8 章で errors 0 / warnings 0、YAML の読み込みは 49 ファイル
- 検査スクリプトが誤りを見逃さないかを、わざと壊したコピー（正解の番号を範囲外に・並べ替えの語を変える・本文に引用やリンクを足す など）で確かめた。11 か所すべてを拾った
- 章ごとに、(1) 英文の文法・語法 (2) 例文の技術の内容 (3) 正解が 1 つに決まるか (4) 解説の正確さ (5) 和訳と英文の食い違い を読んで確かめた。第 2〜7 章は書いた後に、別の目（同じ Claude の本体）でもう一度全文を読んだ
- 章をまたいで、英文の重複・a と an・句動詞の代名詞の位置（`roll it back`）・助動詞と does の後ろの -s を、スクリプトで洗い出して確かめた。同じ節の図と例文が同じ文なのは意図どおりで、それ以外の誤りは無かった

## 章ごとの記録

### 第 1 章 文の骨組みを見つける（`sentence-core`）

#### 直したこと

| ファイル | 箇所 | 直したこと |
| --- | --- | --- |
| `03-strip-modifiers.md` | `flag-disabled` | `mistake_ja` が「よくある間違い」になっていなかった。「日本語の語順につられて this flag から始めてしまう」誤りの説明に書き直した |
| `01-subject-verb.md` | `find-subject` | 「is は単数だから 30 seconds は主語ではない」という説明をやめ、意味（of 30 seconds は timeout の説明）から説明した。`30 seconds is enough` は量をひとまとめにして単数で受ける言い方として成り立つため |

#### オーナーに見てほしい箇所

| ファイル | 箇所 | 理由 |
| --- | --- | --- |
| `01-subject-verb.md` | 図 `there-are`、本文の pitfall | `There` を「文の形を整える語」とし、何があるか（`two ways`）を「意味の上の主語」と呼んだ。文法書によっては `There` を形式上の主語と呼ぶ |
| `01-subject-verb.md` / `test.yaml` | `requests-require`、`each-service-writes` | `every` / `each of` を単数として扱うと説明した。書き言葉の決まりとしては正しいが、くだけた英語では複数で受ける例もある |
| `test.yaml` | `tool-updates` | 名詞の後ろの `that you installed earlier`（第 2 部で扱う関係代名詞）を含む文を出した。「補足を外して本体の動詞を探す」練習としては効くが、まだ習っていない形 |
| `02-three-patterns.md` | 本文の表 | SV / SVO / SVC の名前を出した（「覚えなくてよい」と添えた）。用語を最小限にする方針に照らして、名前ごと消すか |

### 第 2 章 名詞のかたまりと冠詞（`noun-phrases`）

#### 直したこと

| ファイル | 箇所 | 直したこと |
| --- | --- | --- |
| `02-a-and-the.md` | `first-matching-item` | `mistake_ja` が「first / last / same / only は必ず the と組む」と言い切っていた。`a first draft` のような言い方もあるので、「1 つに決まるときは the first … の形にする」に弱めた |

#### オーナーに見てほしい箇所

| ファイル | 箇所 | 理由 |
| --- | --- | --- |
| `02-a-and-the.md` | `an-api-key`、本文の a / an の表 | `an HTTP` を「エイチ」の読みを前提に正解にした。「ヘイチ」と読む話者は `a HTTP` と書くこともある。読み方が分かれる語として本文で挙げたのは SQL だけ |
| `02-a-and-the.md` | `a-then-the` | 「Issue の最初の書き込み」という場面で `a / The` に決まる設問。場面の説明（`context_ja` と `prompt_ja`）が画面で見えないと、`the / The` も成り立つ |
| `04-practice.md` | `click-the-save-button` | 「場面で 1 つに決まるので the」とした。画面に Save ボタンが複数あれば `a` も成り立つ |
| `03-plural-and-uncountable.md` | 本文 | `data` を「単数でも複数でも誤りではない」とした説明と、`storage` を数えない名詞の一覧に入れたこと（文脈によっては数える用法もある） |
| `04-practice.md` | 本文 | 「コミットメッセージ・変更履歴・ラベル・ログでは冠詞を省くことが多い」は慣習としての説明。冠詞を付けるチームもある |
| `test.yaml` | `useful-information-page` | `There is a lot of information on this useful page` も英語として成り立つ（意味は「この役に立つページには、情報がたくさんある」で、問題の和文と違う）。正解にはしていない |

### 第 3 章 仕様を書く現在形（`present-simple-specs`）

#### 直したこと

| ファイル | 箇所 | 直したこと |
| --- | --- | --- |
| `03-negation-questions.md` | `does-function-accept` | `mistake_ja` がよくある間違いを説明していなかった。「日本語の順につられて動詞を最後に置く」誤りの説明に書き換えた |
| `04-practice.md` | `cache-cleared-when` | 解説の「1 回だけのことなら、現在形ではなく will などで書く」が言い切りすぎだったので、「次の 1 回だけのことを言うなら、本体を will be cleared のように書くことが多い」に弱めた |

#### オーナーに見てほしい箇所

| ファイル | 箇所 | 理由 |
| --- | --- | --- |
| `01-why-present.md` | 本文 | 「英語の現在形の中心は『いつもそうなる』」は単純にした説明。「今の状態」の用法（`The file exists.`）には触れていない |
| `04-practice.md` | 本文の表と pitfall | 上位 5 つの #4 |
| `01-why-present.md` | `is-running` | ログ `INFO Server is running at ...` の冠詞を省いた書き方は、第 2 章の練習の節でしか説明していない |
| `02-third-person-s.md` | 本文 | 三人称の説明は「I・you 以外」の 1 行だけ。表に `We`（一人称の複数）を入れたので、説明が足りないと感じるかもしれない |

### 第 4 章 命令形と手順（`imperatives`）

#### 直したこと

| ファイル | 箇所 | 直したこと |
| --- | --- | --- |
| `04-practice.md` | `verify-container` | `Verify that the container is running with docker ps.` は「with docker ps」が running にかかるとも読めるので、`Run docker ps and verify that the container is running.` に変え、本文の説明も合わせた |
| `02-do-not-and-make-sure.md` | `never-share-key` | 和訳を英文に寄せた（「誰でも見られる場所」→「公開のチャンネル」） |
| `03-steps-and-conditions.md` | 本文 | 順番を入れ替えると「消せない」と書いていたのは言い過ぎ（OS による）なので、「サーバーがキャッシュを作り直してしまう、といったことが起きうる」に直した |
| `test.yaml` | `stop-container` | `mistake_ja` の理由（「後ろの you change につられて -s を付ける」）が成り立っていなかった（you change に -s は無い）。「空所の後ろの the container を主語だと思って Stops を選ぶ」誤りの説明に直した |
| `test.yaml` | `do-not-print-secrets` | `Do not print the secret values to logs` も同じ意味で成り立つので、`answers` に足した |

#### オーナーに見てほしい箇所

| ファイル | 箇所 | 理由 |
| --- | --- | --- |
| `01-basics.md` | 本文 | コミットメッセージを命令形で書く慣習を「広く使われている」と書き、過去形のチームもあると添えた |
| `02-do-not-and-make-sure.md` | 本文の表 | Avoid を「禁止というより強い勧め」、Never を「Do not より強い」とした |
| `04-practice.md` | `nit-rename` | `Nit:` を「直すかどうかは任せる細かい指摘」と説明した。チームによって使い方が違う |
| `04-practice.md` | `do-not-use-force` | まだ習っていない unless を、解説の中で説明して使っている |
| `02-do-not-and-make-sure.md` | `never-run-on-production` | `Never run the script on this production database` も英語として成り立つ（「この本番のデータベース」で、和文と少しずれる）。正解にはしていない |

### 第 5 章 助動詞で読む強さ（`modal-strength`）

#### 直したこと

| ファイル | 箇所 | 直したこと |
| --- | --- | --- |
| `01-can-could.md` | `cannot-recover` | `mistake_ja` から不自然な例（cann't）を消し、can be not と書いてしまう理由（日本語の「戻され・ない」の順）を書いた |
| `04-practice.md` | 本文 | should not の説明を「直すか、直さない理由を返す」に言い直した |
| `03-may-might.md` | `might-want-check` | 同じ意味の別の並び（check here for null）を `answers` に入れた |

#### オーナーに見てほしい箇所

| ファイル | 箇所 | 理由 |
| --- | --- | --- |
| `03-may-might.md` / `04-practice.md` / `02-must-should.md` | 本文 | 上位 5 つの #2 |
| `01-can-could.md` | `can-throw-meaning` | 「〜することがある」を正解にした。「投げることができる（能力）」とも読めるが、選択肢には入れていない |
| `04-practice.md` | `value-must-range` | 正解に shall も入れた。本文では教えていない語で、解説の中で RFC 2119 の SHALL として触れているだけ |
| `test.yaml` | `need-to-sign-in` | 正解は need / have だけ。`You are to sign in`（硬い言い方）と `You ought to sign in`（「〜すべき」で、和文の「必要がある」とは少しずれる）も文法上は入る。上位 5 つの #1 |

### 第 6 章 受動態（`passive-voice`）

`01-basics.md` は設計書の見本の 1 節を土台にした。見本から直したものは「見本から」と書く。

#### 直したこと

| ファイル | 箇所 | 直したこと |
| --- | --- | --- |
| `01-basics.md` | `setting-ignored`（見本から） | `This setting in production is ignored` という別の並びも文として成り立つので、渡す語の `production` を `production.`（ピリオド付き）にし、文末にしか置けないようにした |
| `01-basics.md` | 全体（見本から） | 見本に無かった `kind`・`minutes` と、3 問すべての `mistake_ja` を足した。本文の読み方の 3 つめに「誰がするかが大事でないことも多い」を足した |
| `01-basics.md` | `error-thrown` | `mistake_ja` の「has があるので受動態に見える」が不正確だった。「has thrown は能動態で、受動態なら has been thrown」に直した |
| `03-by-and-phrases.md` / `04-practice.md` | 設問のキー | 設問のキーが例文の id と同じだったものを変えた（`file-generated-by` など） |
| `04-practice.md` | `login-blocked`、`pr-blocked-by` | 和訳を英文の受動態の意味に近づけた（「遮断された」「#123 によって止められている」） |
| `04-practice.md` | `option-will-be-removed` | `mistake_ja` の理由づけが分かりにくかったので書き直した |
| `test.yaml` | `not-supported-on-windows` | yet の位置が違っても同じ意味になる並びが 3 通りあるので、`answers` を 3 つにした |
| `test.yaml` | `error-returned-when` | `mistake_ja` の誤答の例が不自然だったので書き直した |

#### オーナーに見てほしい箇所

| ファイル | 箇所 | 理由 |
| --- | --- | --- |
| `03-by-and-phrases.md` / `test.yaml` | `used-to-reviewing`、`team-used-to-json` | 見分け方は上位 5 つの #3。例文の `Most of our team is used to ...` は team を単数として扱っている（アメリカ英語の書き方） |
| `04-practice.md` | `error-occurred`、本文の pitfall | 「occur / happen / exist は受動態にしない」とした。`The token is expired` のように過去分詞を形容詞として使う言い方はあるので、expire は一覧に入れていない |
| `02-tenses-and-modals.md` | `file-was-deleted` | 正解に got deleted も入れた（Issue の文なので）。get + 過去分詞を説明するのは次の節で、順番が前後している |
| `04-practice.md` | 本文 | 「Fixed a crash. は We を省いた能動態、Crash fixed. は受動態」という見分け方が分かりやすいか |

### 第 7 章 前置詞の地図（`prepositions`）

#### 直したこと

| ファイル | 箇所 | 直したこと |
| --- | --- | --- |
| `01-in-on-at.md`・`_chapter.yaml`・`test.yaml` | 本文・目標・`start-in-10-seconds`・`expire-in-30` | 「in + 時間の長さ ＝ 〜後に」は言い過ぎ（`finished in 5 minutes` は「5 分で」）。「これから起きることに付けると〜後に」に絞り、終わったことの例を足した |
| `03-of-and-collocations.md` | 図 `of-structure` | segments に余計な項目が混ざっていたので消した |
| `03-of-and-collocations.md` | `number-of-items` | 例文の英文が第 3 章の例文（`Returns the number of items in the queue.`）と同じだったので、`Returns the number of open connections in the pool.` に替えた |
| `04-practice.md` | 設問のキー | 設問のキーが例文の id と同じだったものを変えた（`job-on-failure`、`return-instead-of`） |
| 全体 | 前置詞の 4 択・穴埋め | 2 つの前置詞が自然に成り立つ組み合わせ（on / at startup、at / on line、on / at port、in / on production など）は設問に使わなかった。成り立つ別の並びは `answers` に、別の正解は `accepted` に足した（`rely-on-it` に upon） |

#### オーナーに見てほしい箇所

| ファイル | 箇所 | 理由 |
| --- | --- | --- |
| `03-of-and-collocations.md` / `01-in-on-at.md` | `specific-to`、`imports-at-top` | 上位 5 つの #1 |
| `01-in-on-at.md` | `read-at-runtime` | 「環境変数は実行時に読まれる」は、ある 1 つのアプリの仕様として書いた。フレームワークによっては、環境変数をビルド時に埋め込むものがある |
| `02-by-with-for.md` | `fails-with-timeout` | 選択肢の中では with だけが正解。実際の英文では `fails due to a timeout` のような別の言い方も多い |
| `test.yaml` | `in-plain-text` | 「データの形式には in」と言い切っている。`as plain text` も自然だが、選択肢には入れていない |

### 第 8 章 句動詞（`phrasal-verbs`）

#### 直したこと

| ファイル | 箇所 | 直したこと |
| --- | --- | --- |
| `03-particles.md` | `rolled-out` | 設問の文が `We ____ it last week.` で、正解を入れると `We rolled out it` になり、この章で教える「代名詞は動詞と小さな語の間に挟む」に反していた。目的語を名詞の `the new dashboard` に替えた |
| `01-basics.md` | `shutting-down`、`log-in-again` | よく見る定型のログ・メッセージと言い回しが一致しうる文だったので、自作の言い回し（`Received SIGTERM. Shutting down after the current jobs finish.` など）に替え、本文の説明も合わせた |

#### オーナーに見てほしい箇所

| ファイル | 箇所 | 理由 |
| --- | --- | --- |
| `01-basics.md` / `test.yaml` | 本文の pitfall、`login-page`、`login-verb` | 上位 5 つの #1。本文は「自分で書くときは、動詞は 2 語」の言い方にした |
| `03-particles.md` | 本文の表 | 上位 5 つの #3。pitfall に `check out` の意味の幅を書いた |
| `02-object-position.md` | 本文の tip | 「学習者向けの英英辞典は `set something up` と `look into something` を書き分けている」とした。辞書によって書き方が違う |
| `test.yaml` | `setup-guide-fill` | 穴埋めの正解に `setup` と `set-up` の 2 つを入れた |
| `03-particles.md` | `opt-in-meaning` | `mistake_ja`（`on the settings page` の on を「有効にする」と読み違える）が、実際によくある間違いかは自信が無い |
