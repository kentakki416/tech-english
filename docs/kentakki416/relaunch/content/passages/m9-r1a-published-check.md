# M9-R1a 公開中の 48 件（M0-5）の本文の確かめ

M0-5 で公開した 48 件の本文を、M9-R1 の種類 1 の探し方で調べ、見つかったものを 1 件ずつ本文と設問で見た。直したのは自分の DB（`tech-english_dev_e79`。オーナーの `tech-english_dev` の写し）だけで、オーナーの DB には何も書いていない（`import:passages` は計画も流していない）。

## 結果

- **48 件中 10 件を直し、38 件はそのまま**。公開をやめたものは **0 件**（穴に頼る設問は無かった）
- 直した 10 件のうち 9 件は `export:passages` の書き出しで取り込める。**119 だけ挑戦がある**（オーナーの DB で 3 件）ので計画で skip になり、統括が admin で直す（下の「119 を admin で直す手順」）
- オーナーの DB の公開中の件数は **97**（`passages` テーブルの `status` カラムが `published` の数を読んだだけ）。直した 10 件はどれも公開のまま置き換わるので、取り込みの後も 97 のまま

## 探し方

48 件すべての本文のブロックで、次を機械で探し、当たったものを 1 件ずつ本文・設問・用語集と読み比べた。

- 「:」で終わる段落の次がコード・箇条書き・引用でない
- 見出しの後ろがすぐ見出しか本文の終わり、段落の頭にくっついた見出し
- below・above・following・diagram・figure・try it・here is・like this・this example などの語
- URL だけ・リンクだけの段落と項目、mermaid の語、空の変数の跡（「v,」など）
- あわせて、48 件の元の文書（取得したコミットのもの）を版を上げた passage-extractor で切り分け直し、今の本文と違うブロックをすべて見た

## 件ごとの判定

### 直した 10 件

| ID | ソース | 見つかったもの | 直したこと |
| --- | --- | --- | --- |
| 117 | React | 抜けたコマンドとコードを指す「run this command in your project folder:」「add these lines of code …:」と、そのコードの結果を指す「If the entire content of your page was replaced by "Hello, world!" …」 | 3 ブロックを抜いた。語義の設問の「paragraph 12」を 9 に直した |
| 119 | React | 最後のブロックが、抜けた動く例を指す「Here is how an image gallery uses and updates state on click:」 | ブロックの数を変えずに、そのブロックの文を書き換えた（挑戦があるので admin で直す。下の手順）。公開の条件で設問の和訳が要るので、4 問の設問文と選択肢の和訳も足した |
| 121 | React | 抜けたコードを指す「For example, updating a nested object could look like this:」と、「:」で終わる 3 つの文 | 指す文を抜き、残りの 3 つは「:」を「.」にした（Immer の文は 2 問の根拠なので残した）。用語集の「nested」を外した |
| 183 | React | 抜けた表・動く例を指す「Here's how state and refs compare.」「Here is a counter button that's implemented with state.」「See how clicking this button does not update its text.」 | 1 ブロックと 2 文を抜いた。用語集の「compare」を外した |
| 186 | React | 抜けた動く例を指す「Try commenting out the `root.render()` call and see the component disappear!」 | 1 ブロックを抜いた。用語集の「commenting out」を外し、語義の設問の「paragraph 11」を 10 に直した |
| 513 | Vite | 各オプションの見出しの下にリンクだけの項目「TypeScript documentation」が 5 つ | 5 ブロックを抜いた。設問の段落の番号（paragraph 8 → 7 など）を直した |
| 1103 | Vue | 最後の「Additional references:」と、リンクだけの 3 項目 | 4 ブロックを抜いた |
| 1127 | Vue | 抜けた図を指す「… this is how it looks.」「Here's the same component, before and after the refactor into Composition API.」 | 1 文と 1 ブロックを抜いた |
| 1632 | FastAPI | 抜けたコードの取り込みの前の、「:」で終わる 2 つの文 | どちらも中身のある文なので、「:」を「.」にした |
| 2013 | Docker | 抜けた図を指す「The diagram above highlights …」と「The diagram provides a high-level comparison …」 | 1 文と 1 ブロックを抜いた。用語集の 3 語を外した |

直し方は M9-R1 と同じ。ブロックを抜いたものは、自分の DB で SQL で本文・設問の根拠と用語集のブロックの番号・設問文と解説の段落の番号を直し、admin の PUT（何も変えない保存）で用語集の位置を求め直してサーバーの検査を通し、公開し直した。`word_count` カラムは passage-extractor と同じ数え方で数え直し、制限時間は計算式で計算し直した（117・183・186・1127・2013 が 30 秒短くなった）。公開し直しで変わる `published_at` カラムは元の値に戻した。抜いた文の和訳は、ブロックの和訳からも抜いた。

