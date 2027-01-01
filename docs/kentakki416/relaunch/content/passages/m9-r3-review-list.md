# M9-R3 読解の問題の追加（2 回目）の確認の一覧

main の `generate:questions` で、自分の DB（`tech-english_dev_e106`。2027-01-01 のオーナーの `tech-english_dev` の写し。M9-R2 のソース 4 つ〈id 88〜91〉の収集の後）の本文候補から 50 件を生成し、確かめて直したうえで 50 件とも自分の DB で公開した。オーナーの DB には何も書いていない（`import:passages` の計画だけを作った。`--apply` は統括がする）。

## 結論

- 公開 50 件・捨てた 0 件。自分の DB の公開は 97 → **147 件**（Easy 37 → **42**・Normal 59 → 88・Hard 1 → **17**）で、完了の条件（130 件以上・Easy 40 件以上・Hard 10 件以上）を満たす。Easy の余裕は 2 件
- 50 件のうち M9-R2 のソース（DuckDB 8・Prometheus 8・Node.js 8・Travis CI 6）が **30 件（60%）**。DuckDB・Travis CI は `m9-r2-sources.md` の正規表現に当たらない本文候補だけから選び、DuckDB の引用の頭に注意書きの語が残るものは 0 件
- 分野は frontend 44（30%）・backend 48（33%）・infra 55（37%）で、50% を超える分野は無い
- 個人の学習用のライセンスのソースは含まない（50 件は MIT 29・Apache-2.0 11・CC-BY-4.0 10）
- 費用は生成と検証で **$3.25**（1 件 $0.03〜0.15、平均 $0.065。やり直しの 3 回を含む。上限 約 $7）。見直しの直しはモデルを呼んでいないので 0
- 正解がいちばん長い割合は **34.5%**（4 割以下）、(a) に当たる設問は 0。選択肢の平均の文字数は M9-R1 の **1.19 倍**（下の「選択肢の長さ」）
- オーナーの DB の公開中の件数（`GET /api/passage` が返す件数）は **97**（統括の `--apply` の前。`passages` テーブルの `status` カラムが `published` の数で確かめた。ポート 8080 の api は触っていない）。`--apply` の後は 147 になる見込み

## 今回したこと

1. 本文候補から 50 件を選んで生成した。1 回目で 47 件が下書きになり、2 回続けて検査に落ちて本文候補に戻った 3 件（3520・3401・2761）は、もう 1 回流して通った。検証モデルの答えは 166 問すべてで正解と一致。要確認は 2 件（2678・2773）
2. 作者の確かめ（M9-R1 の 4 種類と、用語集の段落）を 50 件すべてに流した（下の「作者の確かめ」）
3. 統括が頼んだ別のモデルの全文の見直し（誤り 3・推奨 24・難易度 3）と G2（166 / 166 一致、確信度「中」8 問）を、作者の確かめで見つけたものと重なる分は 1 度に直した（下の「見直しと G2 の結果」）。直したことは件ごとに一覧の「直したこと」に書いた
4. 自分の DB で 50 件を公開し（50 件とも公開の条件の検査を通った）、利用者として 5 件を解いた
5. `export:passages` で書き出し、オーナーの DB に `import:passages` の計画（`--apply` なし）を流した

直すのは admin の問題の編集（`PUT /api/admin/passage/:id`）で行い、ブロックの数は変えていない。PUT は `word_count` カラムを数え直さないので、本文を直した件は passage-extractor と同じ数え方で数え直し、50 件の制限時間を計算式で計算し直した。語義の設問の `prompt_ja` カラムは 50 件すべてで「段落 N の「X」に最も近い意味はどれですか。」の形にそろえた（N は用語集の段落と一致することを確かめた）。

## 選択肢の長さ（M9-R1b の確かめ）

生成した 50 件の語義以外の設問 119 問で数えた。

| 項目 | M9-R3（直した後） | M9-R3（生成した時点） | M9-R1（生成した時点） |
| --- | --- | --- | --- |
| 正解がいちばん長い（同じ長さの最長を含む） | **41 問（34.5%）** | 41 問（34.5%） | 100 問（85.5%） |
| (a) に当たる（正解がほかのどの選択肢よりも 2 割以上長い） | 0 問 | 0 問 | 41 問 |
| 正解がいちばん短い（同じ長さを含む） | 37 問（31.1%） | 38 問（31.9%） | 8 問（6.8%） |
| 選択肢の平均の文字数 | **84.3** | 84.8 | 70.7 |
| (a) による再生成 | ― | 6 件 / 50 件（12%）。生成の呼び出し 65 回のうち 6 回（9.2%） | ―（(a) の検査は M9-R1b で入った） |

