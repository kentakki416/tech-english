---
key: negation-scope.practice
title: 練習：打ち消しと「だけ」の範囲を読む
summary: 打ち消しのある文は、打ち消す語（not・no・never・only・no longer）を見つけ、それがどこまで掛かるか（全部か一部か・動詞か理由か・どの語を限るか・いつからか）を決めてから、当てはまるものと当てはまらないものを書き出す。all ... not・not ... because・動詞の前の only のように、形だけでは決まらない文は、数や次の文で決める。
kind: practice
minutes: 10
status: published
examples:
  - id: sso-not-every-plan
    source: docs
    context_ja: 料金のプランの説明
    en: "Single sign-on is [[not available on every plan]]. It is included in the Business plan and above."
    ja: "シングルサインオンは、どのプランでも使えるわけではない。Business のプランと、それより上のプランに含まれる。"
  - id: proxy-never-logs-bodies
    source: docs
    context_ja: プロキシの、ログに残すものの説明
    en: "The proxy [[never]] logs request bodies, [[not even]] in debug mode."
    ja: "プロキシは、リクエストの本文を、どんなときもログに残さない。デバッグのモードでも残さない。"
  - id: approved-not-because-tests
    source: code_review
    context_ja: PR のレビューのコメント
    en: "I [[didn't approve this because the tests pass]]. I approved it because the change is small and easy to revert."
    ja: "承認したのは、テストが通るからではない。変更が小さく、元に戻しやすいからだ。"
  - id: summary-emails-no-longer
    source: changelog
    context_ja: メールの通知の変更のお知らせ
    en: "Weekly summary emails are [[no longer]] sent by default. You [[will not]] get them [[until]] you turn them on in your settings."
    ja: "週のまとめのメールは、もう既定では送られない。設定でオンにするまでは届かない。"
