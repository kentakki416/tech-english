---
key: negation-scope.only-and-no-longer
title: only if と no longer ── 条件と時の打ち消し
summary: A only if B は「B でなければ A しない」で、B が要ることを言う。B がそろえば必ず A する、とまでは言わないことがあるので、ほかの条件も合わせて読む。only は、後ろのどの語を限っているかを、前後の文で確かめる。no longer は「前はそうだったが、今はもう〜ない」、not ... until B は「B までは〜ない」。
kind: read
minutes: 10
status: draft
examples:
  - id: delete-only-if-owner
    source: docs
    context_ja: プロジェクトの設定の説明
    en: "You can delete a project [[only if]] you are its owner and it has no running deployments."
    ja: "プロジェクトを消せるのは、自分が持ち主で、しかも動いているデプロイが無いときだけ。"
  - id: limits-only-apply-new
    source: changelog
    context_ja: 料金のプランの変更のお知らせ
    en: "The new rate limits [[only apply to]] accounts created after June 1. Older accounts keep their current limits."
    ja: "新しいレート制限が当てはまるのは、6 月 1 日より後に作られたアカウントだけ。それより前のアカウントは、今の制限のまま。"
  - id: token-can-only-read
    source: docs
    context_ja: アクセストークンの説明
    en: "This token [[can only read]] repositories. It cannot push commits or delete branches."
    ja: "このトークンでは、リポジトリを読むことしかできない。コミットを送ることも、ブランチを消すこともできない。"
  - id: v1-no-longer-supported
    source: changelog
    context_ja: 古い API の終わりのお知らせ
    en: "The v1 API is [[no longer]] supported. Requests to `/v1` now return `410 Gone`."
    ja: "v1 の API には、もう対応していない。/v1 へのリクエストには、今は 410 Gone が返る。"
  - id: config-not-until-restart
    source: docs
    context_ja: ワーカーの設定の説明
    en: "Changes to `worker.yaml` do [[not take effect until]] you restart the worker."
    ja: "worker.yaml を変えても、ワーカーを再起動するまでは反映されない。"
exercises:
  - key: merge-only-if-approval
    type: choice
    source: docs
    context_ja: リポジトリの運用の決まり
    prompt_ja: "承認がまだ 1 つも無い PR について、この文から言えるものはどれですか。"
    sentence: "A pull request can be merged only if it has at least one approval."
    choices:
      - "ほかの決まりを満たしていれば、マージできる"
      - "マージできるかどうかは、この文からは決まらない"
      - "承認が 2 つ以上付くまでは、マージできない"
      - "承認が 1 つ付くまでは、マージできない"
    answer: 3
    hint_ja: "この節の最初の表で、if と only if の行を見比べる。"
    explanation_ja: "only if it has at least one approval は「承認が 1 つ以上あるときだけ」。only if がはっきり言っているのは、その条件が無いときはマージできない、という方なので、承認が 0 の PR はマージできない。承認が 1 つ付けば、この条件は満たす。「ほかの決まりを満たしていれば」は、only if を if と読み、承認の条件をほかの決まりで補えると考えたもの。「この文からは決まらない」は、only を読み落とし、条件が無いときのことを言っていない if の文と読んだもの。「2 つ以上」は、at least one を「1 より多く」と読んだもの（at least はその数を含む。24-2）。"
    mistake_ja: "only if を if と同じに読んで、承認が無いときのことはこの文では言っていない、と考えやすい。この文の only if は、承認が無ければマージできない、と言い切っている。"
  - key: free-plan-only-keeps-logs
    type: choice
    source: docs
    context_ja: 料金のプランの説明
    prompt_ja: "無料のプランについて、この説明から言えるものはどれですか。"
    sentence: "The free plan only keeps logs for 7 days. Metrics are kept for 30 days on every plan."
    choices:
      - "ログは 7 日までしか残らず、メトリクスは 30 日残る"
      - "無料のプランで残るのはログだけで、メトリクスは残らない"
      - "ログは残すだけで、無料のプランでは検索できない"
      - "ログもメトリクスも、7 日までしか残らない"
    answer: 0
    hint_ja: "「only が限る語」の表の下の、2 つの例文の段落を見直す。"
    explanation_ja: "only は keeps の前にあるが、2 つめの文が、メトリクスはどのプランでも 30 日残ると言うので、1 つめの文の「だけ」が掛かるのは for 7 days（7 日だけ）。無料のプランでは、ログは 7 日までしか残らない。「残るのはログだけ」は、only を logs に掛け、2 つめの文を読み落としたもの。「残すだけで、検索できない」は、only を動詞の keeps に掛け、書かれていない「検索」と比べたもの。「ログもメトリクスも 7 日まで」は、2 つめの文の on every plan（どのプランでも）を読み落としたもの。"
    mistake_ja: "only が動詞の前にあるので、すぐ後ろの logs を限っていると読み、「ログだけ」と訳しやすい。この文では、2 つめの文で、only が 7 日という長さを限っていると決まる。"
  - key: keys-not-until-activated
    type: choice
    source: docs
    context_ja: API キーの説明
    prompt_ja: "作ったばかりの API キーについて、正しいものはどれですか。"
    sentence: "New API keys do not work until they are activated in the dashboard."
    choices:
      - "ダッシュボードで有効にするまでは使えず、有効にした後に使える"
      - "ダッシュボードで有効にするまでは使え、有効にした後は使えなくなる"
      - "ダッシュボードで有効にした後も、使えないまま変わらない"
      - "ダッシュボードを開いているあいだだけ、使える"
    answer: 0
    hint_ja: "「no longer と not ... until」の見出しの表を見直す。"
    explanation_ja: "not ... until B は「B までは〜ない」。ダッシュボードで有効にされるまでは、新しいキーは使えない。有効にした後に使える、と読む。「有効にするまでは使え」は、not を読み落とし、until を区切りの時と読んだもの。「有効にした後も、使えないまま」は、not を until の後ろまで掛けたもの。「開いているあいだだけ」は、until を while（〜のあいだ）と読んだもの。"
    mistake_ja: "do not work と until が離れているので、「有効にされるまで使えない」を「有効にされても使えない」と、not を until の後ろまで広げて読みやすい。この文の not ... until は、有効にされる時までの間を打ち消す。"
  - key: logs-only-if-debug
    type: reorder
    source: docs
    context_ja: ログの設定の説明
    prompt_ja: "「デバッグのモードがオンのときだけ、ログが書き出されます。」という意味になるように並べ替えてください。"
    tokens: ["only", "Logs", "debug", "are", "if", "written", "is", "mode", "on."]
    answers:
      - ["Logs", "are", "written", "only", "if", "debug", "mode", "is", "on."]
      - ["Logs", "are", "only", "written", "if", "debug", "mode", "is", "on."]
    hint_ja: "「only が限る語」の表を見直す。"
    explanation_ja: "本体は Logs are written（ログが書き出される）で、条件は if debug mode is on（デバッグのモードがオンなら）。「〜のときだけ」は、only を if の前に置いた only if。only を動詞の前に置いた are only written if ... も、「だけ」が if のかたまりに掛かって同じ意味に読めるので、正解にしている。only を if の後ろに置いた if only debug mode is on は、「デバッグのモードだけがオンなら」と読め、和文と合わない。"
    mistake_ja: "和文の「〜のときだけ」の「だけ」につられて、only を文の終わり近くに回しやすい。この文では、only を if のかたまりの前か、動詞の前に置く。"
