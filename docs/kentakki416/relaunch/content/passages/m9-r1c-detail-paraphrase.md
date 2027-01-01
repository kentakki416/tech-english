# M9-R1c 公開中の詳細の設問で、正解が本文の言い回しを写している残りを言い換える

M0-5 の公開中の詳細の設問のうち、正解が本文と同じ語の並びを 5 語以上含むもの（M4-8 の写しの検査〈`findLongestSharedWordRun`〉で、`MAX_SHARED_WORDS_IN_DETAIL_ANSWER` の 4 語より長いもの）を、本文の言い換えにした。直したのは自分の DB（`tech-english_dev_e118`。2027-01-02 01:27 のオーナーの `tech-english_dev` の写し。M9-R3 の取り込みの後で、公開中 147 件）だけで、オーナーの DB には何も書いていない（読んだのは、写した後に公開中の設問が変わっていないかの確かめの SELECT だけ）。

## 結果

今のオーナーの DB の写しで数え直すと、当たる設問は roadmap のとおり **22 問**（M0-5 の詳細の 60 問のうち。M9-R1 の 63 問・M9-R3 の 58 問は 0）で、22 件の問題に 1 問ずつある。

| M0-5（語義以外 118 問） | 直す前 | 直した後 |
| --- | --- | --- |
| 詳細の設問で、正解が本文の 5 語以上を写す | 22 問（最長 13 語） | **0**（本文と重なる並びは 4 語が 1 問〈Q663〉・3 語が 9 問・2 語が 10 問・1 語が 2 問） |
| 正解が長さで目立つ（(a)。`isCorrectChoiceConspicuouslyLong`） | 0 | **0** |
| 正解がいちばん長い（同じ長さの最長を含む） | 42（35.6%） | **30（25.4%）** |
| 正解がいちばん短い（同じ長さを含む） | 12（10.2%） | 10（8.5%） |
| 選択肢の平均の文字数 | 63.6 | 63.4 |

- 公開中のほかのまとまりは変えていない（M9-R1：正解がいちばん長い 39.3%・(a) 0、M9-R3：34.5%・(a) 0）。公開中の詳細の 181 問で 5 語以上を写すものは 0
- 直した正解の和訳に、英語の地の文の残り（`findUntranslatedEnglish`）は無い
- 直した選択肢はどれも 1 文で、15 語以下（最長は Q394 の 15 語）

## 直し方

- **直したのは正解の選択肢の英文と、その和訳（`choices_ja` カラム）だけ**（解説は下の 2 問だけ）。`correct_choice_index` カラム・選択肢の並び・誤りの選択肢・設問文・根拠は変えず、再生成していない
- 言い換えは、本文の事実を別の語と文の形で言う（例：`ship the template compiler to the browser` → `needs its template compiler sent to the browser`、`takes precedence` → `Vite uses the value from its own config`）。本文と重なる並びは 4 語まで（製品名・技術の語も語数に数える。生成のプロンプトと同じ）
- **正解の書き出しと文の形は、同じ設問の誤りの選択肢にそろえた**（`It …`・`They are invoked …`・`Because …`・`So that …`・`How fast the application …`）。M9-R1b (d) の相互レビューで、正解だけ形が違うことが手がかりになると指摘されたため。Q663 の 4 語（`how fast the application`）は、4 つの選択肢がそろえる書き出し `How fast the` に、誤りの選択肢にもある主語 `the application` が続いた形で、本文を写した手がかりにはならない
- 言い換えで正解が短くなったものは、いちばん長い誤りより短いままにした（下の「決めたこと」の 1）
- 解説（`explanation_ja` カラム）は、位置で選択肢を指して正解を「誤り」と言っていた 2 問（Q669 と、22 問の外の Q660。下の「解説の直し」）だけを、中身で指す形に直した。ほかの 21 問の解説は本文の中身を日本語で言い直したもので、直す前の正解の英文を引いているものは無い（英語の語句は `Babel React preset`・`Page Load Performance` の本文の用語だけ）。解説が言う正解の中身は、言い換えた正解と食い違わない。公開中の 489 問の解説で、位置（「最後の」「2つ目の」など）で選択肢を指すものは、直した後は 0

## 決めたこと（推奨で決めた）

1. **正解がいちばん長かった 12 問は、言い換えでいちばん長くない形にした**。言い換えると正解は短くなりやすく、M0-5 の正解がいちばん長い割合は 35.6% → 25.4%（4 択で長さが正解と関係ないときの約 25%）になる。0% に近づく「逆の手がかり」（M9-R1b (d)）の心配は無い。正解がいちばん短い設問は 12 → 10 に減らした（Q240・Q633 は直す前にいちばん短かったので、少し長くして外した）
2. **本文と重なる並びは 3 語以下を目安にし、4 語は書き出しをそろえる Q663 だけにした**。検査の上限（4 語）ちょうどでは、言い回しが本文に近く残るため
3. **正解を見ずに解く確かめ（G2）の材料を、直した 22 問だけで書き出した**（統括が別のモデルに頼むとき用）：正解なしは `<scratchpad>/m9-r1c-g2/problems.md`、正解は `<scratchpad>/m9-r1c-g2-key/answer-key.tsv`（別のフォルダ）

