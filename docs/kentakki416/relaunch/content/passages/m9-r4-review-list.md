# M9-R4 読解の問題の追加（3 回目）の確認の一覧

main の `generate:questions`（プロンプトの版 `2026-12-27.4`。M9-R3b）で、自分の DB（`tech-english_dev_e121`。統括がオーナーの `tech-english_dev` を写したもの。M9-R1c の取り込みの後で、公開中 147 件）の本文候補から 50 件を生成しました。確かめて直したうえで、50 件とも自分の DB で公開しています。オーナーの DB には何も書いていません（`import:passages` の計画だけを作りました。マージの後に統括が `--apply` します）。

## 結論

- 公開 50 件・捨てた 0 件。自分の DB の公開は 147 → **197 件**（Easy 42 → **88（44.7%）**・Normal 88 → 92・Hard **17**）。分野は backend 65（33.0%）・frontend 64（32.5%）・infra 68（34.5%）。完了の条件（150 件以上・Easy 3 割以上・Hard 10 問以上・どの分野も 4 割以下）と、D332 の目安（Easy 18 件以上・infra 23 件以下）を満たす。統括が e121 で数えた値（Easy 88・Hard 17・infra 68）と同じ
- **Easy を 46 件にした理由**：D332 の目安（Easy 18 件以上）を確実に満たすため、候補を文の短い本文から選んだ（選んだ 50 件の平均の文の長さは 9.6〜15.4 語で、中央値は 13.5 語。公開中の Easy の中央値は 13.2 語）。難易度は生成のモデルが付けたもので、作者は変えていない。Hard は公開中の 17 件で足りているので、この回では足していない（足した分は Easy 46・Normal 4）。プロンプトの Easy の目安が「平均 15 語くらい以下」なので、平均 15.4 語以下の本文を選んだ時点で Easy になることはほぼ決まっていた。「目安を確実に満たすため」は 18 件以上にした理由で、46 件になったのはこの選び方による。公開中の Normal の割合は 59.9% → 46.7% に下がったので、次の補充では Normal を足す（下の「次の補充への申し送り」）
- 足した 50 件は frontend 20・backend 17・infra 13、11 ソース。ライセンスは MIT 24・CC-BY-4.0 20・Apache-2.0 6 で、個人の学習用のライセンスのソースは含まない
- 費用は生成と検証で **$3.02**（50 件。1 件あたり約 $0.06。検査に落ちて生成し直した 5 件の分を含む。この step の上限は $6）。直しと G2 ではモデルの API を呼んでいない（G2 の解き手は統括が頼んだ）
- G2 は **155 / 155 一致**（解き手 3 人。結果は `/private/tmp/claude-501/s/961161768398/scratchpad/m9-r4-g2-result/summary.md`）。確信度「中」は 3633 Q3 の 1 問だけで、直していない（下の「G2 の結果」）
- 材料 (1)〜(5)（下の「M9-R4 の材料」）：(1) 読まずに退けられる誤りが 2 つ以上ある設問は **29 / 115 問（25.2%）** で、試しの 4 / 24 問（16.7%）より割合が多い。数えた人が試しと違うが、数える人に依らない数（正解と内容語が 3 割以上重なる誤り。試し 36.1% → 20.9%）でも試しより落ちている。種類は本文に無い動作・仕組みを足した誤りが 7 割で、目的・推論の設問に集まる。(2) ニアミスが 0 の設問は 9 問。(3) 設問に答えていない誤りは 1 つ。(4) 断定の語を含む誤りは 17.7%、本文の内容語を 3 語以上含む誤りは 89.6%。(5) 選択肢の平均は **83.6 文字**（M9-R1 の 1.18 倍）で、1.2 倍以下なので制限時間を見直す follow-up は起こさない。語義の設問は 36 / 40 問（90%）が対象の語の辞書の意味だけで決まる（M9-R3 も同じ）
- 正解がいちばん長い設問は 38.3%（4 割以下）で、(a) に当たる設問は 0 問
- オーナーの DB の公開中は **147 件**（`passages` テーブルの `status` カラムが `published` の数。ポート 8080 の api は触っていない）。`--apply` の後は 197 件になる見込み

## 今回したこと

1. 本文候補から 50 件を選び、1 件ずつ `--passage-id` で生成した。50 件とも下書きになり、失敗は 0 件。検査に落ちて生成し直したのは 5 件（本文の写し 4 件〈2962・3179・3361・3665〉、選択肢の和訳の抜け 1 件〈2125〉）で、(a) によるものは 0 件。要確認は 3 件（2145・2912・3656）
2. 作者の確かめ（M9-R1 の 4 種類と用語集の段落）を 50 件すべてに流し、見つけたものを直した（下の「作者の確かめ」）
3. 語義以外の 115 問の誤りの選択肢 345 個を 1 つずつ読んで分け、材料 (1)〜(3) を数えた。(4)(5) は M9-R3b の数え方（#521 の本文）で数えた
4. 統括が頼んだ G2（155 / 155 一致）を受けて、確信度「中」の 1 問を確かめた（直さない）
5. 自分の DB で 50 件を公開し（公開の条件の検査で 5826 Q3 の根拠の引用が本文の直しと合わなくなっていたのを見つけて直した）、利用者として 5 件を解いた
6. `export:passages` で書き出し、オーナーの DB に `import:passages` の計画（`--apply` なし）を流した

