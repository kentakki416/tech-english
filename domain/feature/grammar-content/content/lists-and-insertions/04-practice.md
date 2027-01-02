---
key: lists-and-insertions.practice
title: 練習：記号の多い長い文をほどく
summary: 記号の多い長い文は、差し込み（カンマ・ダッシュ・かっこの組）をくくり、残った骨組みで and・or のすぐ後ろの形から並びを探し、コロン・セミコロン・e.g.・i.e. の後ろが前の何に当たるかを見分けてから、差し込みを戻して読む。どの記号も書き手や文書で使い方が揺れるので、数の語や前後の文でも確かめる。
kind: practice
minutes: 10
status: draft
examples:
  - id: release-two-commands
    source: changelog
    context_ja: コマンドラインのツールのリリースノート
    en: "This release adds two commands [[— `export` and `import` —]] and removes the `sync` command [[(use `import --watch` instead)]]."
    ja: "このリリースで、2 つのコマンド（`export` と `import`）を足し、`sync` コマンドを外す（代わりに `import --watch` を使う）。"
  - id: plans-daily-limits
    source: api_reference
    context_ja: 料金のプランごとの上限の説明
    en: "Each plan has its own daily limit[[: Free, 100 requests; Team, 10,000 requests; and Enterprise, no limit]]."
    ja: "プランごとに、1 日の上限が違う。Free は 100 回、Team は 10,000 回、Enterprise は上限なし。"
  - id: keep-pure-ie
    source: code_review
    context_ja: 関数の作りへのレビューのコメント
    en: "Please keep this function pure, [[i.e.,]] free of network and file access, so that the tests can call it directly."
    ja: "この関数は純粋に、つまりネットワークにもファイルにも触らないように保ってください。そうすれば、テストから直接呼べます。"
  - id: tokens-unless-revoked
    source: api_reference
    context_ja: アクセストークンの説明
    en: "Tokens, [[unless revoked,]] expire after 24 hours."
    ja: "トークンは、取り消されない限り、24 時間で切れる。"