## 取り込み（統括がする）

- ファイル：同じフォルダの `m9-r1c-detail-paraphrase-fix.json`（7 ソース・23 件。22 問の 22 件と、解説だけを直す #1059）
- 書き出し：`DATABASE_URL=…/tech-english_dev_e118 pnpm export:passages --out=<ファイル> --passage-ids=117,119,141,162,174,189,513,984,1013,1059,1061,1062,1065,1099,1131,1632,1871,1927,1931,1937,1974,2013,2072`
- 計画（`--apply` なし）：直す前の e118 の写し `tech-english_dev_e118_plan`（01:27 のオーナーの DB と同じ。公開中の設問と公開日時の md5 がオーナーの DB と一致することを確かめた）に流して、**replace 22、skip 1（119。挑戦あり）、insert 0、unchanged 0**、ソースは 7 つとも unchanged、新しいタグなし、正解が長さで目立つ設問の警告は **(none)**。01:27 のオーナーの DB で、23 件のうち挑戦があるのは 119 だけ（3 件）
- 確かめ：`e118_plan` を写した使い捨ての `tech-english_dev_e118_apply` に `--apply --target=…` で入れ、公開中の 489 問のうち 119 の 2 問目を除くすべてが e118 と同じになり、公開中は 147 件（Easy 42・Hard 17）のままであることを確かめた。続けて下の 119 の直しを模した SQL と、公開日時を戻す SQL を流すと、489 問すべてが e118 と同じになり、公開中の 147 件の `published_at` カラムと `content_hash` カラムが取り込みの前と同じになった
- **`published_at` カラム**：置き換える 22 件と admin で公開し直す 119 は、公開日時が取り込み・公開し直しの時刻になり、新着順の一覧の先頭に並ぶ（M9-R1b (d) と同じ）。戻すときは、119 を admin で直した後に、同じフォルダの `m9-r1c-detail-paraphrase-restore-published-at.sql`（23 件を 01:27 の値に戻す。`id` と `content_hash` カラムと公開中で絞る）を流す。戻すかは統括が決める
- 本番へは、デプロイの後に M0-5a の手順でオーナーの DB から書き出し直して入れる

## 119 を admin で直す手順（オーナーの DB）

119 は挑戦があるので計画で skip になる。M9-R1b (d) の 119 と同じく、公開をやめて直してから公開し直す（設問の数・id・正解の位置は変えないので、挑戦があっても保存できる）。

1. 119 の公開をやめる（下書きに戻す）
2. 設問を直す（直す選択肢だけ。番号は admin の並びの 1〜4）

   | 設問 | 選択肢 | 英文 | 和訳 |
   | --- | --- | --- | --- |
   | Q2（詳細） | 2（正解） | `Any names you choose to match your own app` | `自分のアプリに合わせて選んだ好きな名前` |

3. 保存して公開する
4. 公開し直す前の値（01:27 の写しと同じ）は `2026-10-15 04:55:15.545`。戻すときは上の SQL（119 の行を含む）を流す

## 相互レビューでの直し

相互レビュー（22 問を本文の全段落と照らして全部読み、計画・数・画面も再現した）は must 0・imo 1・nit 1 で、言い換えで意味が変わった設問・正解が 2 つになる設問は無かった。G2（正解を見ずに解く確かめ）は 22 / 22。指摘はすべて直した。

| 設問 | 指摘 | 直したこと |
| --- | --- | --- |
| Q669（#1062） | imo：解説の「最後の選択肢も誤りです」の最後（D）は正解（直す前からの誤り） | 解説を「petite-vueより小さくなるという選択肢も誤りです」と中身で指す形にした |
| Q700（#1931） | nit：`login details`・「ログインの情報」は credentials より広く、解説の「認証情報」とずれる | 正解を `It gets credentials and the server address from kubeconfig.`・「kubeconfig から、認証情報とサーバーのアドレスを得る。」にした（本文と重なる並び 2 語、59 文字でいちばん長い誤りの 63 文字より短い） |
| Q660（#1059。22 問の外） | 範囲の外：解説の「2つ目の選択肢は誤りです」の 2 つ目（B）は正解。統括の判断でこの取り込みに足す | 解説を「Vue 2 はどのバージョンでも Composition API をサポートしないという選択肢は誤りです」と中身で指す形にした（解説だけ。#1059 は挑戦が無く、計画は replace） |

