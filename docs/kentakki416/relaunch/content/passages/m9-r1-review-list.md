# M9-R1 読解の問題の追加（1 回目）の確認の一覧

main の `generate:questions` で、自分の DB（`tech-english_dev_e73`。オーナーの `tech-english_dev` の写し）の本文候補から 50 件を生成し、確かめて直したうえで 49 件を自分の DB で公開した。オーナーの DB には何も書いていない（`import:passages` の計画だけを作った。`--apply` は統括がする）。

## 結論

- 公開 49 件・捨てた 1 件（1826）。自分の DB の公開は 48 → 97 件（Easy 37・Normal 59・Hard 1）。分野は frontend 42（43%）・infra 30（31%）・backend 25（26%）で、50% を超える分野は無い。完了の条件（85 件以上・Easy 25 件以上・50% 超の分野なし）を満たす
- 個人の学習用のライセンスのソースは含まない（公開した 97 件は CC-BY-4.0 50・MIT 33・Apache-2.0 14）
- 費用は生成と検証で **$2.97**（1 件 $0.03〜0.11、平均 $0.059。上限 $6）。レビューの直しはモデルを呼んでいないので 0
- オーナーの DB の公開中の件数（`GET /api/passage` が返す件数）は **48**（統括の `--apply` の前。DB の `passages` テーブルの `status` カラムが `published` の数で確かめた。ポート 8080 の api は触っていない）。`--apply` の後は 97 になる見込み

## 今回したこと

1. 本文候補から 50 件を選んだ（backend・infra 35 件〈70%〉、直した後で 300 語以下 38 件〈76%〉、平均の文の長さが短いものを多めに）。生成は 50 件とも下書きになり、失敗・却下は 0
2. 検証モデルの答えは 167 問すべてで正解と一致。要確認は 2 件（939・1166。単語問題の語句を用語集に足したが意味が空）
3. コピーの検査（詳細問題の正解が本文と 5 語以上続けて同じ）でのやり直しは 6 件（**12%**。1137・1704・1869・2016・2078・968）。ほかに和訳の選択肢が抜けたやり直しが 3 件（1157・1912・2037）。どれも 2 回目で通った
4. 作者でない人のレビュー（must 1・imo 9・nit 16）をすべて直し、同じ種類が 2 件以上あった 4 種類を 50 件全部に広げて確かめた（下の「4 種類を 50 件に広げた結果」）
5. 利用者として 5 件を解いた（下の「利用者として解いてみた結果」）
6. 自分の DB で 49 件を公開し、`export:passages` と `import:passages` の計画（`--apply` なし）を作った

## 4 種類を 50 件に広げた結果

| 種類 | 確かめ方 | 見つけた数 | 直し方 |
| --- | --- | --- | --- |
| 1 見出し・図・表・コードの残りか穴 | 「:」で終わる段落、見出しだけの段落、段落の頭にくっついた見出し、below・following・diagram・example などの語を全件で探し、1 件ずつ本文と設問を見た | 19 件（下の節） | 設問が穴に頼らないものは、ブロックの中の文を直すか、残りのブロックを抜いた。設問が頼るもの・段落番号がずれるものは捨てた（1826） |
| 2 訳と解説の誤字 | 和文の中の英大文字 1〜2 字・「段階 N」・句読点の重なりを機械で探し、本文の和訳は 49 件すべてを英文と読み比べた | 4 件（1137・1650・1930・2076）とレビューの 1157・1826 | 直した |
| 3 単語問題の選択肢の形と誤りの理由 | 公開した 45 問すべてで、選択肢が対象の語句と同じ形（品詞・時制・目的語の有無）か、解説が誤りの選択肢それぞれを中身で退けているかを見た | 形 11 問・理由 13 問 | 選択肢を語句の形にそろえ、解説に誤りの理由を足した。あわせて単語問題の prompt_ja を「段落 N の「X」に最も近い意味はどれですか。」にそろえた（19 問） |
| 4 Easy の重い文 | Easy 33 件で、30 語以上か節が 3 つ以上の文を数えた。2 つ以上あるか、40 語以上の文があるものを重いとした | 6 件（219・1048・1166・1658・1676・2037） | Normal にし、制限時間を計算式で計算し直した。残った Easy 27 件は重い文が 1 つ以下 |