- 正解がいちばん長い割合は 4 割以下なので、M9-R1b の (d) の直しと、プロンプトを強める follow-up は要らない
- 選択肢の平均の文字数は M9-R1 より **19.2% 長い**（生成した時点は 19.9%）。2 割にわずかに届かないが、ほぼ境目なので、M9-R4 で制限時間（1 問 40 秒）を見直す材料として下の「M9-R4 の材料」に書いた
- 検査に落ちて生成し直した 10 件：(a) 6 件（2761・3520・3626・3640・3825・4058）、本文の写し 5 件（2761・3165・3401・3520・4058）、ほか（選択肢の和訳の抜けなど）3 件

## 作者の確かめ

| 種類 | 確かめ方 | 見つけたこと | 直し方 |
| --- | --- | --- | --- |
| 要確認 | `passages` テーブルの `needs_attention` カラム | 2678 Q3 の解説に英語「author」が残る。2773 Q3 の対象の語句「imports」を用語集に足したが意味が空 | 直して、要確認を外した（admin の「確かめた」） |
| 1 見出し・図・表・コードの残りか穴 | 「:」で終わる段落、見出しが続く・末尾の見出し、below・following・diagram・example などの語、URL だけの段落、mermaid、空の変数の跡、Jekyll の記法、DuckDB の注意書きの頭の語、絵文字を全件で探し、当たったものを本文で見た | 3 件：2381・2385（本文と和訳に絵文字）、3519 段落 4（一覧ではなく節が続くのに「Below the list … is shown.」）。見直しで 3520 段落 3・3407 段落 1 が加わった。3698・3594 も当たったが直さない | 直した。直さなかったものは下の表 |
| 2 訳と解説の誤字 | 和文の中の英大文字 1〜2 字・「段階 N」・句読点の重なり・「paragraph N」を機械で探した。本文の和訳の読み比べは見直しの結果で | 3514 Q3 の「段階14」。見直しで 3165・3594 の誤字と、3773・3784・4058 の和訳が加わった | 直した |
| 3 語義の設問の選択肢の形と誤りの理由 | 47 問すべてで、選択肢が対象の語句と同じ形（品詞・時制・目的語の有無）か、解説が誤りの選択肢を中身で退けているかを見た | 形 12 問（3741・2819・2773・3622・3623・3703・3824・2376・2381・4058・4005・3625）、誤りの理由が無いもの 17 問 | 11 問の形と 17 問の理由を直した。3625 は直さない（下の表） |
| 4 Easy の重い文 | Easy で、30 語以上の文と 40 語以上の文を数えた | 重いもの（30 語以上が 2 つ以上か、40 語以上が 1 つ以上）は 0 件（直した後の Easy 5 件も 0 件） | ― |
| 5 用語集の段落 | 50 件すべての用語集の行で、その行のブロックが段落の番号の付くブロック（見出し・コードでない）かを機械で見た | 2 件（3583「feed logs into」・3708「dual-package hazard」。どちらも見出しの中） | 3583 は見出しにだけある語なので外し、3708 は段落 1 の「dual package hazard」に移した。直した後は 0 件 |

## 見直しと G2 の結果

統括が頼んだ別のモデルの全文の見直し（25 件ずつ 2 人）と G2（正解を見ずに解く。25 件ずつ 2 人）の結果を、すべて直したか、直さない理由を書いた。

- 誤り 3：すべて直した。4005 Q1 は英文の選択肢を確かめると、正解 B が「not just the pushed commits」（コミットもビルドする、と読める）で本文の rather than と食い違っていたので、B を「not the pushed commits」に、誤りの A を「両方をビルドする」にした。2773 は用語集「imports」に「(別のファイルなどを)取り込む、読み込む」を入れた。3582 Q2 は誤りの B を「`[CHANGE]` は付くがメジャーバージョンは上げない」（段落 5 と食い違う）にし、解説を直した
- 推奨（表は 26 行）：23 を直し、3 は直さない（下の表の 3741 段落 10・3944 段落 3・5・3883 段落 4）。3514 段落 12〜17 は、語義の設問が段落 14 だけで決まることを確かめて解説を直し、本文の切れ方は直していない
- 難易度 3：すべて変えた（2678 Easy → Normal、3514 Easy → Normal、3883 Hard → Normal）。変えた後の公開の Easy は 42 件で、完了の条件（40 件以上）を満たす
- G2 の確信度「中」8 問：7 問を直した（3583 Q3・3622 Q3・3623 Q3・3773 Q3・3741 Q3・2303 Q1・2773 Q3）。3883 Q2 は直さない（下の表）。「高」で note のあった 3480 Q1 の不自然な英語も直した