直した後に測り直した：5 語以上を写す詳細の設問は 0、(a) 0、M0-5 の正解がいちばん長い割合 25.4%・いちばん短い 10 問（変わらない）。計画は replace 22・skip 1・警告 (none)。使い捨ての写しでの `--apply`・119 の模擬・戻す SQL の確かめもやり直した。

## 解説の直し

### Q660（#1059 Frequently Asked Questions・推論。22 問の外）

- 直す前：…Composition API は Vue 2.7 に移植されているので、2つ目の選択肢は誤りです。…
- 直した後：…Composition API は Vue 2.7 に移植されているので、Vue 2 はどのバージョンでも Composition API をサポートしないという選択肢は誤りです。…
- 選択肢の並びは A `Vue 2 is recommended for new projects because it is more stable.`・B（正解）`A project that must still support IE11 may need to use Vue 2.`・C `Vue 2 does not support the Composition API in any version.`・D `Vue 3 has fewer features than Vue 2 because it removed many APIs.`

### Q669（#1062 Is Vue lightweight?・詳細）

- 直す前：…petite-vueは6kbで、約41kbのVueより小さいため最後の選択肢も誤りです。
- 直した後：…petite-vueは6kbで、約41kbのVueより小さいため、petite-vueより小さくなるという選択肢も誤りです。
- 最後（D）は正解 `It also needs its template compiler sent to the browser.` で、petite-vue の選択肢は A `It becomes smaller than petite-vue.`

## 一覧

「写しの語数」は、正解と本文の code 以外のブロックに共通する、連続した語の並びのうち最も長いものの語数（`findLongestSharedWordRun`。大文字小文字と記号は見ず、インラインコードは 1 語）。

| 設問 | 問題 | 写しの語数（前 → 後） | 後に本文と重なる最長の並び | 比（前 → 後） | 正解がいちばん長い（前 → 後） |
| --- | --- | --- | --- | --- | --- |
| Q649 | #117 | 10 → **2** | javascript code | 0.94 → 0.89 | いいえ → いいえ |
| Q240 | #119 | 6 → **2** | your own | 0.77 → 0.81 | いいえ → いいえ |
| Q360 | #141 | 7 → **1** | it | 0.87 → 0.91 | いいえ → いいえ |
| Q341 | #162 | 10 → **2** | which data | 1.00 → 0.96 | はい → いいえ |
| Q637 | #174 | 11 → **2** | the migration | 1.09 → 0.91 | はい → いいえ |
| Q633 | #189 | 6 → **3** | in the array | 0.91 → 0.96 | いいえ → いいえ |
| Q740 | #513 | 6 → **3** | vite uses the | 0.88 → 0.95 | いいえ → いいえ |
| Q802 | #984 | 6 → **2** | so that | 1.13 → 0.96 | はい → いいえ |
| Q755 | #1013 | 5 → **3** | which domain is | 1.09 → 0.90 | はい → いいえ |
| Q332 | #1061 | 9 → **3** | react and angular | 0.70 → 0.66 | いいえ → いいえ |
| Q669 | #1062 | 8 → **3** | to the browser | 0.88 → 0.95 | いいえ → いいえ |
| Q672 | #1065 | 9 → **3** | may need to | 1.06 → 0.97 | はい → いいえ |
| Q663 | #1099 | 10 → **4** | how fast the application | 1.02 → 0.93 | はい → いいえ |
| Q656 | #1131 | 8 → **2** | are invoked | 0.97 → 0.95 | いいえ → いいえ |
| Q617 | #1632 | 13 → **3** | server and sending | 1.01 → 0.97 | はい → いいえ |
| Q703 | #1871 | 9 → **1** | that | 1.10 → 0.88 | はい → いいえ |
| Q306 | #1927 | 9 → **2** | letters between | 1.11 → 0.93 | はい → いいえ |
| Q700 | #1931 | 6 → **2** | and the | 1.13 → 0.94 | はい → いいえ |
| Q696 | #1937 | 6 → **2** | the object | 1.18 → 0.95 | はい → いいえ |
| Q394 | #1974 | 7 → **3** | be assignable to | 0.95 → 0.92 | いいえ → いいえ |
| Q627 | #2013 | 8 → **3** | the compose specification | 1.00 → 0.89 | はい → いいえ |
| Q817 | #2072 | 7 → **2** | file or | 0.93 → 0.91 | いいえ → いいえ |

## 直した設問の一覧

相互レビューは、22 問をすべて読み、直した正解が本文と合うか（言い換えで意味が変わっていないか、誤りの選択肢と区別できるか、正解が 2 つにならないか）と、和訳が英文と合うかを見る。根拠のブロック（設問の根拠の引用を含む段落）は設問ごとに引いている。ほかの段落が要るときは、自分の DB の写しで本文を読む。「比」は正解の文字数 ÷ いちばん長い誤りの文字数。