直しは admin の問題の編集（`PUT /api/admin/passage/:id`）で行い、ブロックの数は変えていない。PUT は `word_count` カラムを数え直さないので、本文を直した件は passage-extractor と同じ数え方で数え直し、制限時間を計算式で計算し直した。語義の設問の `prompt` カラムと `prompt_ja` カラムは 40 問すべてで「The word "X" in paragraph N is closest in meaning to ...」「段落 N の「X」に最も近い意味はどれですか。」の形にそろえた（N が用語集の段落と一致することを確かめた）。公開の後に直した件は、下書きに戻して直し、公開し直した。

## 選択肢の長さ（M9-R1b の確かめ）

生成した 50 件の語義以外の設問 115 問で数えた（直した後。直したのは語義の設問の選択肢だけなので、生成した時点と同じ値）。

| 項目 | M9-R4 | M9-R3b の試し（10 件・24 問） | M9-R3 | M9-R1 |
| --- | --- | --- | --- | --- |
| 正解がいちばん長い（同じ長さの最長を含む） | **44 問（38.3%）** | 25.0% | 34.5% | 85.5% |
| (a) に当たる（正解がほかのどの選択肢よりも 2 割以上長い） | 0 問 | ― | 0 問 | 41 問 |
| 正解がいちばん短い（同じ長さを含む） | 32 問（27.8%） | 29.2% | 31.1% | 6.8% |
| 選択肢の平均の文字数 | **83.6（M9-R1 の 1.18 倍）** | 88.8（1.26 倍） | 84.3（1.19 倍） | 70.7 |
| (a) による再生成 | 0 件 / 50 件 | ― | 6 件 / 50 件 | ― |

- 正解がいちばん長い割合は 4 割以下なので、M9-R1b の (d) の直しと、プロンプトを強める follow-up は要らない
- 選択肢の平均の文字数は M9-R1 の 1.18 倍で、D338 の「1.2 倍を超えたら制限時間を見直す follow-up」には当たらない

## 作者の確かめ

| 種類 | 確かめ方 | 見つけたこと | 直し方 |
| --- | --- | --- | --- |
| 要確認 | `passages` テーブルの `needs_attention` カラム | 2145 Q3（restrict）の正解 D が対象の語と同じ「to restrict」で、検証モデルは C。2912 Q3 の根拠のブロックが見出し。3656 Q3（explicitly）の正解「calling directly」が語の意味に合わず、検証モデルは C「writing down」 | 直して、要確認を外した。2145 Q3 は正解を「to limit」に、3656 Q3 は選択肢を副詞の言い換え（in a clear and direct way など）にそろえた |
| 1 見出し・図・表・コードの残りか穴 | 「:」で終わる段落、below・above・following・example などの語、注意書きの頭の語、空の変数の跡などを全件で探し、当たったものを本文で見た | 本文に無いデモ・コードを指す文が 4 件（2165 段落 6・2145 段落 6・2173 段落 2〜3・2319 段落 8）、後述・下の説明・リンクを指す文が 3 件（2165 段落 5・3630 段落 7・5826 段落 12）、札と動画への案内の残りが 2 件（2237 段落 8・2252 段落 2） | 直した。ほかの文書を指す 3 か所（2482 段落 1 の Components Basics・2319 段落 13 の Testing Lifespan Dependencies・2595 段落 4 の「The following sections」〈本文の次の節を指す〉）は、設問が頼らないので残した |
| 2 訳と解説の誤字 | 和文の中の英大文字 1〜2 字・「paragraph N」と根拠の段落の食い違いを機械で探し、英文は読んで確かめた | 和文の英大文字は UI・OS・ID・CI などの略語だけ。上流の英文の誤りが 3 件（5421 段落 6〜8 の「the disks is」「preferrably」「Clock storage in the colud」、3630 段落 1 の「beginner friendly set」「intended to maintained」、5826 段落 12 の「you can use specify」） | 直した（和訳は元から正しい形だった） |
| 3 語義の設問の選択肢の形と誤りの理由 | 40 問すべてで、選択肢が対象の語句と同じ形か、正解が対象の語そのものでないか、解説が誤りの選択肢を中身で退けているかを見た | 形 2 問（5421 Q3 の選択肢の頭の大文字と正解だけ長い形、3656 Q3）、正解が対象の語そのもの 1 問（2145 Q3）、誤りの理由が無いか一般的な言い方だけのもの 26 問 | 直した（26 問は解説の末尾に、誤りの選択肢を 1 つずつ退ける文を足した） |
| 4 Easy の重い文 | Easy で、30 語以上の文と 40 語以上の文を数えた | 重いもの（30 語以上が 2 つ以上か、40 語以上が 1 つ以上）は 2829 の 1 件（30 語以上が 2 文。平均は 13.1 語） | 条件を並べた文で、利用者として解いても読みにくくなかったので、Easy のまま |
| 5 用語集の段落 | 50 件すべての用語集の行（700 行）で、その行のブロックが段落の番号の付くブロックか、語がそのブロックにあるかを機械で見た | 段落の番号の付くブロックでない行は 7 行で、どれも見出し（2145 subset・imperative、2146 attaches・synchronously、2284 crashes、2720 Trade-offs、2721 Trade-offs）。画面で押せて、語義の設問の的ではない。語がそのブロックに無い行は 0 件（2252 は段落 1 の文を段落 2 に移したので、その文の用語集 2 行〈statically・tree-shaking〉も段落 2 に移した） | 見出しの 7 行は残した（プロンプトは見出しから取ることを禁じておらず、公開中のほかの件〈1029 Validation・524 Minification など〉にもある） |