### そのままにした 38 件

当たった語が本文の中を指していたもの・続きが残っているもの（19 件）は直していない。残りの 19 件（189・503・984・994・1029・1030・1060・1062・1063・1065・1927・1931・1952・1955・1959・1966・2011・2072・2112）は、探し方で何も当たらず、切り分け直した本文とも違いが無かった。

| ID | 当たったもの | そのままにした理由 |
| --- | --- | --- |
| 116 | 「Here's how we recommend to set it up:」 | 後ろに箇条書きが続く |
| 141 | リンクだけの項目「Integrate ESLint in VSCode with the official extension」 | 手順として読める（新しい規則では落ちるが、公開中は直さない） |
| 162 | 「Here's a few alternatives …:」 | 後ろに箇条書きが続く |
| 983 | 「imagine the following story about burgers:」の後ろが見出し | 見出しの下に話が続き、要旨の設問の根拠でもある |
| 988・1974 | 「from above:」「Here's an example …:」 | 後ろにコードが続く |
| 998・1014 | 「In this example, …」「Here's an example of how an HTTPS API could look …」 | 後ろの段落・節が文で説明している |
| 520・1059・1099 | 先頭の見出しの後ろがすぐ見出し | 文書の題の下の最初の節で、中身はある |
| 993・1013・1061・1131・174・1857・1871・1937 | above・below・try it・image・look like など | 本文の中の前後を指しているか、図と関係の無い使い方。1871 の文をまるごとリンクにした項目は本文として残す |

- 48 件の ID：116,117,119,121,141,162,174,183,186,189,503,513,520,983,984,988,993,994,998,1013,1014,1029,1030,1059,1060,1061,1062,1063,1065,1099,1103,1127,1131,1632,1857,1871,1927,1931,1937,1952,1955,1959,1966,1974,2011,2013,2072,2112

## 書き出し（統括が取り込む）

- ファイル：`/private/tmp/claude-501/s/636899376328/scratchpad/eng-79/export/m9-r1a-published-fix.json`（5 ソース・10 件）
- 書き出し：`DATABASE_URL=…/tech-english_dev_e79 pnpm export:passages --out=<ファイル> --passage-ids=117,119,121,183,186,513,1103,1127,1632,2013`
- 見込みの計画：replace 9、skip 1（119。挑戦あり）、ソースはすべて unchanged、新しいタグなし。ハッシュ（`content_hash` カラム）は変えていないので、移す先の同じ問題に当たる
- 本番へは、デプロイの後に M0-5a の手順でオーナーの DB から書き出し直して入れる（scratchpad のファイルは消えることがあるため）

## 119 を admin で直す手順（オーナーの DB）

admin の編集はブロックの数を変えられず、公開中の問題は編集できないので、公開をやめて直してから公開し直す。119 は設問の和訳が空で、そのままでは公開の条件（設問文と選択肢の和訳）で止まるので、和訳も入れる。

1. 119 の公開をやめる（下書きに戻す）
2. 本文の 16 番目のブロック（最後の段落）を書き換える
   - 英文：`An image gallery, for example, uses state to remember which image is shown and updates it on click.`
   - 和訳：`たとえば画像ギャラリーは、どの画像を表示しているかを state で覚え、クリックされると更新します。`
3. 設問の和訳を入れる

   | 設問 | 設問文の和訳 | 選択肢の和訳（1〜4） |
   | --- | --- | --- |
   | Q1（要旨） | この文章の主な目的は何ですか。 | React をインストールし、新しいプロジェクトを準備する方法を説明している。／React のコンポーネントがユーザーのイベントを扱い、state を使って表示を変える方法を紹介している。／ブラウザの組み込みのイベントと独自のイベントを詳しく比べている。／画像ギャラリーを CSS で装飾する方法を説明している。 |
   | Q2（詳細） | この文章によると、自分のコンポーネントでは、イベントハンドラの props にどのような名前を付けられますか。 | ブラウザの組み込みのイベントの名前だけ／アプリケーションに合わせた好きな名前／組み込みの `<button>` コンポーネントと同じ名前／`on` で始まり `Click` で終わる名前 |
   | Q3（語義） | 段落9の "triggered" に最も近い意味は何ですか。 | （語義の設問は選択肢の和訳を持たない） |
   | Q4（目的） | 著者が段落11で、入力値・現在の画像・ショッピングカートのような例を挙げているのはなぜですか。 | イベントハンドラはクリックに反応できない。／すべてのコンポーネントにショッピングカートが必要である。／コンポーネントには、現在の入力値のような情報をやり取りの間も保持する方法が必要である。／コンポーネントは画面に表示される内容を変えられない。 |

4. 保存して公開する。自分の DB では同じ内容で保存・公開が通った（設問の数・id は変えないので、挑戦があっても保存できる）
