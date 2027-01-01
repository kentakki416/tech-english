---
key: progressive-and-future.schedules
title: 予定の言い方 ── is scheduled to と、時の語の付いた進行形
summary: 日時の決まった予定は、is scheduled to + 動詞・is scheduled for + 日時や名詞 で書くことが多い。is due to + 動詞 も「〜する予定」で、due to + 名詞（〜のせいで。16-2）とは違う。進行形は、後ろの next week・in v4 のようなこれからの時の語が、その動作の起きる時を言い、人が決めて行う動作なら、決まった予定を言うことが多い。日時の決まった予定は、現在形で書くこともある。will be + -ing は、これからのある時に〜している最中であることと、やわらかく知らせる予定を言う。
kind: read
minutes: 10
status: published
examples:
  - id: v1-scheduled-shutdown
    source: changelog
    context_ja: API の終了の予告
    en: "The v1 API [[is scheduled to shut down]] on June 30. Until then, it works as before."
    ja: "v1 の API は、6 月 30 日に止まる予定だ。それまでは、今までどおり動く。"
  - id: certificate-due-to-expire
    source: log
    context_ja: 監視の警告
    en: "Warning: The TLS certificate for the API server [[is due to expire]] in 14 days."
    ja: "警告：API サーバーの TLS 証明書は、14 日後に期限が切れる予定。"
  - id: removing-classic-theme
    source: changelog
    context_ja: v3.6 のリリースノート
    en: "We [[are removing]] the `classic` theme in v4. Switch to the new theme before you upgrade."
    ja: "v4 で、classic のテーマを消します。上げる前に、新しいテーマに切り替えてください。"
  - id: window-starts-saturday
    source: docs
    context_ja: メンテナンスのお知らせ
    en: "The maintenance window [[starts]] at 2 a.m. UTC on Saturday and [[ends]] at 4 a.m."
    ja: "メンテナンスの時間は、土曜の午前 2 時（UTC）に始まり、午前 4 時に終わる。"
  - id: will-be-upgrading-db
    source: docs
    context_ja: メンテナンスのお知らせ
    en: "We [[will be upgrading]] the database during the maintenance window, so the API will be read-only."
    ja: "メンテナンスの時間のあいだは、データベースをアップグレードする作業の最中なので、API は読み取りだけになる。"
figures:
  - id: scheduled-structure
    kind: sentence_diagram
    sentence: "The v1 API is scheduled to shut down on June 30."
    segments:
      - { text: "The v1 API", role: subject, label_ja: "主語" }
      - { text: "is scheduled to", role: auxiliary, label_ja: "予定になっている" }
      - { text: "shut down", role: base_verb, label_ja: "動詞の原形（止まる）" }
      - { text: "on June 30", role: modifier, label_ja: "いつ（決まった日）" }
    caption_ja: "is scheduled to + 動詞の原形 で「〜する予定になっている」。後ろの on June 30 が、決まった日。予定なので、その日までは今のまま。"