ほかに、設問文と選択肢が合わないものを 3 問直した：2125 Q3（設問文が When で、選択肢が「It is done to …」）、2459 Q1（設問文が本文の要点で、選択肢が「It is a …」）、2829 Q3（設問文が when で、選択肢が「Its image layers …」。利用者として解いて見つけた）。2145 Q2 の「in the second example」（本文に無いコード）は「According to paragraph 6」にした。

## G2 の結果

統括が頼んだ解き手 3 人（50 件を 17・17・16 件に分けた）が、正解を見ずに 155 問を解いた。結果は `/private/tmp/claude-501/s/961161768398/scratchpad/m9-r4-g2-result/summary.md`（scratchpad なので消えることがある）。

- 正解との一致は **155 / 155**（part1 53 / 53・part2 53 / 53・part3 49 / 49）。正解の表（`review-answer-key.tsv`）の sha256 の先頭は `12cee8a7d56cdc90` で、G2 の後の直しでも変わっていない（正解の位置はどれも変えていない）
- 確信度「中」は 3633 Q3（Reserve。正解 A「to set aside」）の 1 問だけで、解き手は「A と D〈to book in advance〉がどちらも『取っておく』に近い」と書いた。**直していない**。本文の「Reserve paging for symptom-based alerts that indicate user-facing impact.」は、その前の「Not every alert needs to page someone.」を受けて、呼び出しを症状のアラートのためだけに取っておく（限る）という意味で、D の「前もって予約する」（席や部屋を押さえる意味の reserve）では読めない。同じ語の別の意味をわざと誤りにした形で、解説も「「事前に予約する」は reserve の別の意味で、ここでは適切ではありません」と退けている（M9-R3 の 3883 Q2〈at a premium〉と同じ）。そのため統括に解き直しは頼んでいない
- そのほかの note（2284 Q2・2252 Q1・2595 Q2・2829 Q3 は「紛らわしいが本文で 1 つに決まる」、2720 Q3・2721 Q3 は段落の番号の確認）は直していない
- 解き手 3 人とも「語義の設問は本文を読まなくても選べるものが多い」と書いた（5443 Q3・3361 Q3・2815 Q2 など）。語義の設問の誤りは M9-R3b の範囲の外（D338）なので、この回では直していない。M9-R4 の判定で扱うかを決める材料（下の「M9-R4 の材料」）
- G2 の後に変えたのは、2829 Q3 の設問文（when → what must be true。選択肢と正解は同じ）、5826 Q3 の根拠の引用（段落 12 の本文を直したのに合わせた）、26 問の語義の設問の解説（誤りの理由を足した）と、相互レビューの指摘の 4 件（2512 Q1 A の和訳・2932 段落 2 と 4 の本文・3665 Q2 の解説・3633 の用語集の意味。下の「相互レビューの指摘で直したもの」）だけ。選択肢の英文と正解は変えていない。2932 は本文の英文を変えたので、統括に解き直しを頼む
- 選択肢を直したのは、G2 の前の 3 問（2145 Q3・3656 Q3・5421 Q3。要確認と作者の確かめの型3）だけ。`questions` テーブルの `verification_choice_index` カラム（検証モデルの答え）は直す前の選択肢に対するもので、正解のファイルで 2145 Q3 が「正解 D（検証モデル C）」、3656 Q3 が「正解 A（検証モデル C）」と出るのはそのため。直した後の選択肢では、G2 の解き手 3 人が 3 問とも正解を選んだ

## M9-R4 の材料

生成した 50 件の語義以外の設問 115 問（誤りの選択肢 345 個）で数えた。(1)〜(3) は作者が 1 人で 1 つずつ読んで分けたもので、M9-R3b の試しを数えた人とは違う。「本文に無い話」は広めに数えた（本文の話題の語を使っていても、本文に無い動作・仕組み〈「自動で再起動する」「キャッシュを使う」など〉を足したものは読まずに退けられる誤りに数えた）。

| 材料 | M9-R4 | M9-R3b の試し（24 問） |
| --- | --- | --- |
| (1) 読まずに退けられる誤り（本文が使わない断定の語を足したもの・本文に無い話・設問に答えていないもの） | 114 / 345 個（33.0%）。それが **2 つ以上ある設問は 29 / 115 問（25.2%）** | 4 / 24 問（16.7%） |
| (2) ニアミス（本文の事実と語を使い、1 点だけ本文と食い違う誤り） | 195 / 345 個（56.5%）。ニアミスが **0 の設問は 9 / 115 問（7.8%）** | 6 / 24 問（25%） |
| (3) 設問に答えていない誤り | **1 個**（2319 Q3 B「… so users must restart the app to see changes.」。設問は再起動しなくても新しい版が出る理由を問うのに、再起動が要ると答える） | 1 個（2871 Q2 B） |
| (4) 断定の語を含む誤り / 本文の内容語を 3 語以上含む誤り | **17.7% / 89.6%** | 15.3% / 93.1% |
| (5) 選択肢の平均の文字数 | **83.6（M9-R1 の 1.18 倍）** | 88.8（1.26 倍） |

