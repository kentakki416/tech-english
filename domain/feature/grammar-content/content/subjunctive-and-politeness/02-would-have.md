---
key: subjunctive-and-politeness.would-have
title: would have と should have ── 過去の、しなかったことを言う
summary: If + had + 過去分詞, would have + 過去分詞 は、過去の事実と違うことを仮に置いて、その時どうなっていたかを言うことが多い。そのときの事実は if の中の逆で、実際にはしなかった・起きた。障害の振り返りでは、should have（すべきだった）・could have（できた）で、実際にはしなかったことを書くことが多い。might have・could have は、分からない過去のことを推し量るときにも使う。'd の後ろが過去分詞なら had、原形か have なら would（原形と過去分詞が同じ形の動詞は、前後の形で決める）。
kind: read
minutes: 10
status: published
examples:
  - id: test-would-have-caught
    source: pull_request
    context_ja: 不具合を直す PR の説明
    en: "If we [[had added]] a test for the empty list, we [[would have caught]] this bug before the release."
    ja: "空のリストのテストを足していれば、リリースの前にこの不具合に気づけていた。"
  - id: alert-would-not-have-lasted
    source: docs
    context_ja: 障害の振り返り
    en: "The outage [[would not have lasted]] two hours if the alert [[had fired]]."
    ja: "アラートが鳴っていれば、障害は 2 時間も続かなかった。"
  - id: staging-would-have-caught
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Running this on staging first [[would have caught]] the missing index."
    ja: "先にステージングで流していれば、インデックスが無いことに気づけた。"
  - id: should-have-rolled-back
    source: docs
    context_ja: 障害の振り返り
    en: "We [[should have rolled back]] as soon as the error rate went up."
    ja: "エラー率が上がったら、すぐにロールバックすべきだった。"
  - id: might-have-timed-out
    source: chat
    context_ja: 不具合の調べのやりとり
    en: "The request [[might have timed out]] before the server responded."
    ja: "サーバーが応える前に、リクエストがタイムアウトしたのかもしれない。"
  - id: wed-checked-wed-have
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[If we'd checked]] the return value, [[we'd have seen]] the error."
    ja: "戻り値を確かめていれば、エラーに気づけていた。"
figures:
  - id: would-have-structure
    kind: sentence_diagram
    sentence: "If we had added a test, we would have caught this bug."
    segments:
      - { text: "If", role: connector, label_ja: "もし" }
      - { text: "we", role: subject, label_ja: "主語" }
      - { text: "had added", role: verb, label_ja: "had + 過去分詞（過去の事実と違う）" }
      - { text: "a test,", role: object, label_ja: "何を" }
      - { text: "we", role: subject, label_ja: "本体の主語" }
      - { text: "would have", role: modal, label_ja: "〜していただろう" }
      - { text: "caught", role: past_participle, label_ja: "過去分詞" }
      - { text: "this bug.", role: object, label_ja: "何を" }
    caption_ja: "if の中の had + 過去分詞と、本体の would have + 過去分詞で、過去の事実と違うことを仮に置いている。事実は「テストを足さず、気づけなかった」。"