直さなかったもの：

| ID | 箇所 | 指摘 | 直さない理由 |
| --- | --- | --- | --- |
| 3944 | 段落 3・5 | 「example below」の SQL の例が本文に無い | SQL はコードのブロックとして本文にあり、学習者の画面にも出る（段落の番号が付かないので、番号だけを見ると無いように見える） |
| 3741 | 段落 10 | 「following example」の例のコードが本文に無い | 同じ。コードのブロックが画面に出る |
| 3883 | 段落 4 の和訳 | 「正の数を格納しますが」が符号ビットと矛盾して読める | 原文が「stores positive numbers in a similar fashion … and a sign bit」で、和訳は原文どおり |
| 3883 | Q2（at a premium。G2 の「中」） | C「offered at an extra price」も字面で紛らわしい | C は成句のもう 1 つの意味（割増しで）をわざと誤りにしたもので、解説がディスクの容量の文脈で退けている |
| 3625 | Q3（collide） | 選択肢が to 不定詞（作者の確かめの形） | 本文が「cause certain series to collide」で、to 不定詞の選択肢は本文の形と同じ |
| 3698 | 題の直後の「Introduction」の見出し | 見出しが続く（作者の確かめの種類 1） | 入れ子の見出しで、中身の無い節ではない |
| 3594 | 段落 3 の「see the resources linked from the media section」 | 指す先が本文に無い（種類 1） | Q3（elaborate）の根拠の文。ほかの文書を指す文として読める |
| 3407 | 段落 3・4・9 の「see …」 | 詳細は…を参照、が 3 か所 | ほかの文書を指す文として読め、設問が頼らない |
| 3514 | 段落 12〜17 の切れ方 | 断片的な列挙で、語義の設問が段落 15・17 を読まないと決められない | 語義の設問（Reorders）が段落 14 だけで決まることを確かめ、解説をそう直した。本文の切れ方は元の文書の箇条書きのまま |
| 3564 | 難易度 | Hard なのに詳細・語義の設問だけ（見直しの 1 人） | 3564 には要旨の設問もある。本文が抽象的なトレードオフと成句（black and white・signed yourself up for・on this end of the spectrum）で、Hard のまま |

G2 の後に選択肢か設問文を変えた設問は 25 問（3877 Q1・3944 Q1・4058 Q2・3480 Q1・3583 Q3・3582 Q2・3594 Q1・3622 Q3・3626 Q1・3623 Q3・3703 Q3・3824 Q3・3773 Q3・4005 Q1・4005 Q3・3741 Q3・2381 Q2・2303 Q1・2385 Q2・2376 Q3・3165 Q2・2773 Q3・2819 Q3 と、設問文の書き方だけをそろえた 3519 Q3〈語義の設問の形〉・3773 Q4〈末尾の「...」〉）。正解の位置はどれも変えていない。3165 Q2 は設問を替えた（Q1 と同じ事実を問うていたので、段落 8 の `search` による展開を問う）。このうち 4 問（3165 Q2・4005 Q1・4005 Q3・4058 Q2）は下の「利用者として解いてみた結果」で解き直して正解した。直した後の書き出しで、統括が G2 を解き直した（変わった問のある 23 件の全 74 問。Sonnet 1 人）。74 / 74 が正解と一致し、25 問もすべて一致した。確信度「中」は 3583 Q3 だけ（A の「one company」が本文の「sponsored by SoundCloud」の言い換えでやや間接的）で、前の G2 で「中」だった 8 問のうち 7 問は「高」になった。PR のセルフレビューで 166 問の解説が引く英語を選択肢・本文と機械で突き合わせ、4005 Q3 の解説が直す前の選択肢の形（「to start」）を引いていたのを直した。`questions` テーブルの `verification_choice_index` カラム（検証モデルの答え）は直す前の選択肢に対するもの。

## M9-R4 の材料