## 本文の切り出しの残り（passage-extractor の直しの材料）

50 件のうち **19 件（38%）** に、見出し・図・表・コードを切り出したときの残りか穴があった。形ごとの数と例は次のとおり。

| 形 | 件数 | 例の ID |
| --- | --- | --- |
| コードか画像が抜け、それを指す「:」で終わる段落が残る（「Create a file `main.py`:」など） | 6 | 939・968・1051・1658・1704・1726 |
| 見出しが次の段落の頭にくっつく（「Vitest Since the official setup…」、定義の一覧の語が段落の頭に付く） | 2（5 か所） | 1157・1967 |
| 中身の無い見出しが続く（スポンサーのロゴだけの節、各項目の見出しだけが続く頭） | 2 | 1048・1754 |
| 図・表・動く例が抜け、それを指す文が残る（「The diagram below」「the current supported Vite versions are.」「you can try it!」） | 4 | 2081・551・159・203 |
| 切り出していない節を「below」で指す文が残る | 2 | 1137・1157 |
| リンクだけの段落・一覧が残る（URL だけ、「See also:」「Additional context:」の後のリンク名） | 3 | 1048・1166・1826 |
| mermaid の図の定義が本文の段落とコードに入る | 1 | 1826 |
| テンプレートの変数が空のまま残る（「such as v, the latest minor release」） | 1 | 1891 |
| 表が箇条書きに平らになる（行の見出しと中身が交互に並ぶ） | 1 | 1899 |

admin の問題の編集（`PUT /api/admin/passage/:id`）はブロックの数を変えられないので、ブロックごと抜く 4 件（1048・1166・551・1754）は、自分の DB で SQL を直接流して抜いた。設問の根拠と用語集のブロック番号を詰め、抜いたブロックの用語集の行は外し、その後に何も変えない PUT を通してサーバーの検査を通した。PUT は `word_count` カラムを数え直さないので、本文を直した 13 件は passage-extractor と同じ数え方で数え直し、49 件の制限時間を計算式で計算し直した。

## 利用者として解いてみた結果

web（自分の DB）で 5 件を解いた。5 件とも 3 / 3 で、読みにくいところ・設問と本文の食い違いは無かった。

| ID | 難易度 | 見たこと |
| --- | --- | --- |
| 2016 | Easy（201 語・4:30） | 文が短く、設問も段落 1・4・5 から素直に答えられる。Easy のまま |
| 1754 | Easy（203 語・4:30） | 空の見出しを抜いた後、kube-controller-manager の見出しから自然に始まる。Easy のまま |
| 939 | Easy（220 語・4:30） | 段落 9 を直した後、コードが無くても話がつながる。Easy のまま |
| 1157 | Normal（192 語・4:00） | 見出しを分けた後、ホワイトボックスとブラックボックスの対比が読み取りやすい。Normal のまま |
| 2037 | Normal（260 語・4:30） | 段落 5・6 の用語（VLAN tagging、underlay network）が重く、Normal にしてよかった |

気づいたこと：詳細・要旨などの設問（単語問題を除く 117 問）で、正解がいちばん長い選択肢になっているものが **100 問（85%）** あった。選択肢の長さで正解を当てられてしまう。生成のプロンプトの直し（コードの変更）なので、別の step にする。

## 公開した問題の一覧（50 件）

