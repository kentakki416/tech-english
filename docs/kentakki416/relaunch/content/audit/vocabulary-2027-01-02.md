# 単語帳の最初の束（517 語・12 分野）の監査

- 対象：main `dc656790` の `domain/feature/starter-vocabulary/content/`（12 ファイル）と、監査用の写しの DB `tech-english_dev_audit`（SELECT だけ）
- 読んだもの：517 語すべて（意味・補足・例文・和訳）。公開中の読解 197 本の本文（コードのブロックとインラインコードは除く）と `passage_glossary_entries` テーブルの 3,008 行（1,892 語）
- 作業用のファイル：`/private/tmp/claude-501/s/961161768398/scratchpad/audit/work/`（`vocab.json`・`corpus-result.json`・`checks.cjs`・`gaps.cjs`）

## ① 結論

1. **量**：「最初の束」としては十分（完成の定義 #3 の 300 語を満たし、1 日 20 語で 26 日分）。ただし、読解に出る語とのつながりが弱い。単語帳の 517 語のうち、読解の本文に 1 回でも出るのは 277 語（54%）。一方で、読解によく出る文書の基本語とつなぎの句が約 60 個抜けている（handle・integrate・declare・based on・instead of など）
2. **質：A**。517 語すべてを読んで、意味・例文・補足の事実の誤りは 0 件。検査は ERROR 0・WARN 0。DB とファイルの差も 0。直したほうがよい点は imo 6・nit 8 で、どれも小さい
3. **いちばん大きい問題**：発音がまだ 1 語も作られておらず、この作り方では略語の読みを誤るおそれが高い。音声合成（Polly neural・plain text）には小文字の見出し語をそのまま渡しているので、eta・imo・ptal などが 1 文字ずつ読まれない見込み（**must 1**。本番の `generate:word-audio` の前に直す）。学習の効果で見ると、上の①の「読解によく出る語が抜けている」ことが次に大きい

## ② 量

### 今の数と内訳

| 分野 | 語数 | 難しさ 1 / 2 / 3 | 読解の本文に出る語 |
| --- | --- | --- | --- |
| reading-basics（読み方の基礎語） | 42 | 9 / 23 / 10 | 25（60%） |
| action-verbs（動作の動詞） | 52 | 15 / 34 / 3 | 41（79%） |
| state-adjectives（状態の形容詞と副詞） | 45 | 4 / 22 / 19 | 27（60%） |
| logic-connectors（接続と論理の語） | 37 | 14 / 19 / 4 | 32（86%） |
| phrasal-verbs（句動詞） | 43 | 7 / 25 / 11 | 16（37%） |
| shifted-meanings（意味がずれる語） | 68 | 7 / 49 / 12 | 49（72%） |
| idioms（決まった言い回し） | 30 | 5 / 19 / 6 | 14（47%） |
| infra-operations（インフラと運用） | 40 | 3 / 25 / 12 | 20（50%） |
| security（セキュリティ） | 40 | 6 / 22 / 12 | 14（35%） |
| data（データとデータベース） | 40 | 3 / 27 / 10 | 15（38%） |
| testing-ci（テストと CI） | 40 | 7 / 23 / 10 | 17（43%） |
| issues-reviews（Issue と PR のやりとり） | 40 | 9 / 19 / 12 | 7（18%） |
| **計** | **517** | **89 / 307 / 121** | **277（54%）** |

- 品詞：動詞 177・名詞 129・形容詞 81・句動詞 48・熟語 45・前置詞 13・副詞 12・接続詞 12
- 例文の出どころ：docs 252・code_review 75・issue 48・chat 41・api_reference 37・pull_request 20・code_comment 20・changelog 9・error_message 6・cli 6・log 2・commit_message 1。例文はすべて自作
- `note_ja` カラムが null の語は 67 語（shifted-meanings と新しい 5 分野は 0）

### 1 日 20 語でどれだけもつか

- 新しい単語は 1 日 20 語まで（`VOCABULARY_DAILY_NEW_WORD_LIMIT`。Free と Pro で同じ）。最初の束だけを出すと **26 日**（難しさ 1 が 4.5 日 → 2 が 15 日 → 3 が 6 日）
- **Pro で読解をしない人**：約 4 週間で新しい単語が尽き、その後は復習だけになる
- **Free**：覚えていないカードは 200 枚まで。覚えるまで最短 41 日（間隔は 1・3・7・30 日）かかるので、10 日目ごろに 200 枚に届き、その後は覚えた分だけ新しい単語が出る。この束で 2 か月以上もつ
- **読解をする人**：新しい単語は「調べた単語 → 提出した問題の用語集 → 最初の束」の順に出る（`_buildEncountersCte`）。用語集は 1 本あたり平均 15.3 語（197 本で 1,892 語）あり、1 日 2 本読めば 20 語の枠を用語集だけで使い切る。そのため、最初の束は「問題を解く前の人」と「読解を休んだ日」のための語になる