- **誤りの選択肢が「本文に無い話」か「常に・だけ・決して」の断定に寄り、本文との照合と消去だけで解ける。** G2 の 2 人と見直しの 2 人が同じことを書いた。要旨の設問の多くは、論外の誤り 3 つと正解の形。この回で直したのは、指摘のあった 3944 Q1・3594 Q1・3626 Q1・3583 Q3・3582 Q2・4005 Q1 の誤りの選択肢（本文の一部と合うが肝心な所が違う形）だけ。M9-R4 の生成の前に、誤りのうち 1〜2 つを「本文の語を使い、肝心な所だけ違う」形にするプロンプトの目安（コードの step）を入れるか、少なくとも Hard の件から作者が直すとよい
- 語義の設問の語が平易で、文脈を見なくても解ける（成句を除く）
- 段落の振り方がまちまち（3944 段落 3 は 1 段落が長く、3594・3626 は 1 文ごと）。3583 は話題が 3 つに散る
- 正解がいちばん短い設問が 31.1%（ほかより短い正解だけなら約 26%）で、当て推量の 25% を少し超える。誤りの選択肢に条件を足させる目安が効きすぎた形。M9-R4 でも数えて、4 割に近づいたら follow-up にする
- 選択肢の平均の文字数が M9-R1 の 1.19 倍（84.3 文字）。制限時間（1 問 40 秒）を見直す材料
- 設問文・選択肢・その和訳・解説と題の `…`（インラインのコード）が、解く画面・結果の画面・問題の頁・一覧でバッククォートのまま出る。公開中の 147 件で 132 問（この 50 件で 44 問）と題 5 件（この 50 件で 3944・2301）。本文は `splitInlineCode` でコードの見た目になるが、設問文・選択肢（解く画面と結果の画面）・解説・題（問題の頁と一覧の行）の表示が通していない。教材ではなく web の表示の follow-up で、本文と同じく `splitInlineCode` を通す（相互レビューで範囲を確かめた）

## 利用者として解いてみた結果

web（自分の DB・自分の api）で alice として 5 件を解いた。5 件とも全問正解で、読みにくいところ・設問と本文の食い違いは無かった。難易度は 5 件とも今のままにした。

| ID | 難易度 | 見たこと |
| --- | --- | --- |
| 3165 | Easy（217 語・3 問・4:30） | 文が短く、名前空間の例（test と prod）で要旨が追いやすい。替えた Q2（`search` による展開）は段落 8 の 1 文から決まる。Easy のまま |
| 4058 | Easy（203 語・3 問・4:30） | トランザクションの開始・確定・取り消しが節ごとに並び、Q3（文の束の途中で失敗したとき）も段落 9 から素直に推せる。Easy のまま |
| 4005 | Normal（230 語・3 問・4:00） | 直した Q1 は段落 7 の「Rather than build the commits …, we build the merge …」を読めば B に決まり、A（両方）との違いがはっきりした。rather than の読み取りが要るので Normal のまま |
| 3883 | Normal（288 語・3 問・4:30） | 段落 2 の INT8 と UINT8 の名前の付け方（バイトとビット）が紛らわしいが、設問は段落 2 の 1 文で決まる。Hard から下げた Normal で合う |
| 2508 | Hard（521 語・5 問・7:30） | 抽象的な議論で、entails・insulate・churns などの語が重い。段落 7 の in-house framework の目的の設問は、筆者の意図まで読む必要がある。Hard のまま |

Free の 1 日の新しい問題の上限（2 問）に当たるので、3 件目からは api を全員 Pro の期間（`PLAN_PROMO_PRO_UNTIL`）を付けて起動し直して解いた（env だけで、DB には書いていない）。

## 見直しに渡したもの

- 正解なし：`review-questions-no-answer.md`（50 件の本文〈段落の番号は学習者が見る番号〉と設問・選択肢だけ）
- 正解：`review-answers.md`（正解・検証モデルの答え・設問と選択肢の和訳・根拠・解説・本文の和訳・用語集）、`review-answer-key.tsv`（問題・設問・種類・正解の記号だけ）
- どれも作者の作業のフォルダに置いた（scratchpad なので消えることがある）
- 見直しで、`review-answers.md` に語義の設問の選択肢が出ていなかった（英文の選択肢も和訳も）と分かったので、書き出しを直し、全部の設問で英文の設問と 4 つの選択肢を出すようにした。直した後の 50 件で書き出し直したものを、この一覧と同じフォルダの `m9-r3-review-answers.md` に置いた（PR のレビューで読む）