| ID | 題（取得元へのリンク） | ソース（ライセンス） | 難易度 | 長さ | 判定 | 直したこと |
| --- | --- | --- | --- | --- | --- | --- |
| 1048 | [FastAPI](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/index.md) | FastAPI 公式ドキュメント（MIT） | Normal | 284 語・3 問・4:30 | 公開 | 空の見出し 4 つ（Sponsors など）と「Other sponsors」を抜き、URL だけの段落 1・2 を文に（nit・型1）。引用の 45 語の文は残すので Easy → Normal（nit・型4） |
| 1051 | [Python Types Intro](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/python-types.md) | FastAPI 公式ドキュメント（MIT） | Easy | 264 語・3 問・5:00 | 公開 | コードが抜けた段落 8 を、何の例かが分かる文に（型1）。単語問題の選択肢を、副詞句の from scratch に合う形に（型3） |
| 1658 | [Dependencies](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/dependencies/index.md) | FastAPI 公式ドキュメント（MIT） | Normal | 327 語・4 問・5:30 | 公開 | コードが抜けた段落 14 の「:」と段落 16「2 lines.」を直す（型1）。単語問題の選択肢を Enforce に合う形に（型3）。Easy → Normal（型4） |
| 1650 | [Use `CORSMiddleware`](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/cors.md) | FastAPI 公式ドキュメント（MIT） | Easy | 260 語・3 問・5:00 | 公開 | 和訳の誤字「アクセスできるようにすべての」→「すべき」（型2） |
| 1676 | [Middleware](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/middleware.md) | FastAPI 公式ドキュメント（MIT） | Normal | 274 語・3 問・4:30 | 公開 | Easy → Normal（41 語の文。型4）。単語問題の誤りの理由（型3） |
| 1710 | [The `password` flow](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/first-steps.md) | FastAPI 公式ドキュメント（MIT） | Easy | 257 語・3 問・5:00 | 公開 | 単語問題の誤りの理由（型3） |
| 1716 | [OpenID Connect](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/index.md) | FastAPI 公式ドキュメント（MIT） | Easy | 332 語・4 問・6:00 | 公開 | 直すところなし |
| 1704 | [Response Status Code](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/response-status-code.md) | FastAPI 公式ドキュメント（MIT） | Easy | 379 語・4 問・6:30 | 公開 | 画像が抜けた段落 12 の「:」を直す（nit・型1） |
| 990 | [Benchmarks](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/benchmarks.md) | FastAPI 公式ドキュメント（MIT） | Normal | 499 語・5 問・7:30 | 公開 | 直すところなし |
| 939 | [OpenTelemetry](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/advanced/opentelemetry.md) | FastAPI 公式ドキュメント（MIT） | Easy | 220 語・3 問・4:30 | 公開 | コードが抜けた段落 9 の「:」を、文として読める形に（nit・型1）。Q3 の答えを「without human action」に（nit）。用語集の「automatically」の意味を入れて要確認を外す |
| 968 | [WebSockets](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/advanced/websockets.md) | FastAPI 公式ドキュメント（MIT） | Easy | 211 語・3 問・4:30 | 公開 | コードが抜けた段落 10・11 の「:」を直す（型1）。単語問題の誤りの選択肢「common」は文に当てはまりうるので「simple」に替え、理由を足す（型3） |
| 1726 | [Server-Sent Events (SSE)](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/server-sent-events.md) | FastAPI 公式ドキュメント（MIT） | Normal | 242 語・3 問・4:30 | 公開 | コードが抜けた段落 10・16 の「:」を直す（型1） |
| 1736 | [Testing](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/testing.md) | FastAPI 公式ドキュメント（MIT） | Easy | 208 語・3 問・4:30 | 公開 | 直すところなし |
| 1025 | [`fastapi dev`](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/fastapi-cli.md) | FastAPI 公式ドキュメント（MIT） | Normal | 221 語・3 問・4:00 | 公開 | 単語問題の prompt の「to:」と、選択肢の頭の大文字を直す（型3） |
| 1930 | [Core Components](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/components.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 224 語・3 問・4:30 | 公開 | 解説と prompt_ja の「段階1」「段階8」を「段落」に（imo・型2） |
| 1932 | [What you can do with kubectl](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/kubectl.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 284 語・3 問・5:00 | 公開 | 直すところなし |
| 1754 | [kube-controller-manager](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/architecture/_index.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 203 語・3 問・4:30 | 公開 | 頭の空の見出し 3 つ（kube-apiserver・etcd・kube-scheduler）を抜き、題を kube-controller-manager に（型1）。単語問題の誤りの理由（型3） |
| 1783 | [Planning a cluster](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/cluster-administration/_index.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 220 語・3 問・4:30 | 公開 | 直すところなし |
| 1912 | [Should I add a custom resource to my Kubernetes cluster?](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/extend-kubernetes/api-extension/custom-resources.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 240 語・3 問・4:30 | 公開 | 直すところなし |
| 1899 | [Use cases](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/containers/images.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 272 語・3 問・5:00 | 公開 | 表が箇条書きに平らになっている（型1）。順に読めて設問も解けるので残す |
| 1891 | [Image names](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/containers/images.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 379 語・4 問・6:00 | 公開 | テンプレートの変数が抜けた「(such as v, the latest minor release)」を消す（型1）。単語問題の誤りの理由（型3） |
| 1757 | [What is cgroup v2?](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/architecture/cgroups.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 217 語・3 問・4:00 | 公開 | 単語問題の選択肢を relies on に合う形（三単現）にし、理由を足す（型3） |
| 1942 | [Labels](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/working-with-objects/common-labels.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 272 語・3 問・5:00 | 公開 | 直すところなし |
| 1826 | [Autoscalers](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/cluster-administration/node-autoscaling.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 487 語・5 問・7:30 | 捨てた | **捨てた**。本文に mermaid の図の定義（段落 2）とリンクだけの一覧（段落 8〜12・14〜18）が残り、消すと段落 7・20・21 を指す設問と合わなくなる（imo・型1） |
| 1869 | [Supporting multiple clusters, users, and authentication mechanisms](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/configuration/organize-cluster-access-kubeconfig.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 229 語・3 問・4:30 | 公開 | 単語問題の選択肢（レビュー前）。レビューで問題なし |
| 2037 | [Network drivers](https://github.com/docker/docs/blob/main/content/manuals/engine/network/drivers/_index.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 260 語・3 問・4:30 | 公開 | Easy → Normal（30 語以上の文が 2 つ。型4） |
| 2070 | [Container layer basics](https://github.com/docker/docs/blob/main/content/manuals/engine/storage/_index.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 228 語・3 問・4:00 | 公開 | 直すところなし |
| 2076 | [Why use the containerd image store](https://github.com/docker/docs/blob/main/content/manuals/engine/storage/containerd.md) | Docker 公式ドキュメント（Apache-2.0） | Easy | 200 語・3 問・4:00 | 公開 | 解説の「段階」3 か所を「段落」に（型2）。単語問題の誤りの理由（型3） |
| 2081 | [Images and layers](https://github.com/docker/docs/blob/main/content/manuals/engine/storage/drivers/_index.md) | Docker 公式ドキュメント（Apache-2.0） | Easy | 298 語・4 問・6:00 | 公開 | 数の合わない「four commands」と、抜けた図を指す「The diagram below」の文を消す（nit・型1）。Q4 の解説（imo）。Q3 の誤りの理由（型3） |
| 1990 | [Compose Watch versus bind mounts](https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/file-watch.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 254 語・3 問・4:30 | 公開 | 単語問題の誤りの理由（型3） |
| 1994 | [When not to use init containers](https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/init-containers.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 325 語・4 問・5:30 | 公開 | 直すところなし |
| 2001 | [Default network and service discovery](https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/networking.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 430 語・4 問・6:30 | 公開 | 単語問題の選択肢を、目的語を含まない形に（型3） |
| 1995 | [When to use jobs](https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/jobs.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 300 語・3 問・4:30 | 公開 | Q2 の解説を、誤りの選択肢の後半に絞る（nit）。単語問題の選択肢を、目的語を含まない形に（型3） |
| 2016 | [Why do my services take 10 seconds to recreate or stop?](https://github.com/docker/docs/blob/main/content/manuals/compose/support-and-feedback/faq.md) | Docker 公式ドキュメント（Apache-2.0） | Easy | 201 語・3 問・4:30 | 公開 | 単語問題の解説（nit）と prompt の「to:」（nit・型3） |
| 2078 | [Lazy pulling](https://github.com/docker/docs/blob/main/content/manuals/engine/storage/containerd.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 202 語・3 問・4:00 | 公開 | 直すところなし |
| 149 | [Purity: Components as formulas](https://github.com/reactjs/react.dev/blob/main/src/content/learn/keeping-components-pure.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 311 語・4 問・6:00 | 公開 | 単語問題の誤りの選択肢を語句に合う形に（レビュー前）。誤りの選択肢を退ける理由を足す（型3） |
| 210 | [You might not need an Effect](https://github.com/reactjs/react.dev/blob/main/src/content/learn/synchronizing-with-effects.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 203 語・3 問・4:30 | 公開 | Q2 の選択肢を Because の形に（imo）。Q3 の選択肢を、目的語を取らない trigger に合う形に（imo）。Q3 の prompt_ja（nit） |
| 203 | [When a regular variable isn’t enough](https://github.com/reactjs/react.dev/blob/main/src/content/learn/state-a-components-memory.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 229 語・3 問・4:30 | 公開 | 段落 2 の「Here's a component」「(you can try it!)」を直す（型1）。単語問題の誤りの理由を足す（型3） |
| 159 | [Best practices for DOM manipulation with refs](https://github.com/reactjs/react.dev/blob/main/src/content/learn/manipulating-the-dom-with-refs.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 288 語・3 問・5:00 | 公開 | 動く例（デモ）を指す段落 3・4 を、例を思い浮かべさせる文に直す（型1） |
| 219 | [Step 3: Find the minimal but complete representation of UI state](https://github.com/reactjs/react.dev/blob/main/src/content/learn/thinking-in-react.md) | React 公式ドキュメント（CC-BY-4.0） | Normal | 471 語・5 問・7:30 | 公開 | Easy → Normal（30 語以上か節 3 つ以上の文が 3 つ。型4） |
| 1166 | [IDE Support](https://github.com/vuejs/docs/blob/main/src/guide/typescript/overview.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 300 語・4 問・5:30 | 公開 | 用語集の「provides」の意味を入れて要確認を外す。Easy → Normal（imo・型4）。Q1 の根拠を段落 1 にし、解説で段落 1〜3 と 4 以降を示す（nit）。Q4 の解説（nit）。末尾のリンクだけの「See also」の 3 段落を抜く（型1） |
| 1137 | [Render Pipeline](https://github.com/vuejs/docs/blob/main/src/guide/extras/rendering-mechanism.md) | Vue 公式ドキュメント（CC-BY-4.0） | Easy | 301 語・4 問・6:00 | 公開 | 和訳の誤字「コンパイルS時」（型2）。抜けた節を指す「(which we will discuss below)」を消す（型1）。単語問題の誤りの理由（型3） |
| 1157 | [Composables](https://github.com/vuejs/docs/blob/main/src/guide/scaling-up/testing.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 192 語・3 問・4:00 | 公開 | 段落 5 の和訳（must）。段落の頭にくっついた見出し「Vitest」と、段落 3・4 の「Whitebox: Unit Testing」「Blackbox: Component Testing」を分ける（imo・型1）。抜けた節を指す「below」の文 2 つを消す（型1） |
| 1101 | [Bundle Size and Tree-shaking](https://github.com/vuejs/docs/blob/main/src/guide/best-practices/performance.md) | Vue 公式ドキュメント（CC-BY-4.0） | Easy | 235 語・3 問・4:30 | 公開 | 単語問題の選択肢を、動詞の原形の ship に合う形に（型3） |
| 506 | [Dependency Pre-Bundling](https://github.com/vitejs/vite/blob/main/docs/guide/dep-pre-bundling.md) | Vite 公式ドキュメント（MIT） | Normal | 203 語・3 問・4:00 | 公開 | 単語問題の選択肢を、目的語を含まない形に（型3） |
| 552 | [Semantic Versioning Edge Cases](https://github.com/vitejs/vite/blob/main/docs/releases.md) | Vite 公式ドキュメント（MIT） | Easy | 243 語・3 問・4:30 | 公開 | 単語問題の誤りの理由を足す（型3） |
| 548 | [Why Vite](https://github.com/vitejs/vite/blob/main/docs/guide/why.md) | Vite 公式ドキュメント（MIT） | Normal | 429 語・4 問・6:30 | 公開 | 直すところなし（レビューでも問題なし） |
| 524 | [CSS Minification by Lightning CSS](https://github.com/vitejs/vite/blob/main/docs/guide/migration.md) | Vite 公式ドキュメント（MIT） | Normal | 297 語・3 問・4:30 | 公開 | 直すところなし |
| 551 | [Releases](https://github.com/vitejs/vite/blob/main/docs/releases.md) | Vite 公式ドキュメント（MIT） | Easy | 229 語・3 問・4:30 | 公開 | 表が抜けた段落 7「the current supported Vite versions are.」を抜く（nit・型1）。Q2 を段落 4 のパッチリリースの頻度の設問に替え、Q3 の答えを漏らさないように（nit）。Q3 の解説（nit） |
| 1967 | [How is this Handbook Structured](https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/The Handbook.md) | TypeScript 公式ドキュメント（CC-BY-4.0） | Normal | 211 語・3 問・4:00 | 公開 | 段落の頭にくっついた見出し「The Handbook」「Reference Files」を分ける（imo・型1）。単語問題の答えを「fuller and deeper」にし、選択肢の形をそろえる（nit・型3） |

難易度・長さは直した後の値。検証モデルの答え（`questions` テーブルの `verification_choice_index` カラム）は、選択肢を直した設問では直す前の選択肢を指したまま。

## オーナーの DB へ移す

- 書き出し：`DATABASE_URL=…/tech-english_dev_e73 pnpm export:passages --out=<ファイル> --passage-ids=<下の 49 件>`（7 ソース・49 件）
- 計画（`--apply` なし）：`DATABASE_URL=…/tech-english_dev pnpm import:passages --file=<ファイル>`。7 ソースはすべて unchanged、新しいタグなし、49 件すべて replace（移す先で公開したことが無い）
- 49 件の ID：1048,1051,1658,1650,1676,1710,1716,1704,990,939,968,1726,1736,1025,1930,1932,1754,1783,1912,1899,1891,1757,1942,1869,2037,2070,2076,2081,1990,1994,2001,1995,2016,2078,149,210,203,159,219,1166,1137,1157,1101,506,552,548,524,551,1967

## 戻し方

- 自分の DB の直す前の写し：`pg_dump` の 2 つ（レビューの直しの前・ブロックを抜く前）を作業のフォルダに置いた。PUT の前の詳細は問題ごとに JSON で残した
- オーナーの DB に移した後に戻すときは、admin で公開をやめる（挑戦が付く前なら `import:passages` の replace で置き換えられる）

## オーナーの DB への取り込み（統括、2026-12-27 11:13 JST）

- 退避：`~/Library/Application Support/tech-english/backups/backup-tech-english_dev-before-m9-r1.sql.gz`
- 作者の書き出し（7 ソース・49 件）をオーナーの DB（`postgres@localhost:5433/tech-english_dev`）に `import:passages` で入れた。計画を統括が流し直して `insert 0, replace 49, unchanged 0, skip 0` を確かめてから `--apply`。流した後の計画は `unchanged 49`
- オーナーの DB の公開中：48 → **97 件**（Easy 37・Normal 59・Hard 1）。本文候補は 904 → 855
- 読み上げの音声は作っていない（M0-5 と同じ。読み上げは「準備中」と出る）
- 本番へは、デプロイの後に M0-5a の手順で、オーナーの DB から `export:passages --passage-ids=<上の 49 件>` で書き出し直して入れる（scratchpad の書き出しのファイルは消えることがあるため）
