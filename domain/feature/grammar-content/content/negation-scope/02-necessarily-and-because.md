---
key: negation-scope.necessarily-and-because
title: not necessarily と not ... because ── not がどこまでを打ち消すか
summary: not は、すぐ後ろの動詞だけでなく、その後ろの語まで打ち消すことがある。not necessarily は「必ずしも〜ではない」、not fully は「全部は〜ていない」、not ... by default は「既定では〜ない」。not ... because は、「〜なので、しなかった」と「したのは、〜だからではない」の 2 つに読めることがあり、次の文・but because で決める。どちらも無く、because の前にカンマがあれば、「〜なので、しない」のことが多い。
kind: read
minutes: 10
status: published
examples:
  - id: status-200-not-necessarily
    source: api_reference
    context_ja: ジョブを作る API の説明
    en: "A `200` response does [[not necessarily]] mean that the job succeeded. Check the `status` field."
    ja: "200 のレスポンスが返っても、ジョブが成功したとは限らない。status の項目を確かめること。"
  - id: sdk-not-fully-support
    source: changelog
    context_ja: SDK のリリースノート
    en: "This release does [[not fully]] support the v3 API yet. Batch requests still go to v2."
    ja: "この版は、v3 の API にまだ全部は対応していない。まとめて送るリクエストは、まだ v2 に送られる。"
  - id: logging-not-by-default
    source: docs
    context_ja: 設定の説明
    en: "Request logging is [[not enabled by default]]. Set `LOG_REQUESTS=true` to turn it on."
    ja: "リクエストのログは、既定では有効になっていない。有効にするには、LOG_REQUESTS=true を設定する。"
  - id: build-not-fail-because-cache
    source: chat
    context_ja: ビルドの失敗を調べているチャット
    en: "The build did [[not fail because of the cache]]. It failed because the disk was full."
    ja: "ビルドが失敗したのは、キャッシュのせいではない。ディスクがいっぱいだったからだ。"
  - id: upload-not-retried-comma
    source: issue
    context_ja: 不具合の報告
    en: "The upload [[was not retried, because]] the server returned `400 Bad Request`."
    ja: "サーバーが 400 Bad Request を返したので、アップロードはやり直されなかった。"