- **(1) が残る。** 読まずに退けられる誤りが 2 つ以上ある設問が 29 問（25.2%）で、プロンプトの目安（1 問 1 つまで）を超える設問の割合は試しより多い。29 問：2145 Q1・2458 Q2・2465 Q1・2284 Q1・2277 Q3・2866 Q2・2319 Q3・2963 Q3・2932 Q1・2932 Q3・2912 Q3・3656 Q1・3656 Q2・3665 Q1・3665 Q3・5427 Q1・5443 Q1・3361 Q1・3179 Q1・3179 Q2・2721 Q1・2721 Q2・2749 Q2・2815 Q4・2829 Q2・2755 Q1・2755 Q2・2755 Q3・3633 Q2。多くは本文に無い動作・仕組みを足した誤り（70%）で、目的・推論の設問に集まる。D338 のとおり、M9-R4 の判定で、月の補充の前にプロンプトの文を直す follow-up（#521 の本文の「M9-R4 の材料」の 3・4・6・7）を起こすかを決める材料。D332 のとおり、公開の前に手では直していない。内訳（相互レビューで `classify.tsv` から数えた）：
  - 誤りの種類（29 問の 64 個）：本文に無い話 45 個（70%）・本文が使わない断定の語 18 個（28%）・設問に答えていない 1 個
  - 設問ごと：本文に無い話だけ 約 14 問・組み合わせ 約 10 問・断定の語だけ 4 問（2465 Q1・3665 Q3・3179 Q2・2829 Q2）
  - 誤りの 3 つとも読まずに退けられる設問は 6 問（2145 Q1・2284 Q1・2277 Q3・2912 Q3・2749 Q2・2815 Q4）。どれも (2) のニアミス 0 の 9 問に入る
  - 設問の種類ごとの割合：要旨 3 / 29（10%）・詳細 18 / 69（26%）・目的 4 / 8（50%）・推論 4 / 9（44%）
  - 根拠の段落の長さでは差が無い（1〜2 文の段落 16 / 67〈24%〉、3 文以上 13 / 48〈27%〉）
  - 試しと数えた人が違うので、数える人に依らない数（`measure.py`。M9-R3 と試しの値は相互レビューで同じ `measure.py` で数えた）を下の表に並べた。本文の語を使う誤り（ニアミスに近いもの）の割合は試しの半分ほどに減っていて（M9-R3 よりは多い）、(1) が試しより多いことと合う。断定の語は試しの水準を保っている。試しは 10 件・24 問と少ないので、ぶれもある
  - follow-up を起こすなら、直す的は断定の語より「本文に無い動作・仕組みを足さない」と「目的・推論の誤りも本文の語を使う」の方

| 数える人に依らない数 | M9-R3（119 問） | M9-R3b の試し（24 問） | M9-R4（115 問） |
| --- | --- | --- | --- |
| 正解と内容語の重なり（Jaccard）が 0.3 以上の誤り | 14.6% | 36.1% | **20.9%** |
| それが 2 つ以上ある設問 | 6.7% | 33.3% | **17.4%** |
| 断定の語を含む誤り | 19.3% | 15.3% | 17.7% |

- **(2) は減ったが、短い本文に集まる形は残る。** ニアミスが 0 の 9 問のうち 6 問（2145 Q1・2284 Q1・2465 Q2・2749 Q2・2912 Q3・2721 Q3）は、根拠の段落が 1〜2 文の短い事実。残りの 3 問（2173 Q4・2277 Q3・2815 Q4）は目的・推論の設問。試しの「短い本文では設問を 2 つの事実の組み合わせに寄せる」（#521 の材料の 7）が当てはまる
- (3) は 1 個で、試しと同じ数
- (4) 断定の語を含む誤りは試しとほぼ同じ（試しの 10 件の、プロンプトを変える前は 27.7%）。内容語を 3 語以上含む誤りは試しより少し少ない
- (5) は 1.2 倍以下
- **語義の設問**（40 問）：解き手 3 人とも「本文を読まなくても選べるものが多い」と書いた。相互レビューで 40 問を見ると、**36 / 40 問（90%）は対象の語の辞書の意味だけで 1 つに決まる**（誤りの 3 つが、その語の別の意味でも近い意味でもなく、反対の意味か関係の無い語〈retained に copied・hidden・deleted など〉）。文脈が要るのは 4 問（3633 Reserve・5427 explodes・5826 get around、弱いものとして 2973 supposed to）で、40 問とも対象の語を含む 1 文だけで決まる。M9-R3 の 47 問も同じ形（文脈が要るのは 3〜4 問）で、M9-R4 で悪くなったのではない。プロンプトに語義の誤りの選択肢の決まりが無い（ニアミスの決まりは語義を除いている）ため。解いている間は的の語の用語集のカードが出ず、押すと辞書の一般的な意味が出るので、誤りが意味の離れた語だと辞書を 1 回引けば答えが分かる（引いた数は「アシストの使用」に残る）。M9-R3b の範囲の外で、M9-R4 の判定で扱うかを決める。文脈で意味を決める問いにするなら、「誤りの 1〜2 つを、その語の別の意味か、文脈に合わない近い意味にする」をプロンプトに足す follow-up が要る（3633 Reserve・M9-R3 の at a premium が手本）