exercises:
  - key: version-4-removes-sync
    type: choice
    source: changelog
    context_ja: コマンドラインのツールの v4 のリリースノート
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Version 4 removes the `sync` command (use `import --watch` instead) and renames `push` to `upload`."
    choices:
      - "sync コマンドの名前を import --watch に変え、push の名前を upload に変える"
      - "sync コマンドを外して import --watch を代わりにし、push の名前を upload に変える"
      - "sync コマンドを外し、import --watch の名前を upload に変える"
      - "sync と push の 2 つのコマンドを外し、代わりに import --watch と upload を使う"
    answer: 1
    hint_ja: "「手順：記号の多い文をほどく」の 1 と 2 のとおり、かっこの中をくくってから、and のすぐ後ろの形を見る。"
    explanation_ja: "かっこの中の use import --watch instead をくくると、Version 4 removes the sync command and renames push to upload. が残る。and の後ろの renames は動詞で、前の removes と並ぶ 2 つの変更。かっこの中を戻すと、外した sync の代わりに import --watch（import にオプションの --watch を付けたもの）を使う、と分かる。「sync コマンドの名前を import --watch に変え」は、instead（代わりに）を、名前を変えると読んだもの。sync は外されていて、名前が変わったのではない。「import --watch の名前を upload に変える」は、かっこの中の import --watch を、かっこを閉じた後の and renames の「何を」と読んだもの。renames のすぐ後ろは push で、名前を変えるのは push。「sync と push の 2 つのコマンドを外し」は、renames を読み落とし、push も removes の「何を」の並びと読んだもの。"
    mistake_ja: "かっこの中の instead を、名前を変えることと読みやすい。instead は「代わりに」で、外した sync の代わりに使うものを言う。名前を変えるのは、and の後ろの renames の相手の push。"
  - key: status-only-field
    type: choice
    source: api_reference
    context_ja: チケットの API の説明
    prompt_ja: "チケットを作った後にできることとして、この文から言えるものはどれですか。"
    sentence: "Only one field can be changed after creation: `status` (i.e., `open` or `closed`)."
    choices:
      - "status だけを、open か closed に変えられる"
      - "status を、open・closed のほか、archived のような値にも変えられる"
      - "status・open・closed の 3 つの項目を変えられる"
      - "status のほかにも、変えられる項目がある"
    answer: 0
    hint_ja: "「記号の物差し」の表で、コロンの行と i.e. の行を見直す。"
    explanation_ja: "コロンの前の Only one field が、変えられる項目は 1 つと予告していて、後ろの status がその中身。かっこの中の i.e. の後ろの open or closed は、status に入る値を言い直したもの。i.e. で、etc. も無いので、この 2 つが値の全部と読む。「archived のような値にも」は、i.e. を e.g.（例）と読んだもの。「3 つの項目」は、かっこの中の open・closed を、status と並ぶ項目と読んだもの。「status のほかにも」は、コロンの後ろを例と読み、Only one を読み落としたもの。"
    mistake_ja: "i.e. を e.g. と取り違えて、open・closed を、ほかにもある値の例と読みやすい。i.e. は「つまり」で、status に入る値を言い直している。"
  - key: placeholder-value-eg
    type: fill_blank
    source: docs
    context_ja: 設定の手引き
    prompt_ja: "「開発の間は、仮の値（たとえば `test-123`）を使い、デプロイの前に置き換えてください。」という意味になるように、空所に入る語を入れてください（略語でもよい）。"
    sentence: "Use a placeholder value (____, `test-123`) while you develop, and replace it before you deploy."
    accepted: ["e.g.", "eg", "for example", "for instance"]
    hint_ja: "「記号の物差し」の表で、例を言う語の行を見直す。"
    explanation_ja: "かっこの中の test-123 は、仮の値の例の 1 つで、ほかの仮の値でもよい。例を言うのは e.g.（for example・for instance）。i.e. を入れると「つまり test-123」になり、仮の値は test-123 と決まっている、と読める。和文の「たとえば」に合うのは e.g.。"
    mistake_ja: "e.g. と i.e. を取り違えて、i.e. を入れやすい。i.e. は「つまり」で、後ろが前の言い直しになる。例を挙げるのは e.g.。"
  - key: allow-ports-dry-run
    type: choice
    source: docs
    context_ja: ファイアウォールの設定の手順
    prompt_ja: "開けるポートと、先にすることの組み合わせとして、正しいものはどれですか。"
    sentence: "Allow traffic on ports 9000–9005; run `firewall apply --dry-run` first to preview the rules."
    choices:
      - "9000 と 9005 の 2 つのポート。先に、firewall apply に --dry-run を付けて流す"
      - "9000 のポートだけ。先に、firewall apply をそのまま流す"
      - "9000 から 9005 までのポート。先に、firewall apply に --dry-run を付けて流す"
      - "9000 から 9005 までのポート。先に、firewall apply をそのまま流す"
    answer: 2
    hint_ja: "「記号の物差し」の表で、範囲とオプションの行と、セミコロンの行を見直す。"
    explanation_ja: "9000–9005 の – は、数と数を空白なしでつなぐ範囲（〜から〜まで）で、9000 番から 9005 番までのポート（27-2）。セミコロンの前後は、どちらも単独で言い切れる命令の文で、2 つの文をつないでいる（27-3）。後ろの文の --dry-run は、語の頭に付いた -- で、firewall apply のオプション。first to preview the rules（先に規則を見ておくために）とあるので、規則を当てる前に、--dry-run を付けて流し、変わる所を見る。「9000 と 9005 の 2 つ」は、範囲の – を and と読んだもの。「9000 のポートだけ。…そのまま流す」は、– を差し込みの印と読んで –9005 を外し、--dry-run の -- も差し込みの印と読んで外したもの。– は数と数の間にあり、空白も無い。「9000 から 9005 までの…そのまま流す」は、範囲は読めているが、--dry-run の -- を差し込みの印と読み、dry-run を外したもの。"
    mistake_ja: "数と数の間の – を、差し込みのダッシュや and と読みやすい。数と数を空白なしでつなぐ – は、範囲のことが多い。語の頭に付いた -- は、コマンドのオプションの名前。"
  - key: deploy-days-except-billing
    type: choice
    source: docs
    context_ja: デプロイの予定の説明
    prompt_ja: "課金のサービス（billing）について、この文から言えるものはどれですか。"
    sentence: "All services — except billing, which has its own release schedule — are deployed every Tuesday and Thursday."
    choices:
      - "ほかのサービスと同じく、毎週火曜と木曜にデプロイされる"
      - "火曜と木曜を除く日に、デプロイされる"
      - "火曜と木曜のほかに、自分の予定の日にもデプロイされる"
      - "火曜と木曜の決まりから外れ、自分の予定でデプロイされる"
    answer: 3
    hint_ja: "「手順：記号の多い文をほどく」の 1 と 4 を見直し、ダッシュの間をくくってから戻す。"
    explanation_ja: "ダッシュの間をくくると、All services are deployed every Tuesday and Thursday. が残る。戻すと、except billing（課金のサービスを除く）が、All services から課金のサービスを外している。which has its own release schedule は billing の付け足しで、課金のサービスは、自分のリリースの予定でデプロイされる。何曜日かは書いていない。「火曜と木曜に」は、ダッシュの間を外したまま読んだもの。「火曜と木曜を除く日に」は、except を、後ろの曜日を除くと読んだもの。except のすぐ後ろは billing で、除いているのはサービス。「火曜と木曜のほかに」は、its own release schedule を、火曜と木曜に足す予定と読んだもの。"
    mistake_ja: "ダッシュの間を外したまま読んで、課金のサービスも火曜と木曜にデプロイされると読みやすい。差し込みの except billing は、All services から課金のサービスを外している。"