exercises:
  - key: cache-hit-not-necessarily
    type: choice
    source: docs
    context_ja: キャッシュの説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "A cache hit does not necessarily mean the data is up to date."
    choices:
      - "キャッシュに当たったときのデータは、いつも古い"
      - "キャッシュに当たったときのデータは、いつも新しい"
      - "キャッシュに当たっても、データが新しいとは限らない"
      - "データが新しくても、キャッシュに当たるとは限らない"
    answer: 2
    hint_ja: "この節の最初の表の下の「気をつけること」を見直す。"
    explanation_ja: "does not necessarily mean は「必ずしも〜ということではない」。キャッシュに当たっても、データが新しいとは限らず、新しいこともあれば、古いこともある。「いつも古い」は、not necessarily を「必ず〜ない」と読み、逆の言い切りにしたもの。「いつも新しい」は、not を読み落としたもの。「データが新しくても、キャッシュに当たるとは限らない」は、「とは限らない」の読み方は合っているが、キャッシュに当たることと、データが新しいことを入れ替えたもの。この文が言うのは、当たったときに新しいかどうかの方。"
    mistake_ja: "not necessarily を「必ず〜ない」と訳して、「いつも古い」と読みやすい。打ち消しているのは necessarily（必ず）で、この文は「必ず新しいとは限らない」。"
  - key: deploy-not-delayed-migration
    type: choice
    source: issue
    context_ja: 障害のふりかえり
    prompt_ja: "デプロイについて、この文から言えるものはどれですか。"
    sentence: "The deploy was not delayed because of the migration. The migration finished in seconds; the delay came from the image build."
    choices:
      - "マイグレーションのおかげで遅れず、イメージのビルドもすぐ終わった"
      - "遅れたが、原因はマイグレーションではなく、イメージのビルドだった"
      - "遅れた原因は、マイグレーションとイメージのビルドの両方だった"
      - "遅れたが、原因がマイグレーションかイメージのビルドかは、まだ分からない"
    answer: 1
    hint_ja: "「not ... because は 2 つに読める」の手がかりの並びを見直す。"
    explanation_ja: "2 つめの文の the delay came from the image build（遅れはイメージのビルドから来た）で、デプロイは遅れていると分かる。だから 1 つめの文の not は because of the migration まで打ち消していて、「遅れたのは、マイグレーションのせいではない」。マイグレーションは数秒で終わっている。「マイグレーションのおかげで遅れず」は、not を was delayed だけに掛けて、because を遅れなかった理由と読んだもの。「両方だった」は、not を読み落とし、次の文の理由を足したもの。「まだ分からない」は、1 つめの文が 2 つに読めることに気づいても、2 つめの文の理由を読み落としたもの。"
    mistake_ja: "1 つめの文だけを「マイグレーションのせいで、遅れなかった」と訳すと、not が動詞だけに掛かると決めてしまいやすい。この文では、2 つめの文の the delay で、デプロイが遅れたと分かり、not が because のかたまりまで掛かる。"
  - key: job-stopped-not-because
    type: reorder
    source: issue
    context_ja: 障害の調べの結果
    prompt_ja: "「ジョブが止まったのは、メモリが足りなくなったからではなく、タイムアウトしたからだ。」という意味になるように並べ替えてください。"
    tokens: ["because", "The", "it", "job", "ran", "stopped", "out", "of", "not", "memory", "but", "because", "it", "timed", "out."]
    answers:
      - ["The", "job", "stopped", "not", "because", "it", "ran", "out", "of", "memory", "but", "because", "it", "timed", "out."]
    hint_ja: "「not ... because は 2 つに読める」の見出しの下の、手がかりの 1 つめの項目を見直す。"
    explanation_ja: "本体は The job stopped（ジョブは止まった）で、止まったことは打ち消さない。打ち消すのは理由の方なので、not を because の前に置き、not because A but because B（A だからではなく、B だから）にする。A は it ran out of memory（メモリが足りなくなった）、B は it timed out（タイムアウトした）。ピリオドの付いた out. が文の終わりなので、timed out. が最後に来る。17-3 の not A but B と同じく、not の後ろが打ち消されたほうで、but の後ろが本当の理由。stopped と ran out of memory を入れ替えた The job ran out of memory not because it stopped ... も語は並ぶが、「メモリが足りなくなったのは、止まったからではなく」になり、和文と合わない。"
    mistake_ja: "和文の「〜からではなく」につられて、not を stopped の前に回しやすい（語に did が無いので、The job not stopped とはならない）。止まったことは本当なので、この文では not を because の前に置き、理由だけを打ち消す。"
  - key: migration-not-fully-finished
    type: fill_blank
    source: chat
    context_ja: データベースの移行の進み具合のチャット
    prompt_ja: "「移行は、まだ終わりきっていません。40 の表のうち 3 つは、コピーしている途中です。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The migration is not ____ finished yet: 3 of the 40 tables are still being copied."
    accepted: ["fully", "completely", "entirely", "totally", "altogether", "quite"]
    hint_ja: "この節の最初の表で、「全部は〜ていない」と読む行を見直す。"
    explanation_ja: "not fully finished は「全部は終わっていない」で、一部は終わっていて、3 つが残っている、と読むのがふつう。打ち消しているのは fully（全部）の方で、終わっていない所がある、という意味になる。completely・entirely・totally・altogether も同じく「全部は〜ない」、quite を入れた not quite finished は「もう少しで終わるが、まだ」で、どれも和文に合う。not finished yet だけだと、どこまで終わっているかは言わない。"
    mistake_ja: "和文の「まだ」から still を入れやすいが、「まだ」は文の終わりの yet が言っている。空所には、「〜きっていない」と、全部ではないことを言う 1 語を入れる。"
---

## not が打ち消すのは、動詞だけとは限らない

25-1 の not all・not always のように、not は、後ろの語と組んで「全部は」「いつもは」を打ち消すことがある。not の後ろに **どれだけ・どんな場合か** を言う語（necessarily・fully・by default・just）があると、not はその語まで打ち消し、「そうでない場合もある」「一部はそうなっている」という意味になることが多い。