exercises:
  - key: tls10-support-ending
    type: choice
    source: changelog
    context_ja: v3.9 のリリースノート
    prompt_ja: "この文から分かることとして正しいものはどれですか。"
    sentence: "Support for TLS 1.0 is ending in v4. Move your clients to TLS 1.2 or later before you upgrade."
    choices:
      - "TLS 1.0 のサポートは今終わろうとしている途中で、v3.9 でももう使えないことがある"
      - "TLS 1.0 のサポートは、v4 でもう終わった"
      - "TLS 1.0 のサポートを v4 で終えるかどうかを、今決めている途中だ"
      - "TLS 1.0 のサポートは v4 で終わる予定で、上げる前に、クライアントを TLS 1.2 以上に移す"
    answer: 3
    hint_ja: "この節の「進行形と現在形で書く予定」の見出しの例文と表を見直す。"
    explanation_ja: "is ending は進行形で、後ろの in v4（v4 で）は、サポートが終わる時を言う時の語。サポートを終えるのは開発する側が決めることなので、v4 での予定と読む。今終わろうとしている途中ではない。2 つめの文は、上げる前に、クライアントを TLS 1.2 以上に移すように言っている。「今終わろうとしている途中で…もう使えないことがある」は、時の語を見ずに、進行形を今の途中（21-1）と読んだもの。「v4 でもう終わった」は、進行形を、済んだことを言う has ended（20-1）と読んだもの。「終えるかどうかを、今決めている途中」は、is ending を、今考えていることと読んだもの。is ending は、終わることそのものを、予定として言っている。"
    mistake_ja: "is ending を見ると、今終わろうとしている途中と読みやすい。この文の in v4 は、サポートが終わる時を言う時の語で、終えるのは開発する側が決めることなので、v4 での予定と読む。"
  - key: scheduled-for-removal
    type: fill_blank
    source: api_reference
    context_ja: API リファレンスの注意書き
    prompt_ja: "「このエンドポイントは、v5 で削除される予定です。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "This endpoint is scheduled ____ removal in v5."
    accepted: ["for"]
    hint_ja: "この節の最初の表と、その下の段落を見直す。"
    explanation_ja: "空所の後ろの removal は、remove（削除する）の名詞の形。is scheduled の後ろに名詞を続けて「〜が予定されている」と言うのは for で、is scheduled for removal は「削除が予定されている」。is scheduled to の to の後ろは動詞の原形（is scheduled to be removed）なので、名詞の removal の前には置かない。"
    mistake_ja: "「〜される予定」から、is scheduled to を思い出して to を入れやすい。is scheduled to の to の後ろは動詞の原形（to be removed）。名詞の removal の前は for。"
  - key: maintenance-will-be-migrating
    type: choice
    source: docs
    context_ja: メンテナンスのお知らせ
    prompt_ja: "「土曜の午前 2 時から 4 時までは、データベースを移す作業の最中なので、書き込みはできません。」という意味になるように、空所に入るものを選んでください。"
    sentence: "From 2 a.m. to 4 a.m. on Saturday, we ____ the database, so writes will not be possible."
    choices: ["will be migrating", "will have migrated", "have been migrating", "were migrating"]
    answer: 0
    hint_ja: "この節の「その時は最中：will be + -ing」の見出しの、最初の段落を見直す。"
    explanation_ja: "From 2 a.m. to 4 a.m. on Saturday は、これからの土曜の 2 時間。その間ずっと作業が続いていることを言うのは、will be + -ing の will be migrating（その時は移している最中）。最中なので、so の後ろの「書き込みはできない」につながる。「will have migrated」は「（その時までに）移し終えている」で、2 時間のあいだ作業が続いていることを言わない。「have been migrating」は「前から今まで、ずっと移している」（20-2）で、これからの土曜のことではない。「were migrating」は「（その時）移している最中だった」という過去のことで、これからの土曜と合わない。"
    mistake_ja: "これからのことなので、will の付いた will have migrated を選びやすい。will have + 過去分詞 は、その時までに終えていること。これからの時間のあいだ作業が続いていることは、will be + -ing で言う。"
  - key: shutting-down-dashboard
    type: reorder
    source: chat
    context_ja: チームへのお知らせ
    prompt_ja: "「来週、古いダッシュボードを止めます。」という意味になるように並べ替えてください。"
    tokens: ["down", "We", "next", "old", "are", "the", "dashboard", "shutting", "week."]
    answers:
      - ["We", "are", "shutting", "down", "the", "old", "dashboard", "next", "week."]
      - ["We", "are", "shutting", "the", "old", "dashboard", "down", "next", "week."]
    hint_ja: "この節の「進行形と現在形で書く予定」の見出しの例文を見直す。"
    explanation_ja: "来週の予定を、進行形とこれからの時の語で言う。主語 We の後ろに are shutting down（止める）、何を止めるかの the old dashboard、最後に next week（来週）。next week は止める時を言い、止めるのはチームが決めることなので、今止めている途中ではなく、来週の予定と読む。shut down は句動詞で、the old dashboard を down の前に置いた We are shutting the old dashboard down next week. も同じ意味（8-2）。"
    mistake_ja: "和文の「来週」が先にあるので、next を文の頭に置きたくなる。ここでは、大文字で始まる We が文の頭で、ピリオドの付いた week. が文の終わり。"
---

## 日時の決まった予定：is scheduled to・is scheduled for