---

## 記号の物差し

| 書かれている形 | 読み方 |
| --- | --- |
| `A, B, and C` / `A, B and C` | 並び。and・or のすぐ後ろの形から、何と何が並んでいるかを探す（27-1） |
| 名詞 + `, A and B,` | 前に数の語があり、その数だけ並び、A と B が前の名詞の種類に入れば、前の名詞の言い直しのことが多い（27-1） |
| `X and Y ... A and B, respectively` | 2 つの並びを、書いた順に組にする（27-1） |
| `, ... ,` / `— ... —` / `( ... )` | 差し込み。外して骨組みを探し、戻して意味を読む（27-2） |
| 1 つだけの `—` | 後ろから文の終わりまでが、前への説明・理由・言い足しのことが多い（27-2） |
| `9000–9005` / `--dry-run` | 範囲（〜から〜まで）と、コマンドのオプション。ふつう差し込みの印ではない（27-2） |
| `e.g.` / `such as` / `including` | 例。ほかにもあることが多い（27-3） |
| `i.e.` / `that is` | 前の言い換え（27-3） |
| `:` | 前の文が予告したものや、前の文の中身（一覧・説明・理由。27-3） |
| `;` | 文の中では、つながりの強い 2 つの文か、カンマを含む項目の区切り。値・コマンド・コードの中の `;` は、それぞれの書き方の区切り（27-3） |

## 手順：記号の多い文をほどく

1. 差し込みの印（カンマ・ダッシュ・かっこの組）を探してくくる。差し込みは、前と形の違う説明（which の付け足し・as far as I can tell・except ...）のことが多い。カンマの間が、前と同じ形の語（名詞・動詞）なら、並びか、前の名詞の言い直しのことが多い。前に数の語があり、その数だけ並び、後ろの語が前の名詞の種類に入るなら、言い直しのことが多い。そうでなければ並びのことが多い（27-1）
2. 残った部分から、主語と動詞を探す。and・or があれば、すぐ後ろの形から、何と何が並んでいるか（名詞か、動詞のかたまりか、文か）を探す
3. コロン・セミコロン・e.g.・i.e. の後ろが、前の何に当たるか（一覧・例・言い換え・別の文）を見分ける。数の語や etc. があれば、並んだ数と合うかも見る
4. くくった差し込みを戻して、意味を読み直す。差し込みの中の except・not・単位・instead は、外の文の意味を変える

::example{#release-two-commands}

1 のとおり、ダッシュの間（export と import）と、かっこの中（use import --watch instead）をくくる。残るのは This release adds two commands and removes the sync command で、and の後ろの removes は動詞なので、前の adds と並ぶ（2）。ダッシュの間は two commands の中身で、数の two と合う（3）。かっこの中を戻すと、外した sync の代わりに import --watch を使う、と分かる（4）。`--watch` は語の頭に付いた -- で、コマンドのオプション（27-2）。

::example{#plans-daily-limits}

コロンの前の its own daily limit が予告した中身が、後ろに並ぶ。項目は Free, 100 requests のように、プランと回数の間にカンマを含むので、項目の区切りはセミコロン（3）。Team の上限は 10,000 回で、10,000 の中のカンマは、数の桁の区切り。

::example{#keep-pure-ie}

i.e. の後ろの free of network and file access（ネットワークにもファイルにも触らない）は、pure を、この関数に求める意味にはっきりさせたもの（3）。so that の後ろは目的（16-2）で、テストから直接呼べるようにするため。

::example{#tokens-unless-revoked}

カンマの間の unless revoked（取り消されない限り）をくくると、Tokens expire after 24 hours. が残る（1・2）。戻すと、取り消したトークンは、この 24 時間の決まりの外になる（15-1）。外したまま読むと、取り消したトークンも 24 時間は使える、と読み違える（4）。unless の後ろの主語と be 動詞を省いた短い形は、15-3 の `If omitted,` と同じ。