### 読解の本文をどれだけ覆うか

- 単語帳の 1 語の見出し語が本文に出る回数は 1,665 回で、本文の内容語（機能語と一般の基本語を除いた 23,015 語）の 7.2%。よく出る語は by default 36 本・specify 32・dependency 32・behavior 23・note 21・so that 20・refer 19・apply 19・serve 19
- 単語帳の語のうち 212 語は、用語集にも同じ見出し語で出る（読んだ人には、問題の本文の 1 文でカードが作られる）
- issues-reviews（18%）・security（35%）・phrasal-verbs（37%）・data（38%）は本文にあまり出ない。読解のソースは公式ドキュメントで、Issue・PR・チャットの文が無いためで、語の選び方の誤りではない
- 分野の偏り：読解のソースは FastAPI 41・Kubernetes 29・Vue 22・React 22・Docker 21・Vite 13・Node.js 12・DuckDB 12・Prometheus 10・Travis CI 8・TypeScript 7（フロントエンドが 64 本・32%）。単語帳には、フロントエンド・API と HTTP・エラーメッセージの分野が無い（フロントエンドと API の語はカタカナで通じるものが多く、外したのは方針どおり）。エラーメッセージとログの語は、例文の出どころでも 517 語のうち 8 語（error_message 6・log 2）と少ない

### 足りない語の上位（読解の本文に出る本数の順。単語帳に無く、カタカナでそのまま通じる語は除いた）

数え方：197 本の本文で、活用形と派生語（handle なら handles・handled・handling・handler）を含めて、その語が出る本の数を数えた。「語注に載せた本数」は、その語を語注に載せた本の数。表の 40 語の出現は合わせて約 910 回で、単語帳の 1 語の見出し語すべての出現（1,665 回）の 55% にあたる

| 語 | 出る本数 | 語注に載せた本数 | 区分 | 補足 |
| --- | --- | --- | --- | --- |
| handle | 46 | 11 | 文書の基本の動詞 | 「扱う・処理する」。カタカナの「ハンドル」で読み違えやすい |
| define | 42 | 2 | 同上 | |
| require | 36 | 0 | 同上 | requires Node 22 のような使い方 |
| integrate | 32 | 21 | 同上 | 語注に載せた本がいちばん多い語 |
| store（動詞） | 31 | 2 | 同上 | 「保存する」。Vue の store（名詞）も数に入っている |
| based on / be based on | 30 | 14 | つなぎの句 | |
| execute | 29 | 9 | 文書の基本の動詞 | |
| declare | 25 | 15 | 同上 | 宣言する（declarative も含む） |
| maintain | 25 | 10 | 同上 | 単語帳には maintainer・maintenance window だけがある |
| implement | 20 | 7 | 同上 | |
| refer to | 19 | 19 | つなぎの句 | 単語帳には refer がある（imo 1） |
| instead of | 16 | 2 | つなぎの句 | |
| make sure | 15 | 5 | 同上 | |
| depend on | 14 | 10 | 同上 | 単語帳には rely on だけがある |
| synchronous / asynchronous | 13 | 9 | 形容詞 | 単語帳の sync はチャットの「すり合わせる」の意味だけ |
| identify・transform・adopt | 12 ずつ | 5・6・7 | 文書の基本の動詞 | |
| equivalent | 11 | 10 | 形容詞・名詞 | |
| represent | 11 | 2 | 文書の基本の動詞 | |
| modify | 10 | 4 | 同上 | |
| result in | 10 | 8 | つなぎの句 | |
| unique | 9 | 2 | 意味がずれる語 | 「一意の」。カタカナの「ユニーク（独特の）」と違う |
| built-in | 9 | 8 | 形容詞 | |
| due to | 9 | 6 | つなぎの句 | |
| leverage | 8 | 8 | 意味がずれる語 | 「活用する」。カタカナの「レバレッジ」と違う |
| lead to | 8 | 6 | つなぎの句 | |
| inspect・identical・restrict・deal with | 7 ずつ | 5・6・7・7 | 動詞・形容詞・句 | |
| inherit・keep in mind・take advantage of | 6 ずつ | 6・6・5 | 動詞・句 | |
| trade-off・in response to・come with・depending on・in other words・in practice | 5 ずつ | 5・5・5・0・3・3 | 名詞・句 | |