### Q649（#117 Using React for a part of your existing page・2 問目）

- 設問：According to the passage, what might you need to do if writing `<div />` in your existing JS code causes a syntax error?
- 根拠のブロック（段落 7。直していない）：If your app is already split into files that use `import` statements, try to use the setup you already have. Check whether writing `<div />` in your JS code causes a syntax error. If it causes a syntax error, you might need to transform your JavaScript code with Babel, and enable the Babel React preset to use JSX.
- 直す前の正解（本文と 10 語が重なる：javascript code with babel and enable the babel react preset）：Transform the JavaScript code with Babel and enable the Babel React preset.
- 直す前の和訳：Babelで JavaScript コードを変換し、Babel の React preset を有効にする。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | Install a Vite integration for the backend framework before doing anything else. | 80 |
| **正解** | **Run the JavaScript code through Babel and turn on Babel's React preset.** | 71 |
| 誤り | Remove the existing setup and rebuild the whole app with Rails. | 63 |
| 誤り | Replace all `import` statements with a single JavaScript file. | 62 |

- 和訳（直したもの）：JavaScript のコードを Babel で処理し、Babel の React preset を有効にする。
- 本文と重なる最長の並び：2 語（javascript code）。比 0.94 → 0.89

### Q240（#119 Responding to events・2 問目）

- 設問：According to the passage, what names can you give to event handler props in your own components?
- 根拠のブロック（段落 10。直していない）：Built-in components like `<button>` only support built-in browser events like `onClick`. However, you can also create your own components, and give their event handler props any application-specific names that you like.
- 直す前の正解（本文と 6 語が重なる：application specific names that you like）：Application-specific names that you like
- 直す前の和訳：アプリケーションに合わせた好きな名前

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | Only the names of built-in browser events | 41 |
| **正解** | **Any names you choose to match your own app** | 42 |
| 誤り | The same names as the built-in `<button>` component | 51 |
| 誤り | Names that must start with `on` and end with `Click` | 52 |

- 和訳（直したもの）：自分のアプリに合わせて選んだ好きな名前
- 本文と重なる最長の並び：2 語（your own）。比 0.77 → 0.81

### Q360（#141 Your editor・2 問目）

- 設問：According to the passage, what is true of VS Code?
- 根拠のブロック（段落 2。直していない）：VS Code is one of the most popular editors in use today. It has a large marketplace of extensions and integrates well with popular services like GitHub. Most of the features listed below can be added to VS Code as extensions as well, making it highly configurable!
- 直す前の正解（本文と 7 語が重なる：it has a large marketplace of extensions）：It has a large marketplace of extensions.
- 直す前の和訳：拡張機能の大きなマーケットプレイスがある。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It is designed specifically for JavaScript. | 43 |
| 誤り | It has built-in support for JSX and TypeScript. | 47 |
| **正解** | **It offers a big store with many extensions.** | 43 |
| 誤り | It is included with most UNIX systems. | 38 |

- 和訳（直したもの）：多くの拡張機能がそろった大きなストアがある。
- 本文と重なる最長の並び：1 語（it）。比 0.87 → 0.91

### Q341（#162 Before you use context・2 問目）

- 設問：According to paragraph 3, what is one benefit of passing props?
- 根拠のブロック（段落 3。直していない）：Start by passing props. If your components are not trivial, it's not unusual to pass a dozen props down through a dozen components. It may feel like a slog, but it makes it very clear which components use which data! The person maintaining your code will be glad you've made the data flow explicit with props.
- 直す前の正解（本文と 10 語が重なる：it makes it very clear which components use which data）：It makes it very clear which components use which data.
- 直す前の和訳：どのコンポーネントがどのデータを使うかが非常に明確になる。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It removes the need to extract any components. | 46 |
| 誤り | It reduces the number of props every component needs. | 53 |
| 誤り | It prevents components from re-rendering unnecessarily. | 55 |
| **正解** | **It shows clearly which data each component relies on.** | 53 |

- 和訳（直したもの）：各コンポーネントがどのデータに頼っているかがはっきり分かる。
- 本文と重なる最長の並び：2 語（which data）。比 1.00 → 0.96

### Q637（#174 Why Incremental Adoption?・2 問目）

- 設問：According to paragraph 4, what is one benefit of fixing Rules of React violations as you expand compiler coverage?
- 根拠のブロック（段落 4。直していない）：Incremental adoption also makes it easier to address any Rules of React violations the compiler might find. Instead of fixing violations across your entire codebase at once, you can tackle them systematically as you expand compiler coverage. This keeps the migration manageable and reduces the risk of introducing bugs.
- 直す前の正解（本文と 11 語が重なる：keeps the migration manageable and reduces the risk of introducing bugs）：It keeps the migration manageable and reduces the risk of introducing bugs.
- 直す前の和訳：移行を扱いやすく保ち、バグを持ち込むリスクを減らせる。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It lets the compiler automatically fix every violation it finds. | 64 |
| 誤り | It removes the need to follow the Rules of React. | 49 |
| **正解** | **It makes the migration easier to manage and less prone to bugs.** | 63 |
| 誤り | It guarantees that the compiler will find no violations in your code. | 69 |