exercises:
  - key: backups-default-not-all
    type: choice
    source: docs
    context_ja: ストレージの自動のバックアップの説明
    prompt_ja: "この説明から言えるものはどれですか。"
    sentence: "Automatic backups are not turned on by default, and not all storage classes support them."
    choices:
      - "自動のバックアップは、どの設定でも使えず、対応している保存の種類も無い"
      - "自動のバックアップは、既定で動いていて、一部の保存の種類だけが対応していない"
      - "自動のバックアップは、既定では動いておらず、対応していない保存の種類もある"
      - "自動のバックアップは、既定では動いておらず、どの保存の種類も対応していない"
    answer: 2
    hint_ja: "「打ち消しの物差し」の表で、by default と not all の行を見直す。"
    explanation_ja: "not turned on by default は「既定ではオンになっていない」で、打ち消しているのは by default（既定で）の方。オンにすれば使える。not all storage classes support them は「全部の保存の種類が対応しているわけではない」で、対応している種類もあるが、していない種類もある。「どの設定でも使えず、対応している保存の種類も無い」は、not を by default の外まで広げ、not all も「1 つも〜ない」と読んだもの。「既定で動いていて」は、and の前の not を読み落としたもの。「どの保存の種類も対応していない」は、not all を none（1 つも〜ない）と読んだもの。"
    mistake_ja: "not が 2 つあるので、どちらも「〜ない」と強く訳して、自動のバックアップは使えないと読みやすい。この文の and の前の not は「既定では」、and の後ろの not all は「全部は」を打ち消していて、使える場合が残る。"
  - key: nightly-all-did-not-finish
    type: choice
    source: chat
    context_ja: 運用のチャット
    prompt_ja: "夜間のジョブについて、正しいものはどれですか。"
    sentence: "All 14 nightly jobs did not finish: the 2 backup jobs timed out. The rest completed as usual."
    choices:
      - "14 個のどれも終わらず、バックアップの 2 個は時間切れになった"
      - "14 個のうち 12 個は終わり、2 個が時間切れになった"
      - "14 個とも終わったが、バックアップの 2 個は時間がかかった"
      - "14 個のうち 2 個だけが終わり、ほかの 12 個は時間切れになった"
    answer: 1
    hint_ja: "「打ち消しの物差し」の表で、all ... not の行を見直す。"
    explanation_ja: "All ... did not finish は、「1 つも終わらなかった」とも「全部は終わらなかった」とも読める（25-1）。2 つめの文の The rest completed as usual（残りはいつもどおり終わった）で、終わらなかったのはバックアップの 2 個だけと分かり、「全部は終わらなかった」の方と決まる。14 個のうち 12 個は終わっている。「どれも終わらず」は、all ... not を「1 つも〜ない」と読み、2 つめの文を使わなかったもの。「14 個とも終わった」は、not を読み落とし、timed out を「時間がかかった」と読んだもの。「2 個だけが終わり」は、the 2 backup jobs を終わった方と読み、数を逆にしたもの。"
    mistake_ja: "All と not から「全部〜ない」と訳して、1 つも終わっていないと読みやすい。この文では、2 つめの文の The rest completed で、終わらなかったのは 2 個だと決まる。"
  - key: either-region-zone
    type: fill_blank
    source: cli
    context_ja: コマンドのヘルプ
    prompt_ja: "「--region も --zone も、設定しなくてかまいません（プロファイルから読みます）。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "You don't need to set ____ `--region` or `--zone`; the CLI reads them from your profile."
    accepted: ["either"]
    hint_ja: "「打ち消しの物差し」の表で、not の後ろで or が 2 つを並べる行を見直す。"
    explanation_ja: "not ... either A or B は「A も B も〜ない」で、ここでは「どちらも設定しなくてよい」（do not need to は「しなくてよい」。5-2）。空所の後ろは or で 2 つを並べているので、入るのは either。both は and と組む語で、この文の or とは組まない（don't need to set both --region and --zone なら「両方は設定しなくてよい」で、片方は要る、と読むことが多い）。neither は、それ自体が打ち消しの語で nor と組むので、don't と or のこの文には入らない。"
    mistake_ja: "和文の「〜も〜も」から both を入れやすい。この文は or で並べていて、not と組んで「どちらも〜ない」と言う 1 語は either。"
  - key: push-only-if-even-then
    type: choice
    source: docs
    context_ja: プッシュ通知の説明
    prompt_ja: "通知をオンにしているユーザーについて、正しいものはどれですか。"
    sentence: "Push notifications are sent only if the user has turned them on. Even then, none are sent during quiet hours."
    choices:
      - "オンにしているので、どの時間でも通知が届く"
      - "オンにしていても、通知は 1 つも届かない"
      - "静かな時間のあいだだけ、通知が届く"
      - "通知が届くのは、静かな時間の外のときだけ"
    answer: 3
    hint_ja: "「手順」の 4 を見直す。"
    explanation_ja: "only if the user has turned them on は「オンにしているときだけ」で、オンにしていない人には届かない。オンにしている人にいつでも届く、とまでは言っておらず、2 つめの文の Even then（それでも）が、オンにしていても静かな時間のあいだは 1 つも送らない（none）と、もう 1 つの条件を足している。「どの時間でも通知が届く」は、only if を if と読み、オンなら必ず届くと考えて、2 つめの文を読み落としたもの。「1 つも届かない」は、none を during quiet hours から外して、いつものことに広げたもの。「静かな時間のあいだだけ」は、during quiet hours を届く時間と読み、none を読み落としたもの。"
    mistake_ja: "only if を「オンなら届く」と読むと、2 つめの文の条件が後から足されたように見えて、どちらに従うか迷いやすい。この文の only if は、オンでなければ届かない、を言う。届く時間は、2 つめの文の条件も合わせて決める。"
  - key: drop-or-rename-tables
    type: reorder
    source: docs
    context_ja: 本番の運用の決まり
    prompt_ja: "「本番のデータベースでは、テーブルを消すことも、名前を変えることもしないでください。」という意味になるように並べ替えてください。"
    tokens: ["rename", "Do", "tables", "or", "not", "in", "drop", "the", "production", "database."]
    answers:
      - ["Do", "not", "drop", "or", "rename", "tables", "in", "the", "production", "database."]
      - ["Do", "not", "rename", "or", "drop", "tables", "in", "the", "production", "database."]
    hint_ja: "「打ち消しの物差し」の表で、not A or B の行を見直す。"
    explanation_ja: "禁止は Do not + 動詞の原形（4-2）。not の後ろで or が drop（消す）と rename（名前を変える）を並べると、not は両方に掛かり、「消すことも、名前を変えることもしない」になる（25-1）。和文の順に drop or rename としたが、rename or drop と入れ替えても同じ意味なので、どちらも正解にしている。何を、は 2 つの動詞に共通の tables、どこで、は in the production database。"
    mistake_ja: "和文の「テーブルを消す」の語順につられて、tables を drop のすぐ後ろに置き、Do not drop tables or rename ... と組みやすい。rename にも「何を」が要るので、この文では 2 つの動詞を or で並べてから、共通の tables を後ろに置く。"