exercises:
  - key: migration-transaction-rolled-back
    type: choice
    source: docs
    context_ja: 障害の振り返り
    prompt_ja: "この文から分かる事実はどれですか。"
    sentence: "If the migration had run in a transaction, the failed step would have been rolled back."
    choices:
      - "マイグレーションはトランザクションの中で流れたので、失敗した手順は元に戻った"
      - "マイグレーションがトランザクションの中で流れたかは分からないが、失敗した手順は元に戻ったかもしれない"
      - "マイグレーションはトランザクションの中で流れたが、失敗した手順は元に戻らなかった"
      - "マイグレーションはトランザクションの中で流れず、失敗した手順は元に戻らなかった"
    answer: 3
    hint_ja: "この節の最初の表で、had + 過去分詞と would have + 過去分詞の行の、右の列を見る。"
    explanation_ja: "if の中は had run（had + 過去分詞）、本体は would have been rolled back（would have + 過去分詞）で、過去の事実と違うことを仮に置いた文。事実は if の中の逆で、マイグレーションはトランザクションの中で流れず、そのため失敗した手順は元に戻らなかった（ロールバックされなかった）。「流れたので、元に戻った」は、仮に置いたことを事実と読んだもの。「流れたかは分からないが、元に戻ったかもしれない」は、would have を might have の推し量りと読んだもの。障害の振り返りで、書き手はマイグレーションがどう流れたかを知っていて、その逆を仮に置いている。「流れたが、元に戻らなかった」は、if の中を事実と読み、本体だけを逆にしたもの。"
    mistake_ja: "had run を見て、マイグレーションはトランザクションの中で流れたと読みやすい。振り返りの If + had + 過去分詞は、書き手が知っている過去の事実と違う仮定で、実際には流れていない。"
  - key: should-have-checked-setting
    type: fill_blank
    source: docs
    context_ja: 障害の振り返り
    prompt_ja: "「リリースの前に、この設定を確かめるべきだった。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "We ____ have checked this setting before the release."
    accepted: ["should"]
    hint_ja: "この節の「should have・could have」の見出しの表で、和文の「〜べきだった」に合う行を探す。"
    explanation_ja: "和文の「確かめるべきだった」は、その時にすべきだったのに、実際には確かめなかったこと。should have + 過去分詞の should が入る。「could」を入れると「確かめられた（のに）」、「would」を入れると「確かめていただろう」で、どちらも「べきだった」にならない。「must」を入れた must have checked は「確かめたにちがいない」と過去のことを推し量る形で、確かめなかったことを言わない。"
    mistake_ja: "「〜べき」から must を入れやすい。must have + 過去分詞は「〜したにちがいない」で、過去にすべきだったのにしなかったことは should have で言う。"
  - key: job-timed-out-report-sent
    type: reorder
    source: docs
    context_ja: 夜間のジョブの報告
    prompt_ja: "「ジョブがタイムアウトしていなければ、レポートは昨夜のうちに送られていた。」という意味になるように並べ替えてください。"
    tokens: ["the", "out,", "would", "If", "sent", "job", "had", "last", "been", "report", "not", "timed", "night.", "the", "have"]
    answers:
      - ["If", "the", "job", "had", "not", "timed", "out,", "the", "report", "would", "have", "been", "sent", "last", "night."]
    hint_ja: "この節の最初の表で、過去の事実と違う仮定の行の形を確かめ、カンマの付いた語までを if のかたまりにする。"
    explanation_ja: "if のかたまりは If the job had not timed out,（ジョブがタイムアウトしていなければ）で、had + not + 過去分詞。本体は the report would have been sent last night（レポートは昨夜送られていた）で、would have に受け身の been + 過去分詞（6-2）を続ける。事実は、ジョブがタイムアウトし、レポートは昨夜のうちに送られなかった。not を本体に回した If the job had timed out, the report would not have been sent last night. も語からは組めるが、「タイムアウトしていたら、送られなかった」になり、和文と合わない。"
    mistake_ja: "和文の「〜していなければ」の打ち消しを本体に回して、would not have been sent としやすい。打ち消しは if のかたまりの中にあるので、had の後ろに not を置く。"
  - key: queue-wed-avoided
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "If we'd used a queue here, we'd have avoided the timeouts."
    choices:
      - "ここでキューを使ったので、タイムアウトを避けられた"
      - "ここでキューを使わなかったので、タイムアウトが起きた"
      - "ここでキューを使えば、これからはタイムアウトを避けられる"
      - "ここでキューを使ったが、タイムアウトは避けられなかった"
    answer: 1
    hint_ja: "この節の「'd は had か would か」の見出しの表で、2 つの 'd の後ろの語を確かめる。"
    explanation_ja: "if のかたまりの we'd は、後ろが used（過去分詞）なので had。本体の we'd は、後ろが have avoided なので would。If we had used a queue here, we would have avoided the timeouts. で、レビュアーはコードを見て、ここでキューを使っていないことを知っているので、過去の事実と違う仮定。事実は、ここでキューを使わず、タイムアウトが起きた。「使ったので、避けられた」は、仮に置いたことを事実と読んだもの。「使えば、これからは避けられる」は、if のかたまりの we'd を would と読み、これからの話にしたもの。「使ったが、避けられなかった」は、if の中を事実と読み、本体だけを逆にしたもの。"
    mistake_ja: "if のかたまりの we'd を would と読み、「キューを使えば」とこれからの話に読みやすい。'd の後ろが used（過去分詞）なら had。レビュアーはコードを見て、ここでキューを使っていないことを知っているので、過去の事実と違う仮定。"
---

## If + had + 過去分詞 ── 過去の事実と違う仮定

22-1 の過去形の if は、今の事実と違うことを仮に置くことが多かった。過去の事実と違うことを仮に置くときは、if の中を **had + 過去分詞**、本体を **would have + 過去分詞**（could have・might have も使う）にする。