schedule は「予定に入れる」。**is scheduled to + 動詞の原形** は「〜する予定になっている」、**is scheduled for + 日時・名詞** は「〜に予定されている」。古い API を止める予告や、メンテナンスのお知らせに多い。

::figure{#scheduled-structure}

::example{#v1-scheduled-shutdown}

止まるのは 6 月 30 日で、今はまだ動いている。2 つめの文の Until then（それまで）が、今のままであることを言っている。

| 書かれている形 | 読み方 |
| --- | --- |
| `is scheduled to` + 動詞の原形 | 〜する予定になっている |
| `is scheduled for` + 日時・名詞 | 〜に予定されている |
| `is planned for` / `is set for` + 日時 | 〜に予定されている |
| `is due to` + 動詞の原形 | 〜する予定だ |
| `is expected to` + 動詞の原形 | 〜する見込みだ |

for の後ろが removal（remove の名詞の形）のような名詞なら、`is scheduled for removal` で「削除が予定されている」。`is scheduled to be removed` と同じ意味。

scheduled・planned・set は決まった予定、due は期限の決まった予定を言う。expected は見込みで、ずれることもある。`The patch is expected to be ready by Friday.` は、金曜までにできる見込みで、遅れることもある、と読む。

## due to の後ろを見る

::example{#certificate-due-to-expire}

is due to + 動詞の原形 は「〜する予定だ」。証明書は 14 日後に期限が切れる予定で、今はまだ切れていない。切れる前に新しくするように、という警告と読める。

16-2 で、due to + 名詞 を「〜のせいで」と読んだ。`The delay was due to a missing index.` は「遅れは、インデックスが無いせいだった」。due to の後ろが動詞の原形なら予定、名詞なら理由と読むことが多い。

## 進行形と現在形で書く予定

進行形（21-1）の後ろのこれからの時の語（next week・in v4・on Saturday）が、その動作の起きる時を言い、人や組織が決めて行う動作（消す・止める・出す）なら、決まった予定を言うことが多い。

::example{#removing-classic-theme}

are removing は進行形だが、in v4 はテーマを消す時を言い、消すのは開発する側が決めることなので、v4 で消す予定と読む。今消している途中ではない。今の v3.6 では、まだ classic のテーマを使える、と読める。

時の語があっても、予定とは限らない。`We are monitoring the service until 9 a.m.` の until 9 a.m. は、見ている途中の動作がいつまで続くかを言っていて、今のこと。8-3 の `over the next two weeks` も、公開している途中がいつまで続くかを言う。時の語が、動作の起きる時を言うのか、今の動作がいつまで続くかを言うのかを見る。

::example{#window-starts-saturday}

starts・ends は現在形だが、3-1 の「いつもそうなる」ではなく、この土曜の 1 回の予定。日時の決まった予定（メンテナンス・リリースの日時）は、時刻表のように現在形で書くこともある。変更履歴では、`In v4, requests without an API key return 401.` のように、その版での動きを現在形で書くこともある。

| 書かれている形 | 読み方 |
| --- | --- |
| 進行形（これからの時の語が無い） | 今、途中のこと（21-1） |
| 進行形 + 動作の起きる時を言う時の語（決めて行う動作：`are removing ... in v4`） | 決まった予定のことが多い |
| 現在形 + これからの日時（`starts at 2 a.m. on Saturday`） | 日時の決まった予定（時刻表のような書き方） |

if・when のかたまりの中では、予定でなくても、これからのことを現在形で書く（3-4）。この表で読むのは、文の本体の動詞。

## その時は最中：will be + -ing

::example{#will-be-upgrading-db}

will be + -ing は、これからのある時に、〜している最中であることを言う。メンテナンスの時間のあいだ、データベースをアップグレードする作業が続いていて、その間は API が読み取りだけになる。

### 予定をやわらかく知らせる will be + -ing

will be + -ing は、最中のことのほかに、予定をやわらかく知らせるときにも使う。`We will be removing this option in v4.` は、v4 で消している最中のことではなく、「v4 でこのオプションを消す予定」と読む。

:::note{tone="tip"}
予定は、お知らせの後で変わることがある。日時が変わると、`The maintenance has been moved to Sunday.`（日曜に移された。20-1）のように、新しいお知らせが出る。予定の日時は、いちばん新しいお知らせで確かめる。
:::