- 和訳（直したもの）：移行を管理しやすくし、バグを生みにくくする。
- 本文と重なる最長の並び：2 語（the migration）。比 1.09 → 0.91

### Q633（#189 Rules of keys・2 問目）

- 設問：According to the passage, what does React use as the key if you do not specify a `key`?
- 根拠のブロック（段落 5。直していない）：You might be tempted to use an item's index in the array as its key. In fact, that's what React will use if you don't specify a `key` at all. But the order in which you render items will change over time if an item is inserted, deleted, or if the array gets reordered. Index as a key often leads to subtle and confusing bugs.
- 直す前の正解（本文と 6 語が重なる：item's index in the array as）：It uses the item's index in the array as the key.
- 直す前の和訳：配列内での項目のインデックスをキーとして使う。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It generates a random number for each item as the key. | 54 |
| 誤り | It reports an error and refuses to render the list. | 51 |
| **正解** | **It falls back on the position of items in the array.** | 52 |
| 誤り | It creates a key from the data contained in each item. | 54 |

- 和訳（直したもの）：配列の中での項目の位置を代わりに使う。
- 本文と重なる最長の並び：3 語（in the array）。比 0.91 → 0.96

### Q740（#513 TypeScript Compiler Options・2 問目）

- 設問：According to the passage, what happens when an option is set in both the Vite config and `tsconfig.json`?
- 根拠のブロック（段落 2。直していない）：When the options are set in both the Vite config and the `tsconfig.json`, the value in the Vite config takes precedence.
- 直す前の正解（本文と 6 語が重なる：the value in the vite config）：The value in the Vite config is used.
- 直す前の和訳：Vite の設定の値が使われる。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | Vite reports an error and stops the build. | 42 |
| 誤り | The value in `tsconfig.json` is used. | 37 |
| **正解** | **Vite uses the value from its own config.** | 40 |
| 誤り | Vite combines both values into one. | 35 |

- 和訳（直したもの）：Vite は自身の設定の値を使う。
- 本文と重なる最長の並び：3 語（vite uses the）。比 0.88 → 0.95

### Q802（#984 Parallel Burgers・2 問目）

- 設問：According to the passage, why does the customer stay standing in front of the counter?
- 根拠のブロック（段落 8。直していない）：You wait, standing in front of the counter 🕙, so that no one else takes your burgers before you do, as there are no numbers for turns.
- 直す前の正解（本文と 6 語が重なる：so that no one else takes）：So that no one else takes his or her burgers, because there are no numbers for turns.
- 直す前の和訳：順番の番号がないので、他の誰かに自分のバーガーを取られないようにするため。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | So that he or she can talk with the cashier while the burgers are prepared. | 75 |
| 誤り | Because the kitchen is too far away to leave the counter. | 57 |
| 誤り | Because the cashier asks customers to stay at the counter. | 58 |
| **正解** | **So that nobody else grabs his or her burgers, as turns are not numbered.** | 72 |

- 和訳（直したもの）：順番に番号が付いていないので、ほかの人に自分のバーガーを取られないようにするため。
- 本文と重なる最長の並び：2 語（so that）。比 1.13 → 0.96

### Q755（#1013 About HTTPS・2 問目）

- 設問：According to the passage, why can a server by default have only one HTTPS certificate per IP address?
- 根拠のブロック（段落 16。直していない）：The HTTPS certificates "certify" a certain domain, but the protocol and encryption happen at the TCP level, before knowing which domain is being dealt with.
- 直す前の正解（本文と 5 語が重なる：happens at the tcp level）：The encryption happens at the TCP level, before the server knows which domain is being requested.
- 直す前の和訳：暗号化はTCPレベルで行われ、サーバーがどのドメインが要求されているかを知る前に実行される。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| **正解** | **Encryption is done over TCP, before the server learns which domain is requested.** | 80 |
| 誤り | The third party that issues certificates ties each certificate to exactly one IP address. | 89 |
| 誤り | The HTTP protocol does not allow a single server to host more than one application. | 83 |
| 誤り | Each certificate expires too quickly to be shared between several domains. | 74 |

- 和訳（直したもの）：暗号化はTCPの段階で、サーバーがどのドメインへの要求かを知る前に行われる。
- 本文と重なる最長の並び：3 語（which domain is）。比 1.09 → 0.90

### Q332（#1061 Is Vue reliable?・2 問目）