## 利用者として解いてみた結果

web（ポート 10000。自分の api〈15080。`DATABASE_URL` が e121 であることを確かめた〉を呼ぶ）で alice として 5 件を解いた。5 件とも全問正解で、設問と本文の食い違いは無かった（2829 Q3 の設問文だけ直した）。難易度は 5 件とも今のままにした。Free の 1 日の新しい問題の上限に当たらないよう、api は全員 Pro の期間（`PLAN_PROMO_PRO_UNTIL`）を env で付けて起動した（DB には書いていない）。

| ID | 難易度 | 見たこと |
| --- | --- | --- |
| 2145 | Easy（224 語・3 問・4:30） | 直した段落 6（`MyInput` の中の別の `realInputRef`）と Q2（段落 6 を指す）で、本文に無いコードに頼らずに読める。Q3 の正解「to limit」は段落 5 の文脈で 1 つに決まる。Easy のまま |
| 2459 | Normal（206 語・3 問・4:00） | 段落 5 の `setup()` を同期的に呼ぶ説明が長く、Composition API を知っている前提が要るので Normal で合う。直した Q1（コンポーザブルとは何か）は段落 1 で決まる |
| 3656 | Easy（237 語・3 問・4:30） | shebang と `env` の説明が短い文で追える。直した Q3（explicitly）は選択肢が副詞の言い換えにそろい、1 つに決まる。Easy のまま |
| 5421 | Easy（301 語・4 問・6:00） | ディスクの種類ごとの短い推奨が並ぶ。誤字を直した段落 8（Block storage in the cloud）が読める。Q3（spurious）は「unpredictable performance」と並ぶ文脈で決まる。Easy のまま |
| 2829 | Easy（202 語・3 問・4:30） | 30 語以上の文が 2 つあるが、条件を並べた形で読みやすい。Q3 の設問文（when）と選択肢（Its image layers …）が合っていなかったので、設問文を「何が成り立つ必要があるか」に直した。Easy のまま |

設問文・選択肢の `…`（インラインのコード）が解く画面でバッククォートのまま出るのは、M9-R3a（web の follow-up）の範囲。

## 相互レビューの指摘で直したもの

#527 の相互レビュー（must 0・imo 2・nit 3）の指摘を全部直した。教材は、自分の DB で下書きに戻して PUT で直し、公開し直した（4 件。公開中は 197 件のまま）。