---

## only if は、B が無いときのことを言い切る

15-1 で、本体に not がある `not A unless B` を「B のときだけ A」と読み、15-4 で `only when` も同じ意味と読んだ。`A only if B` も「B のときだけ A」。この形がはっきり言っているのは、**B が無いときは A しない** という方。

| 書かれている形 | 読み方 |
| --- | --- |
| `A if B` | B のときは A する。B でないときにどうなるかは、この形だけでは言っていない |
| `A only if B` / `A only when B` | B でないときは A しない。B のときに必ず A するかは、ほかの条件も見る |
| `not A unless B` | only if と同じく、B のときだけ A（15-1） |

::example{#delete-only-if-owner}

持ち主でなければ、消せない。持ち主でも、動いているデプロイがあれば、消せない。only if の後ろに並ぶのは、消すのに要る条件で、持ち主であるだけでは足りない。

手順書や説明の文では、if だけでも「B のときだけ」のつもりで書くことが多い（4-3 の手順の前置きの If は、当てはまらない人は飛ばす）。ただ、if が言葉の上で言い切っているのは「B なら A」までなので、B でないときにどうなるかが大事なら、only if・unless の文か、ほかの所の説明で確かめる。

:::note{tone="pitfall"}
only if を「B なら A する」と読むと、B がそろったのに A できないときに、説明と食い違うように見える。only if が言い切っているのは「B でなければ A しない」の方で、B がそろえば必ず A できる、とまでは言っていないことがある。
:::

## only が限る語

only（〜だけ）は、文の中のどの語を限っているかで、意味が変わる。

| 書かれている形 | 限っている語 |
| --- | --- |
| `Only admins can delete projects.` | 主語の admins（消せるのは管理者だけ） |
| `Admins can delete only archived projects.` | 後ろの archived projects（消せるのはアーカイブ済みのものだけ） |
| `... only apply to accounts created after June 1` | 動詞の前にあるが、後ろの accounts created after June 1 |
| `... can only read repositories` | 動詞の read（読むことしかできない） |

::example{#limits-only-apply-new}

only は apply（当てはまる）の前にあるが、「だけ」が掛かるのは、後ろの accounts created after June 1。2 つめの文が、それより前のアカウントは今の制限のまま、と言っている。動詞の前の only は、このように後ろの語を限ることが多い。

::example{#token-can-only-read}

こちらは、only が動詞の read を限っている。2 つめの文が、push（送る）も delete（消す）もできない、と read のほかの動作を並べている。動詞の前の only が、動詞を限るか、後ろの語を限るかは、形だけでは決まらない。何と比べて「だけ」なのかを、前後の文から探す。

## no longer と not ... until ── 前と今とこれから

| 書かれている形 | 読み方 |
| --- | --- |
| `is no longer supported` / `is not supported anymore` | 前は対応していたが、今はもうしていない |
| `is not supported yet` / `is not yet supported` | 今はまだしていない（これからするかもしれない。20-1） |
| `is still supported` | 前も今も対応している（21-1） |
| `does not take effect until B` | B までは反映されない（B の後に反映される、と読むことが多い） |

::example{#v1-no-longer-supported}

no longer は「もう〜ない」で、前は対応していたことが前提にある。2 つめの文の now が、今はもう 410（もう無い）を返すことを言う。not yet（まだ〜ない。20-1）は、今はしていないが、これからするかもしれないことで、向きが逆になる。

::example{#config-not-until-restart}

not ... until B は「B までは〜ない」。worker.yaml を書き換えただけでは反映されず、再起動した後に反映される、と読める。4-4 の `Do not close this window until ...` は、同じ形を命令に使い、それまでの間は閉じないでほしい、という禁止の期間を言っている。

:::note{tone="pitfall"}
no longer の後ろに than があると、24-2 の no more than と同じ、比べる形になる。`Each session lasts no longer than 8 hours.` は「1 回のセッションは、8 時間より長くは続かない（8 時間以内）」で、「もう 8 時間ではない」ではない。no longer を見たら、後ろに than があるかを確かめる。
:::