- 設問：According to paragraph 4, what is the result of the js-framework-benchmark?
- 根拠のブロック（段落 4。直していない）：In stress-testing scenarios, Vue outperforms React and Angular by a decent margin in the js-framework-benchmark. It also goes neck-and-neck against some of the fastest production-level non-Virtual-DOM frameworks in the benchmark.
- 直す前の正解（本文と 9 語が重なる：vue outperforms react and angular by a decent margin）：Vue outperforms React and Angular by a decent margin.
- 直す前の和訳：VueはReactとAngularをかなりの差で上回る。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | Vue performs best only in real-world page load tests. | 53 |
| 誤り | Vue is slower than the fastest non-Virtual-DOM frameworks by a large margin. | 76 |
| **正解** | **Vue is clearly faster than both React and Angular.** | 50 |
| 誤り | Vue, React and Angular all perform about equally. | 49 |

- 和訳（直したもの）：VueはReactとAngularのどちらよりも明らかに速い。
- 本文と重なる最長の並び：3 語（react and angular）。比 0.70 → 0.66

### Q669（#1062 Is Vue lightweight?・2 問目）

- 設問：According to the passage, what is true when Vue is used without a build tool?
- 根拠のブロック（段落 3。直していない）：When using Vue without a build tool, we not only lose tree-shaking, but also have to ship the template compiler to the browser. This bloats up the size to around 41kb. Therefore, if you are using Vue primarily for progressive enhancement without a build step, consider using petite-vue (only 6kb) instead.
- 直す前の正解（本文と 8 語が重なる：to ship the template compiler to the browser）：It has to ship the template compiler to the browser.
- 直す前の和訳：テンプレートコンパイラをブラウザに配布しなければならない。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It becomes smaller than petite-vue. | 35 |
| 誤り | It must include the `<Transition>` component in the bundle. | 59 |
| 誤り | It cannot use any optional features of the framework. | 53 |
| **正解** | **It also needs its template compiler sent to the browser.** | 56 |

- 和訳（直したもの）：テンプレートコンパイラもブラウザに送る必要がある。
- 本文と重なる最長の並び：3 語（to the browser）。比 0.88 → 0.95

### Q672（#1065 Releases・2 問目）

- 設問：According to the passage, why might Vue ship incompatible changes to TypeScript definitions between minor versions?
- 根拠のブロック（段落 8。直していない）：Sometimes TypeScript itself ships incompatible changes between minor versions, and we may have to adjust types to support newer versions of TypeScript.
- 直す前の正解（本文と 9 語が重なる：to adjust types to support newer versions of typescript）：They may need to adjust types to support newer versions of TypeScript.
- 直す前の和訳：新しいバージョンの TypeScript に対応するため、型を調整する必要が生じることがある。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | They plan to stop using semantic versioning for TypeScript users. | 65 |
| 誤り | They must follow a fixed release schedule that TypeScript sets. | 63 |
| **正解** | **They may need to rework types to suit newer TypeScript releases.** | 64 |
| 誤り | They want to remove TypeScript support from Vue in minor versions. | 66 |

- 和訳（直したもの）：新しいリリースの TypeScript に合わせて、型を直す必要が出ることがある。
- 本文と重なる最長の並び：3 語（may need to）。比 1.06 → 0.97

### Q663（#1099 Performance・2 問目）

- 設問：According to the passage, what does Update Performance refer to?
- 根拠のブロック（段落 4。直していない）：Update Performance: how fast the application updates in response to user input. For example, how fast a list updates when the user types in a search box, or how fast the page switches when the user clicks a navigation link in a Single-Page Application (SPA).
- 直す前の正解（本文と 10 語が重なる：how fast the application updates in response to user input）：How fast the application updates in response to user input
- 直す前の和訳：アプリケーションがユーザー入力に応じてどれだけ速く更新されるか

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | How fast the server responds to API requests | 44 |
| 誤り | How fast the application's code is compiled | 43 |
| 誤り | How fast the application is downloaded on the first visit | 57 |
| **正解** | **How fast the application reacts to what the user does** | 53 |

- 和訳（直したもの）：ユーザーの操作に対してアプリケーションがどれだけ速く反応するか
- 本文と重なる最長の並び：4 語（how fast the application）。比 1.02 → 0.93

### Q656（#1131 Comparison with React Hooks・2 問目）

- 設問：According to the passage, how are React Hooks invoked?
- 根拠のブロック（段落 2。直していない）：React Hooks are invoked repeatedly every time a component updates. This creates a number of caveats that can confuse even seasoned React developers. It also leads to performance optimization issues that can severely affect development experience. Here are some examples:
- 直す前の正解（本文と 8 語が重なる：are invoked repeatedly every time a component updates）：They are invoked repeatedly every time a component updates.
- 直す前の和訳：コンポーネントが更新されるたびに繰り返し呼び出される。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | They are invoked only when the developer calls them manually. | 61 |
| 誤り | They are invoked only when a dependencies array is empty. | 57 |
| 誤り | They are invoked only once when the component is created. | 57 |
| **正解** | **They are invoked again each time the component is updated.** | 58 |