## 公開した問題の一覧（50 件）

「直したこと」の括弧は、何から見つけたか（誤り・推奨・難易度は全文の見直し、G2 の「中」、要確認、型1〜3 は作者の確かめの種類）。

| ID | 題（取得元へのリンク） | ソース（ライセンス） | 難易度 | 長さ | 判定 | 直したこと |
| --- | --- | --- | --- | --- | --- | --- |
| 3519 | [Data Flow](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/internals/vector.md) | DuckDB 公式ドキュメント（MIT） | Normal | 255 語・3 問・4:30 | 公開 | 段落 4 の「Below the list … is shown.」を、後に続く節を指す文に（推奨・型1） |
| 3520 | [Dictionary Vectors](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/internals/vector.md) | DuckDB 公式ドキュメント（MIT） | Normal | 197 語・3 問・4:00 | 公開 | 段落 3 の、前の節の定数ベクトルを指し段落 2 と重なる文を外す（推奨・型1） |
| 3877 | [Geometry Statistics](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/sql/data_types/geometry.md) | DuckDB 公式ドキュメント（MIT） | Hard | 235 語・3 問・4:00 | 公開 | Q1 の誤りの選択肢の `ST_Intersects` の説明を「交差」に（推奨。接触は `ST_Touches`）。語義の設問の誤りの理由（型3） |
| 3883 | [Fixed-Width Integer Types](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/sql/data_types/numeric.md) | DuckDB 公式ドキュメント（MIT） | Normal | 288 語・3 問・4:30 | 公開 | Hard → Normal（難易度。整数型の説明で、設問は詳細と語義だけ）。段落 4 の和訳「正の数」は原文が positive numbers なので直さない |
| 3944 | [Constraint Checking in `UPDATE` Statements](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/sql/indexes.md) | DuckDB 公式ドキュメント（MIT） | Normal | 223 語・3 問・4:00 | 公開 | Q1 の誤りの選択肢 B・D を、本文に近いが肝心な所が違う形に（推奨）。語義の設問の誤りの理由（型3）。段落 3・5 の「example below」の SQL はコードのブロックとして画面に出るので直さない |
| 4058 | [Statements](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/sql/statements/transactions.md) | DuckDB 公式ドキュメント（MIT） | Easy | 203 語・3 問・4:30 | 公開 | 段落 4 の和訳をコミットした結果の形に（推奨）。語義の設問の選択肢の頭の大文字と誤りの理由（型3） |
| 3480 | [Connecting](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/guides/odbc/general.md) | DuckDB 公式ドキュメント（MIT） | Normal | 242 語・3 問・4:30 | 公開 | Q1 の設問文と選択肢の不自然な英語（主語の It が何か・冗長な言い回し）を直す（G2 の note） |
| 3514 | [SQL Statement](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/internals/overview.md) | DuckDB 公式ドキュメント（MIT） | Normal | 226 語・3 問・4:00 | 公開 | 語義の設問の和訳の「段階14」→「段落 14」（推奨・型2）。解説を段落 14 だけで決められる理由に（推奨）。Easy → Normal（難易度。専門語が多い） |
| 3583 | [Why do you pull rather than push?](https://github.com/prometheus/docs/blob/main/docs/introduction/faq.md) | Prometheus 公式ドキュメント（Apache-2.0） | Easy | 205 語・3 問・4:30 | 公開 | Q3 の誤りの選択肢 D を「支援は本文どおりだが、Grafana への引き渡しが本文に無い」形にし、解説をそこに絞る（推奨・G2 の「中」）。見出しにだけある用語集「feed logs into」を外す（段落が無い用語集） |
| 3582 | [I was told Prometheus “doesn't scale”.](https://github.com/prometheus/docs/blob/main/docs/introduction/faq.md) | Prometheus 公式ドキュメント（Apache-2.0） | Normal | 211 語・3 問・4:00 | 公開 | Q2 の誤りの選択肢 B を、メジャーバージョンを上げない（段落 5 と食い違う）形にし、解説の `[CHANGE]` の説明を直す（誤り） |
| 3594 | [What is Prometheus?](https://github.com/prometheus/docs/blob/main/docs/introduction/overview.md) | Prometheus 公式ドキュメント（Apache-2.0） | Normal | 333 語・4 問・5:30 | 公開 | 段落 1 の和訳の誤字「次く」（推奨・型2）。Q1 の誤りの選択肢 B・D を本文に出る話題に寄せる（推奨） |
| 3622 | [Counter vs. gauge, summary vs. histogram](https://github.com/prometheus/docs/blob/main/docs/practices/instrumentation.md) | Prometheus 公式ドキュメント（Apache-2.0） | Normal | 219 語・3 問・4:00 | 公開 | 語義の設問の選択肢を形容詞の in-progress に合う形にし、誤りの理由を足す（型3・G2 の「中」） |
| 3626 | [Should I be using the Pushgateway?](https://github.com/prometheus/docs/blob/main/docs/practices/pushing.md) | Prometheus 公式ドキュメント（Apache-2.0） | Normal | 331 語・4 問・5:30 | 公開 | Q1 の誤りの選択肢 B（段落 1 に近く正しくも読める）を、段落 1 と食い違う形に（推奨） |
| 3623 | [Inner loops](https://github.com/prometheus/docs/blob/main/docs/practices/instrumentation.md) | Prometheus 公式ドキュメント（Apache-2.0） | Normal | 221 語・3 問・4:00 | 公開 | 語義の設問の選択肢を動詞の Beware に合う形にそろえ、誤りの理由を足す（型3・G2 の「中」） |
| 3625 | [Why include unit and type suffixes in metric names?](https://github.com/prometheus/docs/blob/main/docs/practices/naming.md) | Prometheus 公式ドキュメント（Apache-2.0） | Hard | 222 語・3 問・4:00 | 公開 | ― |
| 3564 | [Maintainability and purity](https://github.com/prometheus/docs/blob/main/docs/instrumenting/writing_exporters.md) | Prometheus 公式ドキュメント（Apache-2.0） | Hard | 258 語・3 問・4:00 | 公開 | 語義の設問の誤りの理由（型3） |
| 3703 | [Event-Driven Architecture](https://github.com/nodejs/learn/blob/main/pages/modules/how-to-use-streams.md) | Node.js 公式ドキュメント（MIT） | Normal | 243 語・3 問・4:30 | 公開 | 語義の設問の選択肢を副詞の incrementally に合う形に（型3） |
| 3702 | [How To Use Streams](https://github.com/nodejs/learn/blob/main/pages/modules/how-to-use-streams.md) | Node.js 公式ドキュメント（MIT） | Normal | 240 語・3 問・4:00 | 公開 | 語義の設問の誤りの理由（型3） |
| 3685 | [The V8 JavaScript Engine](https://github.com/nodejs/learn/blob/main/pages/getting-started/the-v8-javascript-engine.md) | Node.js 公式ドキュメント（MIT） | Normal | 314 語・4 問・5:30 | 公開 | 語義の設問の誤りの理由（型3） |
| 3640 | [Why should I avoid blocking the Event Loop and the Worker Pool?](https://github.com/nodejs/learn/blob/main/pages/asynchronous-work/dont-block-the-event-loop.md) | Node.js 公式ドキュメント（MIT） | Normal | 308 語・4 問・5:30 | 公開 | ― |
| 3675 | [Differences between Node.js and the Browser](https://github.com/nodejs/learn/blob/main/pages/getting-started/differences-between-nodejs-and-the-browser.md) | Node.js 公式ドキュメント（MIT） | Normal | 381 語・4 問・6:00 | 公開 | 語義の設問の誤りの理由（型3） |
| 3708 | [The dual-package hazard](https://github.com/nodejs/learn/blob/main/pages/modules/publishing-a-package.md) | Node.js 公式ドキュメント（MIT） | Hard | 207 語・3 問・3:30 | 公開 | 見出しにあった用語集「dual-package hazard」を、段落 1 の「dual package hazard」に移す（段落が無い用語集） |
| 3698 | [ABI Stability](https://github.com/nodejs/learn/blob/main/pages/modules/abi-stability.md) | Node.js 公式ドキュメント（MIT） | Hard | 323 語・4 問・5:00 | 公開 | ― |
| 3700 | [Backpressuring in Streams](https://github.com/nodejs/learn/blob/main/pages/modules/backpressuring-in-streams.md) | Node.js 公式ドキュメント（MIT） | Hard | 213 語・3 問・4:00 | 公開 | 語義の設問の誤りの理由（型3） |
| 3825 | [Builds, Stages, Jobs, and Phases](https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/for-beginners.md) | Travis CI 公式ドキュメント（MIT） | Normal | 221 語・3 問・4:00 | 公開 | 語義の設問の誤りの理由（型3） |
| 3824 | [What Is Continuous Integration?](https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/for-beginners.md) | Travis CI 公式ドキュメント（MIT） | Normal | 235 語・3 問・4:00 | 公開 | 語義の設問の選択肢を原形にし、当てはまりうる「waiting for」を外して、誤りの理由を足す（型3） |
| 3773 | [What Are Build Stages?](https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/build-stages.md) | Travis CI 公式ドキュメント（MIT） | Normal | 308 語・4 問・5:30 | 公開 | 段落 2 の誤訳（「できるようになりました」）を直す（推奨）。Q3（目的）の正解を、例の中身ではなく筆者の意図の形に（推奨・G2 の「中」）。語義の設問の誤りの理由（型3） |
| 4005 | [How Pull Requests are Built](https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/pull-requests.md) | Travis CI 公式ドキュメント（MIT） | Normal | 230 語・3 問・4:00 | 公開 | Q1 の正解 B の英文「not just the pushed commits」（コミットもビルドすると読める）を「not the pushed commits」にし、誤りの A を「両方をビルドする」に（誤り）。語義の設問の選択肢を原形に（型3）。語義の設問の解説が引く選択肢の形（「to start」など）を、直した選択肢（「start」など）に合わせる（セルフレビュー） |
| 3741 | [Leaking secrets to build logs](https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/best-practices-security.md) | Travis CI 公式ドキュメント（MIT） | Normal | 320 語・4 問・5:30 | 公開 | 語義の設問の正解を look out for の意味（注意して見張る）にし、解説で誤りの理由を書く（推奨・G2 の「中」）。段落 10 の「following example」のコードは画面に出るので直さない |
| 3784 | [Broken Tests that previously worked](https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/common-build-problems.md) | Travis CI 公式ドキュメント（MIT） | Normal | 266 語・3 問・4:30 | 公開 | 段落 13 の和訳の係り方（推奨） |
| 2301 | [Dependencies with `yield` and `except`, Technical Details](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/advanced/advanced-dependencies.md) | FastAPI 公式ドキュメント（MIT） | Hard | 311 語・4 問・5:00 | 公開 | 語義の設問の誤りの理由（型3） |
| 2381 | [Bigger Errors - Crashes](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/deployment/concepts.md) | FastAPI 公式ドキュメント（MIT） | Hard | 207 語・3 問・3:30 | 公開 | 本文の絵文字を外す（型1）。語義の設問の、疑問詞と yes/no の混ざった設問文をほかと同じ形にし、選択肢を回数の句にそろえる（推奨・型3） |
| 2392 | [Load Balancer](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/deployment/docker.md) | FastAPI 公式ドキュメント（MIT） | Hard | 317 語・4 問・5:00 | 公開 | ― |
| 2303 | [Async Tests](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/advanced/async-tests.md) | FastAPI 公式ドキュメント（MIT） | Normal | 209 語・3 問・4:00 | 公開 | Q1（要旨）の正解を、段落 6 の「非同期のテストの中では `TestClient` が使えない」に合う言い方に（G2 の「中」） |
| 2385 | [Resource Utilization](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/deployment/concepts.md) | FastAPI 公式ドキュメント（MIT） | Normal | 340 語・4 問・5:30 | 公開 | 本文の絵文字を外す（型1）。Q2 の誤りの選択肢 A〜C を、正解と同じ長さ・「〜か、〜する可能性がある」の形にそろえる（推奨） |
| 2412 | [Design](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/history-design-future.md) | FastAPI 公式ドキュメント（MIT） | Normal | 231 語・3 問・4:00 | 公開 | ― |
| 2376 | [More technical details](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/async.md) | FastAPI 公式ドキュメント（MIT） | Normal | 241 語・3 問・4:30 | 公開 | 語義の設問の選択肢を形容詞の compatible（with が続く）に合う形に（型3） |
| 3165 | [Namespaces of Services](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/services-networking/dns-pod-service.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 217 語・3 問・4:30 | 公開 | Q1 の選択肢の和訳の誤字「Pode」（推奨・型2）。Q1 と同じ事実を問う Q2 を、段落 8 の `search` による展開の設問に替える（推奨） |
| 3300 | [Communicating with Daemon Pods](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/workloads/controllers/daemonset.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 253 語・3 問・4:30 | 公開 | ― |
| 2678 | [Extensions](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/extend-kubernetes/_index.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Normal | 291 語・3 問・4:30 | 公開 | Easy → Normal（難易度。Kubernetes の用語が濃い）。Q3 の解説に残った英語「author」を「」で引く（要確認） |
| 3407 | [Resizing Pods](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/workloads/pods/pod-lifecycle.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 229 語・3 問・4:30 | 公開 | 段落 1 の「主な方法は 2 つ」（本文は 1 つだけ）を「主な方法の 1 つ」に（推奨・型1）。段落 3・4・9 の「see …」は他の文書を指す文として読め、設問も頼らないので残す |
| 3327 | [Termination of Job pods](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/workloads/controllers/job.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Hard | 252 語・3 問・4:00 | 公開 | ― |
| 3426 | [When should you use a liveness probe?](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/workloads/pods/probes.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Hard | 317 語・4 問・5:00 | 公開 | ― |
| 3125 | [Isolation](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/security/multi-tenancy.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Hard | 367 語・4 問・5:30 | 公開 | 語義の設問の誤りの理由（型3） |
| 3401 | [Pods and fault recovery](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/workloads/pods/pod-lifecycle.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Hard | 213 語・3 問・4:00 | 公開 | ― |
| 2773 | [The dependency chain](https://github.com/docker/docs/blob/main/content/manuals/compose/trust-model.md) | Docker 公式ドキュメント（Apache-2.0） | Normal | 222 語・3 問・4:00 | 公開 | 用語集「imports」の空の意味を入れる（誤り・要確認）。語義の設問の選択肢を動詞の 3 人称の形にし、当てはまりうる「Copied」「Reused」を外す（推奨・型3・G2 の「中」） |
| 2819 | [Prevent Docker from manipulating firewall rules](https://github.com/docker/docs/blob/main/content/manuals/engine/network/packet-filtering-firewalls.md) | Docker 公式ドキュメント（Apache-2.0） | Hard | 270 語・3 問・4:00 | 公開 | 語義の設問の選択肢を、文ではなく形容詞の言い換えにする（型3。正解が beyond the scope の意味まで含んでいた） |
| 2761 | [Updating containers on the network](https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/networking.md) | Docker 公式ドキュメント（Apache-2.0） | Easy | 236 語・3 問・4:30 | 公開 | ― |
| 2525 | [Choosing an E2E Testing Solution](https://github.com/vuejs/docs/blob/main/src/guide/scaling-up/testing.md) | Vue 公式ドキュメント（CC-BY-4.0） | Hard | 361 語・4 問・5:30 | 公開 | 語義の設問の誤りの理由（型3） |
| 2508 | [Web Components vs. Vue Components](https://github.com/vuejs/docs/blob/main/src/guide/extras/web-components.md) | Vue 公式ドキュメント（CC-BY-4.0） | Hard | 521 語・5 問・7:30 | 公開 | 語義の設問の誤りの理由（型3） |

## オーナーの DB へ移す

- 書き出し：`DATABASE_URL=…/tech-english_dev_e106 pnpm export:passages --out=<ファイル> --passage-ids=<下の 50 件>`（8 ソース・50 件。書き出したファイルは作者の作業のフォルダの `m9-r3-export.json`）
- 計画（`--apply` なし）：`DATABASE_URL=…/tech-english_dev pnpm import:passages --file=<ファイル>`。8 ソースはすべて unchanged、新しいタグなし、50 件すべて replace（移す先で公開したことが無い）。`summary: insert 0, replace 50, unchanged 0, skip 0`、正解が長さで目立つ設問の警告は (none)
- 50 件の ID：3519,3520,3877,3883,3944,4058,3480,3514,3583,3582,3594,3622,3626,3623,3625,3564,3703,3702,3685,3640,3675,3708,3698,3700,3825,3824,3773,4005,3741,3784,2301,2381,2392,2303,2385,2412,2376,3165,3300,2678,3407,3327,3426,3125,3401,2773,2819,2761,2525,2508

## 戻し方

- 自分の DB の写し：生成の後・直す前（`e106-after-generate.sql.gz`）と、直した後・公開の前（`e106-after-fix.sql.gz`）を作者の作業のフォルダに置いた。PUT の前の詳細は問題ごとに JSON で残した
- オーナーの DB に移した後に戻すときは、admin で公開をやめる（挑戦が付く前なら `import:passages` の replace で置き換えられる）