- カタカナで通じるので上の表から外した語：configure（48 本）・render（26）・optimize（17）・override（8）・chunk・annotation・lifecycle・prefix・nested・hierarchy・overhead
- エラーメッセージの語（denied・refused・unsupported・fatal・conflict・missing・unable to・stack trace など）は、読解の本文には少ないが、エンジニアがいちばん読む英語なので、次の束の分野に入れたい
- 言語と型の語（mutate・iterate・narrow・hoist・coerce・overload）は、今の本文にはほとんど出ない（TypeScript の本が 7 本のため）。読解に TypeScript などの本が増えるまでは後回しでよい

## ③ 質

### 見た範囲

- **全件を機械で確かめた**（517 語）：package の `check`（ERROR 0・WARN 0）、見出し語の重複（記号を除いても 0）、意味の完全一致 0、例文の重複（完全一致 0。近い例文 3 組）、欠けた項目 0、surface が例文にあるか（全件ある。検査が止める）、品詞と意味の形、意味の長さ（最長 26 字）、例文の長さ（最長 119 字）、製品・サービスの名前、発音の有無（`word_audios` テーブル）、DB とファイルの差
- **読んで確かめた**：517 語すべてを読んだ（各分野 30〜68 語のすべて）。見た観点は、技術の文脈の意味が先に来ているか、意味の正しさ、例文が技術文書として自然か、和訳の自然さ、略語の読み方、エンジニアの学習に役立つ語の選び方か
- **DB とファイル**：`starter_vocabulary_entries` テーブルの 517 行と、ファイルの 10 項目（分野・品詞・意味・補足・難しさ・表記・例文・和訳・出どころ・出典）の差は 0。依頼の前提の「最初の束の 8 語の直しを取り込んでいない」は、この写しでは起きていない（M9-V2 の取り込みで全部入っている）

### よい点

- 意味と補足の事実の誤りは見つからなかった。precision（DECIMAL(10, 2) の 10）、round（四捨五入に近い）、atomic な rename、p99 latency、nonce、smoke test、evict なども正しい
- shifted-meanings の 68 語は全部、一般の意味とのずれを補足に書いていて、この束でいちばん価値がある（deprecate・arbitrary・expensive・naive・trivial・honor・swallow など）
- 例文はどれも、技術文書・レビュー・Issue として自然な英語で、識別子はインラインコードになっている。和訳は意味の欄と合っている
- 取り違えやすい語の組を補足で説明している（robust と resilient、transient と ephemeral、authenticate と authorize、redact と mask、e.g. と i.e.、obsolete と deprecated）

### 問題の一覧

**must（1）**

| # | 語 | 根拠 | 直し方 |
| --- | --- | --- | --- |
| M1 | lgtm・ptal・fyi・imo・wip・eta（と e.g.・i.e.） | 発音は `word_audios` テーブルに最初の束の 2 語（caveat・resilient、ローカルの fake の音声）しか無く、本番では未生成。音声合成は `PollyTtsClient` が `Engine: neural`・`TextType: text` で、小文字の見出し語をそのまま渡す（`generate-word-audio.ts` の `text: claim.lemma`、SSML なし）。小文字の eta はギリシャ文字の「エータ」、imo は「イーモー」のように読まれる見込みが高い（エンジニアは E-T-A・I-M-O と読む）。e.g.・i.e. は for example・that is に読み替えられる見込み。**実際には聞いていないので予測**。誤った読みのまま出すと、学習者に間違った読みを教えることになる | 本番の `generate:word-audio` の**前に**、全部大文字で書く略語（surface が大文字）を SSML の `<say-as interpret-as="characters">` で読ませる。e.g.・i.e. は読み替えのままでよいかを決める。roadmap の M9-V2 の follow-up (3) は「聞いてから」の順なので、先に直す順に替える |

**imo（6）**