- 和訳（直したもの）：コンポーネントが更新されるたびに、また呼び出される。
- 本文と重なる最長の並び：2 語（are invoked）。比 0.97 → 0.95

### Q617（#1632 Background Tasks・2 問目）

- 設問：According to the passage, why can an email notification be sent in the background?
- 根拠のブロック（段落 5。直していない）：As connecting to an email server and sending an email tends to be "slow" (several seconds), you can return the response right away and send the email notification in the background.
- 直す前の正解（本文と 13 語が重なる：connecting to an email server and sending an email tends to be slow）：Because connecting to an email server and sending an email tends to be slow
- 直す前の和訳：メールサーバーへの接続とメール送信は遅くなりがちだから

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | Because the client needs to wait for the email to be delivered | 62 |
| 誤り | Because email notifications must always be sent before the action finishes | 74 |
| **正解** | **Because reaching a mail server and sending a message often takes seconds** | 72 |
| 誤り | Because background tasks cannot be used for file processing | 59 |

- 和訳（直したもの）：メールサーバーに接続してメールを送るには、数秒かかることが多いから
- 本文と重なる最長の並び：3 語（server and sending）。比 1.01 → 0.97

### Q703（#1871 Secrets・2 問目）

- 設問：According to the passage, what can a user who is authorized to create a Pod in a namespace do?
- 根拠のブロック（段落 4。直していない）：Kubernetes Secrets are, by default, stored unencrypted in the API server's underlying data store (etcd). Anyone with API access can retrieve or modify a Secret, and so can anyone with access to etcd. Additionally, anyone who is authorized to create a Pod in a namespace can use that access to read any Secret in that namespace; this includes indirect access such as the ability to create a Deployment.
- 直す前の正解（本文と 9 語が重なる：can use that access to read any secret in）：It can use that access to read any Secret in the same namespace.
- 直す前の和訳：そのアクセス権を使って、同じ namespace 内のあらゆる Secret を読み取れる。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It can modify only the Secrets that it has created itself. | 58 |
| **正解** | **It can read all Secrets within that same namespace.** | 51 |
| 誤り | It can read Secrets in every namespace in the cluster. | 54 |
| 誤り | It can read Secrets only in the Pod it created. | 47 |

- 和訳（直したもの）：同じ namespace 内のすべての Secret を読み取れる。
- 本文と重なる最長の並び：1 語（that）。比 1.10 → 0.88

### Q306（#1927 Why you need Kubernetes and what it can do・2 問目）

- 設問：According to the passage, how did the abbreviation "K8s" come about?
- 根拠のブロック（段落 2。直していない）：The name Kubernetes originates from Greek, meaning helmsman or pilot. K8s as an abbreviation results from counting the eight letters between the "K" and the "s". Google open sourced the Kubernetes project in 2014. Kubernetes combines over 15 years of Google's experience running production workloads at scale with best-of-breed ideas and practices from the community.
- 直す前の正解（本文と 9 語が重なる：the eight letters between the k and the s）：It comes from the eight letters between the "K" and the "s".
- 直す前の和訳：「K」と「s」の間にある8文字を数えたことに由来する。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It is the Greek word for a container. | 37 |
| 誤り | It stands for "Kubernetes 8 services". | 38 |
| 誤り | It was chosen by Google in 2014 as a new product name. | 54 |
| **正解** | **It uses the number of letters between "K" and "s".** | 50 |

- 和訳（直したもの）：「K」と「s」の間にある文字の数を使っている。
- 本文と重なる最長の並び：2 語（letters between）。比 1.11 → 0.93

### Q700（#1931 Role of kubectl・2 問目）

- 設問：According to the passage, what does `kubectl` do when it runs from outside a cluster?
- 根拠のブロック（段落 3。直していない）：The `kubectl` tool connects to the API server and authenticates using the cluster, user, and context defined in your kubeconfig file. When you run `kubectl` from outside a cluster, it uses the kubeconfig file to find the API server address and credentials. When `kubectl` runs inside a Pod (for example, in a CI/CD pipeline), it can use in-cluster authentication based on the ServiceAccount token mounted in the Pod.
- 直す前の正解（本文と 6 語が重なる：the api server address and credentials）：It finds the API server address and credentials in the kubeconfig file.
- 直す前の和訳：kubeconfig ファイルから API サーバーのアドレスと認証情報を見つける。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It always uses the ServiceAccount token mounted in a Pod. | 57 |
| 誤り | It sends requests directly to etcd without the API server. | 58 |
| 誤り | It asks the user to enter the cluster address for each command. | 63 |
| **正解** | **It gets credentials and the server address from kubeconfig.** | 59 |