---

## 打ち消しの物差し

| 書かれている形 | 読み方 |
| --- | --- |
| `no` / `none of` / `never` / `neither ... nor` | 1 つも・どんなときも・どちらも〜ない（25-1） |
| `cannot` ... `without X` / `not uncommon` | X が無いと〜できない・珍しくない（25-1） |
| `not all` / `not every` / `not always` / `not both` | 全部・いつも・両方〜というわけではない。当てはまるものもあることが多い（25-1） |
| `all` ... `not` | 1 つも〜ないか、全部は〜ないか。数や次の文で決める（25-1） |
| `not A or B` / `not ... either A or B` | A も B も〜ないことが多い。or の後ろが、not の付いていない別の動詞のかたまり（主語に続く、時制を持つ形。has changed・fails など。Do not の後ろの原形とは違う）や、主語のある別の文なら、そこには掛からない（25-1） |
| `not necessarily` / `not fully` / `not` ... `by default` | 必ずしも・全部は・既定では〜ない（25-2） |
| `not` ... `because` | 〜なので、しないか、するのは〜だからではないか。次の文・but because で決める。どちらも無く、because の前にカンマがあれば、「〜なので、しない」のことが多い（25-2） |
| `not only because` / `not just because` | 〜だから、というだけではない。その理由も当たっていて、ほかにもある、と読むことが多い。not が動詞に付いて離れているときは、本体のことが起きたかを先に確かめる（25-2） |
| `A only if B` / `not A unless B` | B でなければ A しない。B のときに必ず A するかは、ほかの条件も見る（25-3・15-1） |
| 動詞の前の `only` | 動詞を限るか、後ろの語を限るか。前後の文で決める（25-3） |
| `no longer` / `not yet` / `still` | 前はそうだったが今は違う・まだ〜ない・今もそう（25-3・20-1・21-1） |
| `not` ... `until B` | B までは〜ない（25-3） |
| `no more than` / `no longer than` / `not as` ... `as` | その数・長さ以下（その数を含む）。not as ... as X は X のほうが上（24-1・24-2・25-3） |
| `must not` / `do not have to` / `may not` | 禁止・不要・禁止か「〜ないことがある」（5-2・5-3） |

## 手順：打ち消しの範囲を決めて読む

1. 打ち消す語（not・no・none・never・neither・only・no longer・until の前の not）を見つける。must not・may not・no more than のように、ほかの章で決まった読み方がある形は、その章の表で読む
2. 全部を打ち消すか（no・none・never・neither）、一部か（not all・not every・not always・not both）を決める。all ... not は、数や次の文で決める
3. not の後ろに necessarily・fully・by default・because があれば、not がその語まで掛かるかを決める。because なら、but because か次の文で、本体のこと（失敗したか・承認したか）が起きたかを先に確かめる。どちらも無いときは、カンマと、because の後ろが本体のことの理由として合うかを見る
4. only は、限っている語と、限られていない残り（できないこと・当てはまらないもの）を書き出す。only if は、条件が無いときにどうなるかを言う。条件があるときは、ほかの文の条件も合わせる
5. 時の語（no longer・not yet・still・until）があれば、前と今とこれからを分けて書き出す

::example{#sso-not-every-plan}

not available on every plan は「どのプランでも使えるわけではない」で、一部（手順 2）。2 つめの文が、使えるプランを and above（それより上）まで並べている。Business より下のプランでは使えない、と読める。

::example{#proxy-never-logs-bodies}

never は「どんなときも〜ない」で、全部を打ち消す（手順 2）。not even in debug mode（デバッグのモードでさえ〜ない）が、いちばんログに残しそうな場合まで打ち消して、never を強めている。

::example{#approved-not-because-tests}

2 つめの文の I approved it で、承認はしている（手順 3）。だから 1 つめの文の not は because the tests pass まで掛かり、「承認したのは、テストが通るからではない」。本当の理由は、2 つめの文の because の後ろ。

::example{#summary-emails-no-longer}

no longer ... by default は「もう既定では〜ない」で、前は既定で送っていた（手順 5）。2 つめの文の will not ... until は「オンにするまでは届かない」。オンにすれば、また届くようになる、と読める。