| # | 語 | 根拠 | 直し方 |
| --- | --- | --- | --- |
| I1 | refer（と correspond） | 意味が「（to と組んで）〜を指す」で、README の決まり（前置詞が無いと意味が変わる句動詞は前置詞まで含める）では refer to になる。用語集は 17 本で refer to を見出し語にしているので、読んだ人には refer to と refer の、意味が同じカードが 2 枚できる（カードは見出し語で 1 枚にまとまるため）。同じように見出し語の形がずれている組が、用語集との間に 44 組ある（compatible ⇔ compatible with 4 本、credential ⇔ credentials 3 本など。用語集の側の形のずれが多い） | **本番の `import:starter-vocabulary` の前なら、見出し語を変えても困る人はいない**（本番は 0 語。オーナーの DB で最初の束の語のカードは trigger の 1 枚だけ）。refer → refer to、correspond → correspond to に変える。用語集の形のずれ（複数形など）は、読解の生成の側で直す |
| I2 | trigger（testing-ci）・kick off（phrasal-verbs） | 例文がほぼ同じ文（Pushing a tag triggers / kicks off the release workflow.） | どちらかを別の場面に替える（trigger は「ファイルを保存すると再ビルドが動く」「この設定が通知を起こす」など） |
| I3 | escalate | 意味が「（上の担当・別のチームに）上げる」、和訳が「基盤のチームに上げてください」。日本の現場では「エスカレーションする（エスカレする）」と言うので、その言葉と結び付かない。「上げる」だけでは bump と同じ裏になる | 意味を「エスカレーションする（上の担当・別のチームに上げる）」、和訳を「基盤のチームにエスカレーションしてください」にする |
| I4 | signature | 意味が「（関数の）名前と引数の型などの形」。日本のエンジニアが実際に使う「シグネチャ」という言葉が入っていない | 「シグネチャ（関数の名前・引数・戻り値の型の組）」にする |
| I5 | 例文の和訳（517 文） | `sentence_ja` カラムは api が読まず、カードに出ない（`_selectEncounterColumns` に無い。D257 にも書いてある）。英語が苦手な人は、例文の意味を確かめる手段が無い。単語の学習は、めくって自分で「覚えた・まだ」を選ぶカードだけで、選択肢や穴埋めの問題は無い | カードの裏で例文の和訳を開けるようにする（④ の S4）。surface が例文の中に必ずあることを検査が守っているので、例文の穴埋めの問題もこのデータで作れる |
| I6 | go live・tear down・aggregate・duplicate・elaborate・exploit・overflow・rerun・offset | 音声は見出し語だけを読むので、品詞や文脈で読みが変わる語を取り違えるおそれがある。go live の live は /laɪv/、tear down の tear は /tɛər/。aggregate・elaborate（動詞）・duplicate（名詞）・exploit（動詞）・overflow（動詞）・rerun（動詞）・offset（名詞）は、品詞で強く読む所や母音が変わる | M1 と同じ step で聞く。違っていたら SSML の `<phoneme>` か、Polly のレキシコンで直す |

**nit（8）**

| # | 語 | 根拠 | 直し方 |
| --- | --- | --- | --- |
| N1 | culprit・turn out | 例文がほぼ同じ（The culprit turned out to be a missing index. と The cause of the slow query turned out to be a missing index.） | culprit の例文を別の原因にする（期限切れの証明書・古いキャッシュなど） |
| N2 | misconfigure | 和訳の「設定を誤ったファイアウォールのルール」は、ルールが設定を誤ったように読める | 「誤って設定されたファイアウォールのルール」 |
| N3 | upsert | 和訳の「記録をあれば更新し、無ければ足します」は読みにくい | 「外部の ID で探して、レコードがあれば更新し、無ければ挿入します」 |
| N4 | elevated | 例文は elevated privileges なのに、和訳が「高い権限」で少し不自然 | 和訳を「管理者の権限」、意味を「（ふだんより）高い、（権限が）昇格した」にする |
| N5 | lazy | 形容詞なのに、意味が「（必要になるまで）後回しにする、遅延の」と動詞から始まる | 「遅延の（必要になるまで後回しにする）」 |
| N6 | abstraction（S3）・provision（Terraform）・via（Homebrew） | README は「特定のサービスの名前は使わない」。S3 は特定のクラウドのサービスの名前。Terraform・Homebrew は一般の道具の名前なので、許されるかどうかの境目 | abstraction の例文を「local disk and object storage」にする。ほかの 2 つは残してよい |
| N7 | カードの表の語の形 | 表には surface が大きく出る。不規則な活用（broke・caught・ran out of・went through）と、文頭で大文字の Reopening・Obfuscated などが見出しになり、発音の音声（原形で作る）と合わない。surface が原形と違う語は 166 語、大文字は 26 語 | 不規則な活用の 4 語と Reopening だけ、原形が出る例文に替える（そのほかは今のままでよい） |
| N8 | main の作業ツリーの `dist/catalog.json` | 317 語のまま古い（M9-V2 の前の build）。build せずにこの作業ツリーから `import:starter-vocabulary` を流すと、新しい 200 語がテーブルから消える | 取り込みの手順（D327 のとおり、package の build が先）を守る。消える前に気づけるよう、取り込むときに語の数の差を出すかは別に決める |

