---
key: comparison-and-quantity.multiples
title: twice as と three times ── 何が何倍か
summary: 倍は、倍数の語（twice・three times・half）を as ... as・比較級・the + 名詞の前に置いて言う（twice as fast as・3x faster・twice the size of）。倍数の後ろの語（fast・long・many・size）で何が何倍かを、as・than・of の後ろで元の値を決めてから読む。30% less ... than は、元の値から 30% を引いた量。
kind: read
minutes: 9
status: published
examples:
  - id: encoder-twice-as-fast
    source: changelog
    en: "The new image encoder is [[twice as fast as]] the old one."
    ja: "新しい画像のエンコーダーは、古いものの 2 倍速い。"
  - id: cold-start-three-times-as-long
    source: docs
    context_ja: サーバーレスの関数の説明
    en: "A cold start can take [[three times as long as]] a warm start."
    ja: "コールドスタート（止まっていた状態からの起動）は、ウォームスタートの 3 倍の時間がかかることがある。"
  - id: staging-half-as-many-nodes
    source: docs
    context_ja: テスト環境の説明
    en: "The staging cluster has [[half as many nodes as]] the production cluster."
    ja: "ステージングのクラスターのノードの数は、本番のクラスターの半分。"
  - id: builds-up-to-3x-faster
    source: changelog
    en: "With remote caching, builds can be [[up to 3x faster]]."
    ja: "リモートキャッシュを使うと、ビルドは最大 3 倍速くなる。"
  - id: worker-30-percent-less-memory
    source: changelog
    context_ja: v2 のリリースノート
    en: "The worker now uses [[30% less memory than]] it did in v1."
    ja: "ワーカーが使うメモリは、v1 のときより 30% 少なくなった。"
figures:
  - id: twice-as-fast-structure
    kind: sentence_diagram
    sentence: "The new image encoder is twice as fast as the old one."
    segments:
      - { text: "The new image encoder", role: subject, label_ja: "主語（比べる一方）" }
      - { text: "is", role: be, label_ja: "be 動詞" }
      - { text: "twice as fast", role: complement, label_ja: "倍数 + as + 形容詞（何が何倍か）" }
      - { text: "as the old one", role: modifier, label_ja: "as + 元の値（比べる相手）" }
    caption_ja: "as ... as（同じくらい）の前に twice を置いて「2 倍」。倍になるのは fast（速さ）で、元の値は後ろの as の相手（古いエンコーダー）。"
exercises:
  - key: arm-half-as-long
    type: choice
    source: issue
    context_ja: インスタンスの種類を替える提案
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "On ARM instances, this job takes half as long as on x86 instances."
    choices:
      - "ARM のインスタンスでは、このジョブにかかる時間が x86 の半分だ"
      - "ARM のインスタンスでは、このジョブにかかる時間が x86 の 2 倍だ"
      - "ARM と x86 のインスタンスで、このジョブにかかる時間は同じくらいだ"
      - "ARM のインスタンスでは、このジョブにかかる時間が x86 の 1.5 倍だ"
    answer: 0
    hint_ja: "この節の図と「倍数 + as ... as」の表を見直し、as の後ろが何を省いた形かを確かめる。"
    explanation_ja: "half as long as は「〜の半分の長さ（時間）」。as の後ろの on x86 instances は、this job takes ... on x86 instances（x86 で、このジョブにかかる時間）を短くした形で、これが元の値。ARM では、その半分の時間で終わる。「2 倍だ」は、as の後ろの x86 ではなく ARM を元の値にして、逆に読んだもの。「同じくらいだ」は、half を読み落として、as long as（同じくらいの長さ）と読んだもの。「1.5 倍だ」は、half を「元の値に半分を足す」と読んだもの。half as long as は、かかる時間が元の値の半分であることを言う。"
    mistake_ja: "どちらが元の値かを逆にして、ARM のほうが 2 倍かかると読みやすい。as の後ろ（x86）が元の値で、ARM はその半分の時間。"
  - key: worker-twice-as-many
    type: fill_blank
    source: pull_request
    context_ja: ワーカーを作り直した PR の説明
    prompt_ja: "「新しいワーカーは、1 分に、古いワーカーの 2 倍の数のジョブを処理する。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The new worker processes ____ as many jobs per minute as the old one."
    accepted: ["twice"]
    hint_ja: "「倍数 + as ... as」の表を見直す。"
    explanation_ja: "「2 倍の数」は、as many + 名詞の複数 + as（同じくらいの数）の前に twice を置いた twice as many jobs as。as の後ろの the old one（古いワーカー）が元の値。double も「2 倍」だが、double the number of jobs のように the + 名詞 の前に置くことが多く、as many の前にはふつう置かない。two times も同じ意味だが、2 語なのでこの空所には入らない。half（半分）・three（3 倍は three times）は、和文の「2 倍」と合わない。"
    mistake_ja: "「2 倍」から double を入れやすい。as ... as の前に置いて「〜の 2 倍」と言う 1 語は twice。"
  - key: image-40-percent-smaller
    type: choice
    source: pull_request
    context_ja: コンテナのイメージを小さくした PR の説明
    prompt_ja: "前のイメージが 500 MB だったとき、新しいイメージの大きさはどれくらいですか。"
    sentence: "The new container image is 40% smaller than the old one."
    choices:
      - "約 200 MB"
      - "約 700 MB"
      - "約 300 MB"
      - "約 360 MB"
    answer: 2
    hint_ja: "「割合の more・less と、回数の twice」の見出しを見直し、元の値がどれかを決める。"
    explanation_ja: "40% smaller than the old one は「前のものより 40% 小さい」。元の値は than の後ろの the old one（前のイメージ。500 MB）で、その 40%（200 MB）を引いた約 300 MB。「約 200 MB」は、40% smaller を「40% の大きさになった」と読んだもの（7-2 の by と to の取り違えと同じ）。「約 700 MB」は、smaller を larger と読んだもの。「約 360 MB」は、「前のものは新しいものより 40% 大きい」と読み替えて、500 を 1.4 で割ったもの。40% は、than の後ろの元の値（前のイメージ）にかける。"
    mistake_ja: "40% smaller を「40% の大きさになる」と読んで、200 MB と答えやすい。割合 + 比較級 + than は差を言い、元の値から 40% を引く。"
  - key: caching-up-to-5x
    type: reorder
    source: pull_request
    context_ja: キャッシュを足した PR の説明
    prompt_ja: "「キャッシュで、このページは最大 5 倍速く読み込まれるようになる。」という意味になるように並べ替えてください。"
    tokens: ["load", "Caching", "up", "this", "makes", "5x", "page", "to", "faster."]
    answers:
      - ["Caching", "makes", "this", "page", "load", "up", "to", "5x", "faster."]
    hint_ja: "「何が何倍かを決める」の例文を見直す。大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。"
    explanation_ja: "主語の Caching の後ろに makes を置き、makes + 何を + 動詞の原形（〜を…させる）の形で this page load と続ける。どれだけ速くかの up to 5x faster（最大 5 倍速く）を最後に置く。up to は上限（24-2）で、5x のすぐ前に付け、5 倍が上限であることを言う。5x faster は、ふつう速さが 5 倍（時間が 5 分の 1）と読む。ピリオドの付いた faster. が文の終わり。"
    mistake_ja: "和文の「最大」を、文の頭や makes の前に置きやすい。up to は、上限の数（5x）のすぐ前に置く。"