- 和訳（直したもの）：kubeconfig から、認証情報とサーバーのアドレスを得る。
- 本文と重なる最長の並び：2 語（and the）。比 1.13 → 0.94

### Q696（#1937 Understanding Kubernetes objects・2 問目）

- 設問：According to the passage, what happens after you create a Kubernetes object?
- 根拠のブロック（段落 6。直していない）：A Kubernetes object is a "record of intent"--once you create the object, the Kubernetes system will constantly work to ensure that the object exists. By creating an object, you're effectively telling the Kubernetes system what you want your cluster's workload to look like; this is your cluster's desired state.
- 直す前の正解（本文と 6 語が重なる：to ensure that the object exists）：The Kubernetes system constantly works to ensure that the object exists.
- 直す前の和訳：Kubernetesシステムは、そのオブジェクトが存在することを保証するために絶えず動作する。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | The object is deleted automatically after one hour. | 51 |
| **正解** | **The system keeps working to make sure the object is there.** | 58 |
| 誤り | The cluster ignores the object until you update its `status`. | 61 |
| 誤り | The object is stored only in the `kubectl` tool. | 48 |

- 和訳（直したもの）：Kubernetesのシステムが、そのオブジェクトが存在するよう動き続ける。
- 本文と重なる最長の並び：2 語（the object）。比 1.18 → 0.95

### Q394（#1974 Understanding Errors・2 問目）

- 設問：According to the passage, what does it mean that assignability is a "directional relationship"?
- 根拠のブロック（段落 5。直していない）：Informally, if you see `T is not assignable to S`, you can think of that as TypeScript saying "`T` and `S` are not compatible". However, note that this is a directional relationship: `S` being assignable to `T` does not imply that `T` is assignable to `S`.
- 直す前の正解（本文と 7 語が重なる：`s` being assignable to `t` does not）：`S` being assignable to `T` does not mean that `T` is assignable to `S`.
- 直す前の和訳：`S` が `T` に代入可能であっても、`T` が `S` に代入可能であるとは限らない。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | A type can only be assigned to types that are declared after it in the file. | 76 |
| 誤り | Assignability is checked only when a value is assigned with `=`. | 64 |
| **正解** | **If `S` can be assigned to `T`, `T` may still not be assignable to `S`.** | 70 |
| 誤り | `T` and `S` must be assignable to each other for an assignment to be valid. | 75 |

- 和訳（直したもの）：`S` が `T` に代入できても、`T` が `S` に代入できるとは限らない。
- 本文と重なる最長の並び：3 語（be assignable to）。比 0.95 → 0.92

### Q627（#2013 Introduction・2 問目）

- 設問：How does Compose v2 handle the `version` element in a `compose.yaml` file?
- 根拠のブロック（段落 7。直していない）：Compose v2, announced in 2020, is written in Go and is invoked with `docker compose`. Unlike v1, Compose v2 ignores the `version` top-level element in the `compose.yaml` file and relies entirely on the Compose Specification to interpret the file.
- 直す前の正解（本文と 8 語が重なる：on the compose specification to interpret the file）：It depends on the Compose Specification to interpret the file.
- 直す前の和訳：ファイルを解釈するためにCompose Specificationに依存する。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | It converts the file to the v1 format before reading it. | 56 |
| **正解** | **It reads the file using only the Compose Specification.** | 55 |
| 誤り | It uses the value of `version` to choose between file formats. | 62 |
| 誤り | It requires the `version` value to be `3.8` or higher. | 54 |

- 和訳（直したもの）：Compose Specificationだけに基づいてファイルを解釈する。
- 本文と重なる最長の並び：3 語（the compose specification）。比 1.00 → 0.89

### Q817（#2072 When to use bind mounts・1 問目）

- 設問：According to the passage, what happens when you use a bind mount?
- 根拠のブロック（段落 1。直していない）：When you use a bind mount, a file or directory on the host machine is mounted from the host into a container. By contrast, when you use a volume, a new directory is created within Docker's storage directory on the host machine. Docker creates and maintains this storage location, but containers access it directly using standard filesystem operations.
- 直す前の正解（本文と 7 語が重なる：a file or directory on the host）：A file or directory on the host is mounted into the container.
- 直す前の和訳：ホスト上のファイルまたはディレクトリがコンテナにマウントされる。

| | 選択肢（直した後） | 文字数 |
| --- | --- | --- |
| 誤り | Docker deletes the directory when the container stops. | 54 |
| 誤り | Docker creates a new directory in its own storage area on the host. | 67 |
| 誤り | Containers cannot access the storage location directly. | 55 |
| **正解** | **A host file or folder is made available inside the container.** | 61 |

- 和訳（直したもの）：ホストのファイルやフォルダーが、コンテナの中で使えるようになる。
- 本文と重なる最長の並び：2 語（file or）。比 0.93 → 0.91