意味の核が同じ語は 33 組あった（承認する：sign off・rubber-stamp・approve、元に戻す：restore・revert・roll back、一時的な：transient・ephemeral など）。どれも補足と例文で違いが分かるか、本当に同じ意味の語なので、直さなくてよい（escalate だけ I3）。

## ④ 推奨する step

| 優先度 | step（名前） | 範囲 | 完了条件 |
| --- | --- | --- | --- |
| 高（本番の `generate:word-audio` の前） | M9-V2a 略語と、読みが変わる語の発音 | cron の単語の発音の作り方：surface が全部大文字の略語は `<say-as interpret-as="characters">` で読ませる（e.g.・i.e. は決める）。I6 の 9 語を聞き、違えば `<phoneme>` かレキシコンで直す。直した語の `word_audios` テーブルの行を `pending` に戻す | 8 語と 9 語の mp3 を聞いた記録（Polly の本物の voice）。ほかの語の `text_hash` カラムが変わらないこと。オーナーに頼んでいる「略語 8 語の読み方」の確かめを、この記録で代えられる |
| 高（本番の `import:starter-vocabulary` の前。期限あり） | M9-V1a 見出し語と例文の直し | I1（refer → refer to、correspond → correspond to）、I2〜I4、N1〜N7 | `check` ERROR 0・WARN 0。オーナーの DB に取り込んで 517 語。alice で refer to の問題を読んだ後に、refer to のカードが 1 枚だけ出る |
| 中 | M9-V4 単語の 3 つめの束（読解に出る語、150〜200 語） | 分野を 3〜4 つ足す。文書の基本の動詞（handle・integrate・declare・maintain・implement・represent・identify・adopt・modify・transform・require・define・store・execute・inspect・restrict・inherit・leverage・equivalent・unique・identical など）、読むときのつなぎの句（based on・instead of・depend on・result in・lead to・due to・deal with・make sure・keep in mind・take advantage of・in response to・come with・differ from・apart from・in other words・in practice・on the other hand・depending on）、エラーメッセージとログの語。確かめは M9-V1 の (a)(b) | M9-V1 と同じ。PR 本文に、語を選んだ根拠（読解の本文に出る本数）を書く。足した後に測り直して、単語帳の語が本文に出る回数が増えたことを示す（今は 1,665 回。② の表の語を足すと 2,500 回前後になる見込み） |
| 中〜低（オーナーが決める） | 単語カードに例文の和訳を出す | api の単語のカードに `sentence_ja` カラム（用語集のカードは本文の `translationJa`）を足し、web でカードの裏に開ける形で出す | 最初の束と用語集のカードの両方で和訳が出る。375px・1280px で崩れない |
| 低 | 用語集の見出し語の形をそろえる | 読解の生成の指示で、見出し語を原形・単数にし、句動詞の前置詞の付け方を単語帳の決まりにそろえる（credentials → credential など 44 組） | 次の生成の版から、単語帳の語と形のずれた見出し語が出ない |

## ⑤ 確かめていないこと

- **本物の音声は聞いていない**。ローカルは fake の音声の 10 行だけで、本番では未生成。M1・I6 の読みは Polly の振る舞いからの予測
- 画面でカードをめくっていない（M9-V1・V2 の相互レビューとディレクタが、375px と 1280px で確かめている）
- 一般の高頻度語を除くのは、自分で書いた除外の一覧と、目で見た分け方。NGSL のような語彙表は使っていない。語形のまとめ方（活用と派生語の寄せ方）も簡単なもので、数は目安
- 読解は公開中の 197 本だけを見た（収集済み・下書きの本文は見ていない）。本番の DB は見ていない
- 難しさの付け方は、学習者の答えの記録では確かめていない（`vocabulary_cards` テーブルは 12 枚しか無い）
- 英語を母語とする人と、別のモデルの見直しはしていない（M9-V1・V2 では別のモデルが全件を見ている）