| 指摘 | 直したこと |
| --- | --- |
| imo 1：2512 Q1 の選択肢 A の和訳が「アンロー' 後に」と壊れていた | 「アンマウント後に」にした。直した後の 50 件の `_ja` の欄で、かなの後の `'` と、かなか漢字に挟まれた空白は 0 件 |
| imo 2：材料 (1) の「組み合わせ」と、試しとの比べ方 | 「M9-R4 の材料」の (1) を「本文に無い動作・仕組みを足した誤り（70%）。目的・推論の設問に集まる」に直し、種類の内訳と数える人に依らない数の表を足した。語義の設問の 36 / 40 問も材料に足した |
| nit 1：作者の確かめ 5 の「0 件」 | 見出しを指す用語集の 7 行を書いた（残した） |
| nit 2：2932 段落 2〜4 の抽出の抜けの跡 | 段落 2 を、元の頁の図ではなく段落 1 のドキュメントを指す「In that documentation, you can see that the path parameter is declared to be an integer.」に、段落 4 を、抜けていた ReDoc の 1 文と段落 3 の繰り返しを外した「Because of this, FastAPI itself provides an alternative API documentation (using ReDoc). Other compatible tools include code generation tools for many languages.」にし、和訳も直した。ブロックの数・設問・選択肢・正解は同じで、設問は段落 2〜4 に頼らない。223 → 235 語、制限時間 4:30 のまま、平均の文の長さ 14.9 語で Easy のまま。用語集「declared」の位置は本文に合わせて付け直された。足した文は公開中・下書きのほかの件と重ならない。本文の英文を変えたので、統括に解き直しを頼む |
| nit 3：和訳の余計な空白 2 か所 | 3665 Q2 の解説と、3633 の用語集「targets」の意味（空白があったのは `meaning_ja` カラム）から外した |
| 申し送り：Normal を足す | 下の「次の補充への申し送り」に書いた |

## 次の補充への申し送り

- **Normal を足す。** 今回は Normal +4・Hard +0 で、公開中の Normal の割合は 59.9% → 46.7% に下がった。プロンプトの Easy の目安が「平均 15 語くらい以下」なので、平均の文の長さ 15.4 語以下の本文を選んだ時点で Easy がほぼ決まる。次の補充では、平均 16 語以上の候補から選んで Normal を足す
- 材料 (1) と語義の設問を直す follow-up を起こすなら、的は「M9-R4 の材料」のとおり（本文に無い動作・仕組みを足さない・目的・推論の誤りも本文の語を使う・語義の誤りの 1〜2 つを別の意味か近い意味にする）

## 見直しに渡したもの

- 正解なし：`review-questions-no-answer.md`（50 件の本文〈段落の番号は学習者が見る番号〉と設問・選択肢だけ）
- 正解：`review-answers.md`（正解・検証モデルの答え・設問と選択肢の和訳・根拠・解説・本文の和訳・用語集）、`review-answer-key.tsv`（問題・設問・種類・正解の記号だけ）
- どれも作者の作業のフォルダ（`/private/tmp/claude-501/s/961161768398/scratchpad/m9-r4-files/`）に置いた。直した後の 50 件で書き出し直した正解のファイルを、この一覧と同じフォルダの `m9-r4-review-answers.md` に置いた（PR のレビューで読む。相互レビューの直しの後に作り直した）

## 公開した問題の一覧（50 件）

「直したこと」は、編集に使った直しの説明をそのまま載せた（括弧の型1〜5 は作者の確かめの種類）。語義の設問の設問文の形だけをそろえた件は「語義の設問の設問文の形をそろえる」と書いた。

| ID | 題（取得元へのリンク） | ソース（ライセンス） | 難易度 | 長さ | 判定 | 直したこと |
| --- | --- | --- | --- | --- | --- | --- |
| 2165 | [Adding a ref to your component](https://github.com/reactjs/react.dev/blob/main/src/content/learn/referencing-values-with-refs.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 206 語・3 問・4:30 | 公開 | 段落 5 の「後述」と段落 6 の本文に無いデモを指す「Here」を外す。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2178 | [Choosing between event handlers and Effects](https://github.com/reactjs/react.dev/blob/main/src/content/learn/separating-events-from-effects.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 239 語・3 問・4:30 | 公開 | ― |
| 2145 | [Accessing another component's DOM nodes](https://github.com/reactjs/react.dev/blob/main/src/content/learn/manipulating-the-dom-with-refs.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 224 語・3 問・4:30 | 公開 | 段落 6 の本文に無い 2 つ目のコードを指す語を外す。Q2 の「2 つ目の例」を段落 6 に。Q3 の正解が対象の語と同じ to restrict だったのを to limit に。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2146 | [When React attaches the refs](https://github.com/reactjs/react.dev/blob/main/src/content/learn/manipulating-the-dom-with-refs.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 329 語・4 問・6:00 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2125 | [Avoid redundant state](https://github.com/reactjs/react.dev/blob/main/src/content/learn/choosing-the-state-structure.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 256 語・3 問・5:00 | 公開 | Q3 の設問文を選択肢（It is done to ...）に合う目的の問いに |
| 2173 | [Event propagation](https://github.com/reactjs/react.dev/blob/main/src/content/learn/responding-to-events.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 358 語・4 問・6:30 | 公開 | 段落 2・3 の本文に無いデモを指す「This <div>」「the toolbar」を外す |
| 2140 | [How React re-synchronizes your Effect](https://github.com/reactjs/react.dev/blob/main/src/content/learn/lifecycle-of-reactive-effects.md) | React 公式ドキュメント（CC-BY-4.0） | Easy | 210 語・3 問・4:30 | 公開 | ― |
| 2458 | [component](https://github.com/vuejs/docs/blob/main/src/glossary/index.md) | Vue 公式ドキュメント（CC-BY-4.0） | Easy | 229 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2459 | [composable](https://github.com/vuejs/docs/blob/main/src/glossary/index.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 206 語・3 問・4:00 | 公開 | Q1 の設問文を選択肢（It is a ...）に合う問いに。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2466 | [reactivity](https://github.com/vuejs/docs/blob/main/src/glossary/index.md) | Vue 公式ドキュメント（CC-BY-4.0） | Easy | 236 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2482 | [Fallthrough Attributes](https://github.com/vuejs/docs/blob/main/src/guide/components/attrs.md) | Vue 公式ドキュメント（CC-BY-4.0） | Easy | 216 語・3 問・4:30 | 公開 | ― |
| 2512 | [Side Effects](https://github.com/vuejs/docs/blob/main/src/guide/reusability/composables.md) | Vue 公式ドキュメント（CC-BY-4.0） | Normal | 237 語・3 問・4:00 | 公開 | Q1 の選択肢 A の和訳の壊れ（「アンロー' 後に」）を「アンマウント後に」に（相互レビュー） |
| 2465 | [provide / inject](https://github.com/vuejs/docs/blob/main/src/glossary/index.md) | Vue 公式ドキュメント（CC-BY-4.0） | Easy | 202 語・3 問・4:30 | 公開 | ― |
| 2284 | [Vite crashes with ENOSPC error](https://github.com/vitejs/vite/blob/main/docs/guide/troubleshooting.md) | Vite 公式ドキュメント（MIT） | Easy | 234 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2277 | [Deploying a Static Site](https://github.com/vitejs/vite/blob/main/docs/guide/static-deploy.md) | Vite 公式ドキュメント（MIT） | Easy | 203 語・3 問・4:30 | 公開 | ― |
| 2252 | [Env Variables and Modes](https://github.com/vitejs/vite/blob/main/docs/guide/env-and-mode.md) | Vite 公式ドキュメント（MIT） | Easy | 263 語・3 問・5:00 | 公開 | 段落 2 の動画への案内を外し、段落 1 の後半の文をコードの後ろ（段落 2）に移す。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2234 | [plugins](https://github.com/vitejs/vite/blob/main/docs/config/shared-options.md) | Vite 公式ドキュメント（MIT） | Easy | 258 語・3 問・5:00 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2237 | [appType](https://github.com/vitejs/vite/blob/main/docs/config/shared-options.md) | Vite 公式ドキュメント（MIT） | Normal | 234 語・3 問・4:00 | 公開 | 段落 8 のフィードバックへの札の残りを外す |
| 2866 | [`tsc`, the TypeScript compiler](https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/Basics.md) | TypeScript 公式ドキュメント（CC-BY-4.0） | Easy | 319 語・4 問・6:00 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2868 | [Erased Types](https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/Basics.md) | TypeScript 公式ドキュメント（CC-BY-4.0） | Easy | 249 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2899 | [Debugging](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/debugging.md) | FastAPI 公式ドキュメント（MIT） | Easy | 248 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる |
| 2319 | [Lifespan Dependencies](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/advanced/lifespan.md) | FastAPI 公式ドキュメント（MIT） | Easy | 268 語・3 問・5:00 | 公開 | 段落 8 の本文に無い例のコードを指す「Save this example as main.py」を外す |
| 2963 | [Other models](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/get-current-user.md) | FastAPI 公式ドキュメント（MIT） | Easy | 265 語・3 問・5:00 | 公開 | 語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2918 | [Custom 404 Page](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/frontend.md) | FastAPI 公式ドキュメント（MIT） | Easy | 283 語・3 問・5:00 | 公開 | 語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2883 | [`APIRouter`](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/bigger-applications.md) | FastAPI 公式ドキュメント（MIT） | Easy | 214 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる |
| 2932 | [Documentation](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/path-params.md) | FastAPI 公式ドキュメント（MIT） | Easy | 235 語・3 問・4:30 | 公開 | 段落 2 の元の頁の図を指す文を、段落 1 のドキュメントを指す文に。段落 4 の「many compatible tools」の繰り返しを、抜けていた ReDoc の 1 文と「ほかの互換性のあるツール」に（相互レビュー） |
| 2912 | [JSON Compatible Encoder](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/encoder.md) | FastAPI 公式ドキュメント（MIT） | Easy | 204 語・3 問・4:30 | 公開 | Q3 の根拠のブロックが見出しだったのを段落 4 に |
| 2973 | [Update the dependencies](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/simple-oauth2.md) | FastAPI 公式ドキュメント（MIT） | Easy | 232 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2962 | [Get Current User](https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/get-current-user.md) | FastAPI 公式ドキュメント（MIT） | Easy | 236 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 3657 | [Restart the application automatically](https://github.com/nodejs/learn/blob/main/pages/command-line/run-nodejs-scripts-from-the-command-line.md) | Node.js 公式ドキュメント（MIT） | Easy | 202 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 3656 | [Run Node.js scripts from the command line](https://github.com/nodejs/learn/blob/main/pages/command-line/run-nodejs-scripts-from-the-command-line.md) | Node.js 公式ドキュメント（MIT） | Easy | 237 語・3 問・4:30 | 公開 | Q3（explicitly）の正解 calling directly が語の意味に合わず、writing down と紛らわしかったので、選択肢を副詞の言い換えにそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 3731 | [Running TypeScript Natively](https://github.com/nodejs/learn/blob/main/pages/typescript/run-natively.md) | Node.js 公式ドキュメント（MIT） | Easy | 235 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 3665 | [The Stack](https://github.com/nodejs/learn/blob/main/pages/diagnostics/memory/understanding-and-tuning-memory.md) | Node.js 公式ドキュメント（MIT） | Easy | 268 語・3 問・5:00 | 公開 | Q2 の解説の余計な空白を外す（相互レビュー） |
| 5421 | [Local Disk](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/guides/performance/environment.md) | DuckDB 公式ドキュメント（MIT） | Easy | 301 語・4 問・6:00 | 公開 | 段落 6〜8 の上流の誤字を直す。Q3 の選択肢の頭を小文字にし、正解だけ長かったのを縮める |
| 5427 | [Profiling](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/guides/performance/how_to_tune_workloads.md) | DuckDB 公式ドキュメント（MIT） | Easy | 238 語・3 問・4:30 | 公開 | 語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 5443 | [What Is an AsOf Join?](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/guides/sql_features/asof_join.md) | DuckDB 公式ドキュメント（MIT） | Easy | 205 語・3 問・4:30 | 公開 | ― |
| 5463 | [Secrets](https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/operations_manual/securing_duckdb/overview.md) | DuckDB 公式ドキュメント（MIT） | Normal | 232 語・3 問・4:00 | 公開 | 語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 3361 | [Scaling workloads](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/workloads/management.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 238 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2720 | [Management techniques](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/working-with-objects/object-management.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 201 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 3179 | [Prerequisites](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/services-networking/ingress.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 210 語・3 問・4:30 | 公開 | ― |
| 2595 | [Pod and container logs](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/cluster-administration/logging.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 271 語・3 問・5:00 | 公開 | 語義の設問の設問文の形をそろえる。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 2721 | [Imperative object configuration](https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/working-with-objects/object-management.md) | Kubernetes 公式ドキュメント（CC-BY-4.0） | Easy | 256 語・3 問・5:00 | 公開 | ― |
| 2749 | [Use the `environment` attribute](https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/environment-variables/set-environment-variables.md) | Docker 公式ドキュメント（Apache-2.0） | Easy | 210 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる |
| 2815 | [Connect with the linking system](https://github.com/docker/docs/blob/main/content/manuals/engine/network/links.md) | Docker 公式ドキュメント（Apache-2.0） | Easy | 311 語・4 問・6:00 | 公開 | 語義の設問の設問文の形をそろえる |
| 2829 | [Configuration](https://github.com/docker/docs/blob/main/content/manuals/engine/storage/containerd.md) | Docker 公式ドキュメント（Apache-2.0） | Easy | 202 語・3 問・4:30 | 公開 | Q3 の設問文（when）を、選択肢（Its image layers …）に合う「何が成り立つ必要があるか」の問いに（利用者として解いて見つけた） |
| 2755 | [Enabling GPU access to service containers](https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/gpu-support.md) | Docker 公式ドキュメント（Apache-2.0） | Easy | 262 語・3 問・5:00 | 公開 | ― |
| 3633 | [If you can graph it, you can alert on it](https://github.com/prometheus/docs/blob/main/docs/practices/the_zen.md) | Prometheus 公式ドキュメント（Apache-2.0） | Easy | 212 語・3 問・4:30 | 公開 | 語義の設問の設問文の形をそろえる。用語集「targets」の意味の余計な空白を外す（相互レビュー） |
| 3630 | [Instrument first, ask questions later](https://github.com/prometheus/docs/blob/main/docs/practices/the_zen.md) | Prometheus 公式ドキュメント（Apache-2.0） | Easy | 252 語・3 問・5:00 | 公開 | 段落 1 の上流の文法の誤りを直し、段落 7 の本文に無い説明を指す文を外す。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |
| 5826 | [Build Phases](https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/caching.md) | Travis CI 公式ドキュメント（MIT） | Easy | 218 語・3 問・4:30 | 公開 | 段落 12 の上流の文法の誤りを直し、本文に無いリンクを指す文を外す。語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3）。段落 12 の本文を直したのに合わせて、Q3 の根拠の引用を直す（公開の検査で見つかった） |
| 5930 | [Default CPU Architecture](https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/multi-cpu-architectures.md) | Travis CI 公式ドキュメント（MIT） | Easy | 284 語・3 問・5:00 | 公開 | 語義の設問の解説に、誤りの選択肢を退ける理由を足す（型3） |

## オーナーの DB へ移す

- 書き出し：`DATABASE_URL=…/tech-english_dev_e121 pnpm export:passages --out=<ファイル> --passage-ids=<下の 50 件>`（11 ソース・50 件）。書き出したファイルは、この一覧と同じフォルダの `m9-r4-export.json`（sha256 の先頭 `9fbd1807da5ecd20`。相互レビューの直しの後に書き出し直した。書き出しの時刻 2027-01-01T18:57:18Z）
- 計画（`--apply` なし）：`DATABASE_URL=…/tech-english_dev pnpm import:passages --file=<ファイル>`。11 ソースはすべて unchanged、新しいタグなし、50 件すべて replace（移す先で公開したことが無い）。`summary: insert 0, replace 50, unchanged 0, skip 0`、正解が長さで目立つ設問の警告は (none)。相互レビューの直しの後の書き出しでも同じ結果（オーナーの DB は公開中 147 件のままで、書いていない）
- マージの後に統括がすること：退避 → 上の計画 → `--apply --target=postgres@localhost:5433/tech-english_dev` → 公開中が 197 件（Easy 88・Normal 92・Hard 17）になったことを確かめる
- 50 件の ID：2165,2178,2145,2146,2125,2173,2140,2458,2459,2466,2482,2512,2465,2284,2277,2252,2234,2237,2866,2868,2899,2319,2963,2918,2883,2932,2912,2973,2962,3657,3656,3731,3665,5421,5427,5443,5463,3361,2720,3179,2595,2721,2749,2815,2829,2755,3633,3630,5826,5930

## 戻し方

- 自分の DB の写し：生成の後・直す前（`e121-after-generate.sql.gz`）、作者の直しの後・公開の前（`e121-after-fix.sql.gz`）、公開の後（`e121-after-publish.sql.gz`）、相互レビューの直しの後（`e121-after-review.sql.gz`）を作者の作業のフォルダに置いた。PUT の前の詳細は問題ごとに JSON で残した
- オーナーの DB に移した後に戻すときは、admin で公開をやめる（挑戦が付く前なら `import:passages` の replace で置き換えられる）