---

## 倍数 + as ... as

24-1 の as ... as（同じくらい）の前に倍数の語を置くと、「〜の何倍」になる。twice（2 倍）・three times（3 倍）・half（半分）。as の後ろが **元の値**（比べる相手）。

::figure{#twice-as-fast-structure}

::example{#encoder-twice-as-fast}

新しいエンコーダーの速さは、古いものの 2 倍。同じ画像なら、かかる時間はおよそ半分になる。

::example{#cold-start-three-times-as-long}

three times as long as は「3 倍の長さ」で、かかる時間が 3 倍。can は「〜することがある」（5-1）で、いつも 3 倍になるとは言っていない。

::example{#staging-half-as-many-nodes}

half as many nodes as は「半分の数のノード」。数えられる名詞の数を比べるときは as many + 名詞の複数 + as、数えない名詞の量なら as much + 名詞 + as（`twice as much storage as`）。

| 書かれている形 | 読み方 |
| --- | --- |
| `twice as fast as X` | X の 2 倍速い |
| `three times as long as X` | X の 3 倍の長さ（時間） |
| `half as many nodes as X` | X の半分の数のノード |
| `twice as much storage as X` | X の 2 倍の容量 |
| `three times faster than X` | X の 3 倍速い、と読むことが多い（比較級の前に倍数を置く形。下の「気をつけること」） |
| `twice the size of X` | X の 2 倍の大きさ（倍数 + the + 名詞 + of） |
| `3x faster` | 3 倍速い、と読むことが多い（three times faster と同じ形） |
| `a 3x speedup` | 3 倍速くなること |

## 何が何倍かを決める

倍数の後ろの語（fast・long・many・much・size）で、何が何倍かが決まる。速さが 2 倍なら、かかる時間は半分。時間が 3 倍なら、遅くなっている。

::example{#builds-up-to-3x-faster}

3x faster は、ふつう速さが 3 倍（かかる時間が 3 分の 1）と読む。up to が付いているので、3 倍は上限（24-2）で、いつも 3 倍になるとは言っていない。9 分かかるビルドなら、いちばん速くて 3 分ほど。

:::note{tone="pitfall"}
three times as long と three times faster は、同じ three times でも向きが逆。long（長さ）なら時間が 3 倍で遅くなり、faster（速さ）なら、ふつう時間が 3 分の 1 になる。また、three times faster than X・three times more than X は「X の 3 倍」と読むことが多いが、「X より 3 倍ぶん多い（X の 4 倍）」の意味で書く人もいる。three times less than も、3 分の 1 の意味で書かれることが多いが、読み方が揺れる。数が大事な所では、倍の言い方だけで決めずに、as ... as の形か、文書に書かれた実際の値（`from 9 minutes to 3 minutes`）で確かめる。
:::

## 割合の more・less と、回数の twice

::example{#worker-30-percent-less-memory}

30% less memory than it did in v1 は「v1 のときより 30% 少ないメモリ」。元の値（v1 のときのメモリ）から 30% を引いた、v1 の 7 割。7-2 の by 30%（30% だけ）と同じく差を言っていて、「30% になった」とは読まない。

| 書かれている形 | 読み方 |
| --- | --- |
| `30% less memory than X` | X より 30% 少ない（X の 7 割） |
| `20% more requests than X` | X より 20% 多い（X の 1.2 倍） |
| `50% smaller than X` | X より 50% 小さい（X の半分） |
| `retried twice` / `failed three times` | 2 回やり直した・3 回失敗した（回数。20-2） |

twice・three times には、回数を言う使い方（`retried twice` は 2 回やり直した）と、as ... as・比較級・the + 名詞の前に置いて倍を言う使い方（`twice as fast` は 2 倍速い、`twice the size of the old disk` は古いディスクの 2 倍の大きさ）がある。20-2 の have + 過去分詞 + three times（今までに 3 回）の形でも、grow・increase（増える）のような動詞では、`Traffic has grown three times since January.` のように、3 回増えたとも 3 倍に増えたとも読めることがある。こうした文は、前後の文や実際の値で決める。