::example{#test-would-have-caught}

::figure{#would-have-structure}

事実は if の中の逆。空のリストのテストは足しておらず、リリースの前にこの不具合に気づけなかった（リリースの後に見つかった）。不具合を直す PR は、この形で、足すテストの理由を書くことが多い。

| 書かれている形 | 時と事実 |
| --- | --- |
| `If` + 過去形, `would` + 原形 | 今・これからのこと。事実は if の中の逆で、今そうなっていないことが多い（22-1） |
| `If` + `had` + 過去分詞, `would have` + 過去分詞 | 過去のこと。事実は if の中の逆で、その時そうしなかった・そうならなかったことが多い |

どちらも、書き手が事実を知っていて、その逆を仮に置いたときの読み方。書き手が事実を知らずに推し量っているときは、22-1 の最後の見出しのとおり、逆にしない。

::example{#alert-would-not-have-lasted}

if のかたまりは、後ろに置くこともある。事実は、アラートが鳴らず、障害が 2 時間続いたこと。この文の would not have + 過去分詞は「〜しなかっただろう」で、事実は「〜した」。

if の中が had + 過去分詞で、本体が would + 原形なら、過去の事実と違うことを仮に置いて、その結果を今のこととして言っている。`If we had used a queue, we would not be seeing these timeouts now.`（キューを使っていれば、今このタイムアウトは起きていない）の事実は、キューを使わず、今タイムアウトが起きていること。仕様書などの書き言葉では、if を省いて had を文の頭に出し、`Had we added a test, we would have caught this.` と書くこともある。意味は If we had added a test, ... と同じ。

## if の無い would have

22-1 の would と同じく、仮に置いたことを主語に入れて、if を書かないことも多い。

::example{#staging-would-have-caught}

仮に置いたことは、主語の Running this on staging first（先にステージングで流すこと）。事実は、先にステージングで流さず、インデックスが無いことに気づけなかった。

## should have・could have ── 振り返りで、しなかったことを言う

| 書かれている形 | 意味と事実 |
| --- | --- |
| `should have` + 過去分詞 | 〜すべきだった。しなかったことが多い |
| `could have` + 過去分詞 | 〜できた（のに）。しなかったことが多い |
| `would have` + 過去分詞 | 〜していただろう。しなかった・そうならなかったことが多い |

::example{#should-have-rolled-back}

障害の振り返りは、should have で、その時にすべきだったことを書き、次から直すことにつなげる。事実は、エラー率が上がっても、すぐにはロールバックしなかった。5-2 の should（〜したほうがよい・〜のはず）は、今とこれからのことを言う。すべきだった、の意味の should have + 過去分詞は、もう終わった過去のことで、今からはできない。

:::note{tone="pitfall"}
might have・could have + 過去分詞は、「（分からないが）〜したのかもしれない」と、過去のことを推し量るときにも使う。事実と違う仮定か推し量りかは、主語では決めない。if の仮定があるか、実際にどうだったかを書き手が知っているかを、前後の文で読み分ける。`We could have caught this in review.` のように、起きたことを振り返っているなら、しなかったことが多い。`We might have missed a warning; we're still checking.`（警告を見落としたのかもしれない。まだ調べている）のように、まだ調べているなら、推し量り。
:::

::example{#might-have-timed-out}

書き手は、リクエストがタイムアウトしたかどうかを、まだ知らない。考えられる原因の 1 つを挙げている。事実と違う仮定ではないので、「タイムアウトしなかった」と逆にして読まない。

should have + 過去分詞も、`The deploy should have finished by now.`（デプロイはもう終わっているはず）のように、5-2 の「〜のはず」を過去に向けて使うことがある。起きたことを振り返っているなら「すべきだった」、まだ確かめていない動きを言っているなら「〜したはず」と読むことが多い。would have + 過去分詞も、`You would have received a confirmation email when you signed up.`（登録のときに、確認のメールを受け取っているはず）のように、起きたはずのことを推し量って言うことがある。「受け取らなかった」と逆にして読まない。

## 'd は had か would か

had と would は、どちらも 'd と短く書く。多くは後ろの語で見分けられる。

| 'd の後ろ | 'd は |
| --- | --- |
| 過去分詞（`checked`・`added`） | had（`If we'd checked ...`） |
| 原形か `have`（`rename`・`have seen`） | would（`we'd have seen ...`） |

::example{#wed-checked-wed-have}

if のかたまりの we'd は後ろが checked（過去分詞）なので had、本体の we'd は後ろが have seen なので would。If we had checked ..., we would have seen ... と同じ。

set・run・put のように、原形と過去分詞が同じ形の動詞では、後ろの語だけでは決まらない。`If we'd set a timeout, the job would have stopped.` は、本体が would have + 過去分詞の過去の仮定なので、if のかたまりの 'd は had（had set）。`If the job hung again, we'd set a timeout.` は、if の中が過去形の仮定の本体なので、'd は would（would set）。if のかたまりの中か本体か、前後の形で決める。

`You'd better ...`（〜したほうがいい）の 'd は had（had better）、`I'd rather ...`（できれば〜したい）の 'd は would（would rather）。どちらも決まった形として覚える。