| 書かれている形 | 読み方 |
| --- | --- |
| `does not necessarily mean` | 必ずしも〜ということではない（そうであることもある） |
| `does not fully support` / `is not fully` + 過去分詞 | 全部は〜ていない（一部は済んでいることが多い） |
| `is not enabled by default` | 既定では有効になっていない（設定すれば有効にできることが多い） |
| `not just` / `not only` | 〜だけではない（ほかにもある。17-3 の not only A but also B） |

::example{#status-200-not-necessarily}

not necessarily は「必ずしも〜ではない」。200 が返って、ジョブが成功していることもあれば、失敗していることもある。どちらかは、2 つめの文のとおり status の項目で確かめる。

:::note{tone="pitfall"}
not necessarily を「必ず〜ない」と訳すと、「200 なら、ジョブは必ず失敗している」と、逆の言い切りになる。打ち消しているのは necessarily（必ず）の方で、「必ず〜とは限らない」と訳す。
:::

::example{#sdk-not-fully-support}

not fully は「全部は〜ていない」。v3 の API に対応している所もあるが、まとめて送るリクエストは、まだ v2 に送られる。「v3 に対応していない」とだけ読むと、対応している所まで使えないと思ってしまう。

::example{#logging-not-by-default}

打ち消しているのは by default（既定で）の方で、ログの機能が無いわけではない。2 つめの文のとおり、設定すれば有効にできる。

## not ... because は 2 つに読める

`The build did not fail because of the cache.` は、not がどこまで掛かるかで、2 つに読める。

| not が掛かる所 | 読み方 |
| --- | --- |
| 動詞（fail）だけ | キャッシュのおかげで、失敗しなかった |
| because のかたまりまで | 失敗したが、それはキャッシュのせいではない |

どちらかは、次のような手がかりで決める。

- 後ろに `but because ...` が続く。または次の文で、本体のこと（失敗した）が起きたと分かり、別の理由が書いてある（`It failed because ...`）→ 理由を打ち消している（その理由は当たっていない）
- because の前にカンマがある（`was not retried, because ...`）→「〜なので、しなかった」のことが多い
- どれも無い → 本体のこと（失敗したか）が起きたかを、前後の文で確かめる

::example{#build-not-fail-because-cache}

2 つめの文が It failed（失敗した）と言うので、ビルドは失敗している。1 つめの文の not は、because of the cache まで打ち消していて、「失敗したのは、キャッシュのせいではない」。

::example{#upload-not-retried-comma}

because の前にカンマがある。それに、400 は、送ったリクエストの中身に問題があるという返事で、同じものを送り直しても通らないので、やり直さなかった理由として合う。この 2 つから、not は was retried までで止まっていて、because の後ろは「やり直さなかった理由」と読む。

`This is not because the cache is slow.`（これは、キャッシュが遅いからではない）のように、because のかたまりが is の後ろにある形は、理由を打ち消していると読むことが多い。後ろに `but because it is too small` と、本当の理由を続けることが多い。

`not just because` / `not only because` / `not simply because` は、これとは違う。`The page is slow not only because the cache is small.` は「ページが遅いのは、キャッシュが小さいから、というだけではない」で、打ち消しているのは only（だけ）の方と読むことが多い。キャッシュが小さいことは理由の 1 つとして当たっていて、ほかにも理由がある（17-3 の not only A but also B と同じ向き）。

not が動詞に付いて、only because と離れている形も、ふつうはこの読み。`We are not moving to Postgres only because it is faster. It also has better JSON support.` は「Postgres に移るのは、速いから、というだけではない。JSON の扱いもよい」で、移ることは起きている。ただ、`We did not lose any data only because the backup had run an hour earlier.`（データを失わずに済んだのは、1 時間前にバックアップが動いていたからにすぎない）のように、本体のこと（データを失う）が起きていない文では、「〜だけのおかげで、しなかった」と読む。not ... because と同じく、本体のことが起きたかを先に確かめる。

:::note{tone="pitfall"}
「キャッシュのせいで、失敗しなかった」と訳すと、どちらの読みなのかが決まらないまま進みやすい。先に、本体のこと（失敗したか）が起きたかを決めてから、because を読む。

また、not only because を not because と同じに読んで、「その理由は当たっていない」と取り下げない。not only because は、その理由も当たっていて、ほかにもある、と読むことが多い。
:::
