# M9-R1b (d) 公開中の設問の、正解がいちばん長い偏りを直す

公開中の 97 件（M0-5 の 48 件・M9-R1 の 49 件）の設問のうち、正解が長さで目立つもの（`isCorrectChoiceConspicuouslyLong`。語義以外で、正解がほかのどの選択肢よりも 2 割以上長い）を直し、あわせて M0-5・M9-R1 のまとまりごとに、語義以外で正解がいちばん長い設問の割合を 4 割以下にした。直したのは自分の DB（`tech-english_dev_e84`。2026-12-31 13:00 のオーナーの `tech-english_dev` の写し。M9-R1a の (3) の取り込みの後）だけで、オーナーの DB には何も書いていない（計画も流していない）。

## 結果

| まとまり | 語義以外の設問 | 正解がいちばん長い（同じ長さの最長を含む） | (a) に当たる | 正解がいちばん短い（同じ長さを含む） | 選択肢の平均の文字数 |
| --- | --- | --- | --- | --- | --- |
| M0-5 | 118 | 85（72.0%）→ **42（35.6%）** | 43 → **0** | 9（7.6%）→ 12（10.2%） | 66.0 → 63.6 |
| M9-R1 | 117 | 100（85.5%）→ **46（39.3%）** | 41 → **0** | 8（6.8%）→ 15（12.8%） | 70.7 → 67.9 |

- 直したのは **97 問（64 件）**：(a) に当たる 84 問（M0-5 43・M9-R1 41）と、M9-R1 の (a) に当たらない設問のうち、正解といちばん長い誤りの比が大きい 13 問（比 1.19〜1.17）
- 直した 97 問はどれも、正解がいちばん長くない（いちばん長い誤りより短い）形にした。M0-5 は (a) の 43 問だけで 4 割を切る
- 正解がいちばん短い設問は 2 つのまとまりで 17 → 27 問に増えたが、どちらも 13% 以下で、長さで当てられない約 25% より少ない（「いちばん短いものが正解」は手がかりにならない）
- 選択肢は短くなった（直した選択肢の最長は 16 語）。1 問 40 秒の制限時間には響かない
- 正解の位置（`correct_choice_index` カラム）と選択肢の並びは変えていない。設問文・根拠・用語集も変えていない

## 直し方

- 先に正解の余分な語（条件・言い換えの重ね・二つ目の要素）を削り、正解がいちばん長い誤りより短くなるようにした（**81 問**）。削っても正解が 1 つに決まり、本文と合うことを 1 問ずつ本文で確かめた
- 削ると正解がほかの 3 つよりずっと短くなる設問は、正解を少し削ったうえで、誤りを 1 つだけ伸ばした（**15 問**。M0-5 10・M9-R1 5）。足したのは本文の中の事実か、本文が触れない飾り（「on a page」「side by side」など）で、誤りの核（本文と食い違う点）は変えていないので、正解は 2 つにならない
- 直した選択肢は 1 文で、どれも 16 語以下（生成のプロンプトの目安の約 15 語）
- `choices_ja` カラムは、直した選択肢をすべて訳し直した。英語の前後の空白は、同じ設問の直さなかった和訳の書き方に揃えた。Q596 は、誤りの和訳に英語が残っていた（「サーバーサイドのtechnology」）ので、あわせて訳した
- `explanation_ja` カラム（解説）は直していない。97 問の解説で「」の引用と英語を探し、直した選択肢の文を引いている解説が無いことと、解説が言う正解の中身が削った後の正解と食い違わないことを確かめた
- 詳細の設問で、直す前の正解が本文の 5 語以上の並びを写していた 8 問（Q322〈9 語〉・Q315・Q318・Q414〈6 語〉・Q343・Q351・Q352・Q377〈5 語〉）は、直した後はどれも 4 語以下になった（M4-8 の写しの検査〈`findLongestSharedWordRun`〉で測った）
- 直した後の 97 問の選択肢の和訳に、英語の地の文の残り（`findUntranslatedEnglish`）は無い。公開中の 323 問で (a) に当たるものは 0（`isCorrectChoiceConspicuouslyLong` で測った）

## 決めたこと（推奨で決めた）

- **M9-R1 で足す 13 問は、比の大きい順に取り、比が同じ 1.167 の 6 問は設問の id の小さい順（431・473・527・537）に取った**。比の大きいものほど長さで当てやすいため
- **直した 97 問はすべて、正解がいちばん長くない形にした**。(a) に当たる設問を 2 割の境の下に収めるだけでは、正解がいちばん長いままで 4 割を切れないため。直さなかった設問のうち正解がいちばん長いものは残している（M0-5 42 問・M9-R1 46 問）ので、「いちばん長いものは正解でない」という逆の手がかりにはならない
- **解説は直さない**。上の「直し方」のとおり、直した選択肢の文を引く解説が無かったため

## 取り込み（統括がする）

- ファイル：同じフォルダの `m9-r1b-choice-length-fix.json`（7 ソース・64 件）
- 書き出し：`DATABASE_URL=…/tech-english_dev_e84 pnpm export:passages --out=<ファイル> --passage-ids=116,117,119,149,174,186,189,219,503,513,520,548,968,983,984,988,990,993,994,998,1013,1025,1048,1051,1059,1060,1062,1065,1099,1101,1103,1127,1131,1137,1157,1166,1658,1704,1710,1716,1736,1754,1757,1783,1869,1871,1899,1912,1930,1931,1937,1942,1955,1966,1967,1990,1995,2001,2011,2016,2037,2072,2078,2081`
- 計画（`--apply` なし）：自分の DB `tech-english_dev_e84_plan`（直す前の e84 の写し。13:00 のオーナーの DB と同じ）に `--target=postgres@localhost:5433/tech-english_dev_e84_plan` を付けて流し、**replace 63、skip 1（119。挑戦あり）、insert 0、unchanged 0**、ソースはすべて unchanged、新しいタグなし、正解が長さで目立つ設問の警告は **(none)**。13:00 のオーナーの DB で挑戦がある問題は、64 件のうち 119 だけ（3 件）
- 確かめ：使い捨ての写し `tech-english_dev_e84_apply`（`e84_plan` の写し）に `--apply` で入れ、64 件のうち 119 を除く 63 件の設問が e84 と同じになり、公開中が 97 件のまま変わらないことを確かめた（相互レビューの直しの後にもやり直した）
- **`published_at` カラム**：置き換えた 63 件と、admin で公開し直す 119 は、公開日時が取り込み・公開し直しの時刻になり、新着順の一覧の先頭に並ぶ（M9-R1a の 11 件と同じ）。戻すときは、119 を admin で直した後に、同じフォルダの `m9-r1b-choice-length-restore-published-at.sql`（64 件を 13:00 の値に戻す。`id` と `content_hash` カラムと公開中で絞る。admin の設問の編集は `content_hash` カラムを変えない）を流す。e84_apply で 119 の公開日時を今の時刻にしてから流して、公開中の 97 件の `published_at` カラムが取り込みの前と同じになることを確かめた。戻すかは統括が決める
- 本番へは、デプロイの後に M0-5a の手順でオーナーの DB から書き出し直して入れる

## 119 を admin で直す手順（オーナーの DB）

119 は挑戦があるので計画で skip になる。公開中の問題は編集できないので、M9-R1a の 119 と同じく、公開をやめて直してから公開し直す（設問の数・id・正解の位置は変えないので、挑戦があっても保存できる）。

1. 119 の公開をやめる（下書きに戻す）
2. 設問を直す（直す選択肢だけ。番号は admin の並びの 1〜4）

   | 設問 | 選択肢 | 英文 | 和訳 |
   | --- | --- | --- | --- |
   | Q1（要旨） | 2（正解） | `It introduces event handling and state in React components.` | `React のコンポーネントでのイベントの扱いと state を紹介している。` |
   | Q4（目的） | 3（正解） | `Components need to remember information between interactions.` | `コンポーネントは、やり取りの間も情報を覚えておく必要がある。` |
   | Q4（目的） | 4（誤り） | `Components cannot change what is shown on the screen after an interaction.` | `コンポーネントは、やり取りの後に画面に表示される内容を変えられない。` |

3. 保存して公開する
4. admin で公開し直すと `published_at` カラムが今の時刻になる。公開し直す前の値（12-31 13:00 の写しと同じ）は `2026-10-15 04:55:15.545` で、戻すときは上の SQL（119 の行を含む）を流す

## 相互レビューでの直し

相互レビュー（M0-5 と M9-R1 を 2 人で分けて全問を読んだ）は must 0 で、正解が 2 つになる設問や本文と合わない正解は無かった。指摘（imo 3・nit 6）はすべて直した。直した文は一覧に入っている。

| 設問 | 指摘 | 直したこと |
| --- | --- | --- |
| Q384（#1871） | imo：正解だけ「It is an object that」の形でなく、いちばん短くもある | 正解を `It is an object for sensitive data, …` にし、誤りと同じ「It is an object」で始める（比 0.87。いちばん短いままだが、誤りとの差は 7 文字） |
| Q615（#984） | imo：正解の「there」がバーガー店を指すと読め、正解だけ銀行を主語にしていない | 正解を `Bank customers must wait a long time, like in the parallel burger store.` にした（比 0.88） |
| Q455（#990） | imo：正解だけ命令文になった | 正解を `Benchmark results need careful reading, …` の平叙文にした（比 0.93） |
| Q352（#1966） | nit：正解だけ「JavaScript」で始まらない | 正解を `JavaScript programs grew more complex, …` にした（比 0.79。いちばん短くもなくなった） |
| Q596（#117） | nit：正解だけ「Its engineers」で始まらない | 正解を `Its engineers mostly added React to parts of existing pages, not whole pages.` にした（比 0.97） |
| Q577（#548） | nit：英文から traditional を削り、和訳の「従来の」と食い違う | 正解を `… how it differs from older bundlers` にした（比 0.99。和訳はそのまま） |
| Q473（#1025） | nit：正解だけ「It is」の形から外れた | 正解を `It is kept unchanged instead of being replaced.` にした（比 0.98） |
| Q483（#1754） | nit：「help it survive failures」の it が指すものが選択肢に無い | 正解を `Extra copies can raise performance and fault tolerance.` にした（比 0.83。和訳はそのまま） |
| 119 の公開日時 | nit：公開日時を戻す SQL に 119 が無い | 戻す SQL に 119 の行（`2026-10-15 04:55:15.545`）を足した |

直した後に測り直した：(a) に当たる公開中の設問は 0、正解がいちばん長い割合は M0-5 35.6%・M9-R1 39.3%（変わらない）、正解がいちばん短い設問は M0-5 で 13 → 12（Q352）。詳細の 3 問（Q352・Q473・Q483）の正解は、本文と同じ並びが 2 語以下。直した和訳に英語の地の文の残りは無い。計画は直す前と同じ（replace 63・skip 1・警告なし）。

## 直した設問の一覧

相互レビューは、直した 97 問をすべて読み、直した選択肢が本文と合うか（正解が正しいままか、伸ばした誤りが本文から退けられるか、正解が 2 つにならないか）を見る。設問ごとの根拠の引用で足りないときは、自分の DB の写しで本文を読む。「比」は正解の文字数 ÷ いちばん長い誤りの文字数（1.20 以上が (a)、1.00 以上が「正解がいちばん長い」）。

### M0-5（43 問・31 件）

#### #116 Using React for an entire subroute of your existing website

**Q272**（1 問目・要旨・(a)）比 1.22 → 0.87。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：Configure your server or a proxy so that all requests under `/some-app/` are handled by your React app.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Rewrite the whole existing website in React and remove the other server technology | 82 |  |
| 誤り | Install Node.js on the production server and replace the existing routes with it | 80 |  |
| 正解 | Use a React-based framework to handle only the routes under `/some-app` | 71 | Use a React-based framework with a base path of `/some-app` and route requests under that path to it（100） |
| 誤り | Add React to each existing page using a simple HTML page and script tags | 72 |  |

- 和訳（直したもの）：正解「React ベースのフレームワークで `/some-app` 以下のルートだけを扱う」

**Q273**（2 問目・詳細・(a)）比 1.22 → 0.85。正解を削った

- 設問：According to the passage, why does the author recommend using a React-based framework for this setup?
- 根拠の引用（直していない）：This ensures the React part of your app can benefit from the best practices baked into those frameworks.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Because the framework only works when JavaScript runs on the server | 67 |  |
| 誤り | Because the framework automatically converts the Rails parts of the app into React | 82 |  |
| 正解 | Because the React part can use best practices built into the framework | 70 | Because the framework's best practices are built in, the React part of the app can benefit from them（100） |
| 誤り | Because the framework removes the need for any server or proxy configuration | 76 |  |

- 和訳（直したもの）：正解「フレームワークに組み込まれたベストプラクティスを React 部分で使えるから」

#### #117 Using React for a part of your existing page

**Q596**（4 問目・推論・(a)）比 1.27 → 0.97。正解を削った。誤りの 1 つの和訳に残っていた英語（technology）を訳した

- 設問：What can be inferred about how React was used at Meta for many years?
- 根拠の引用（直していない）：it's how most React usage looked at Meta for many years!

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Its engineers replaced Backbone with React in every existing page. | 66 |  |
| 誤り | Its engineers used React only for brand-new applications built from scratch. | 76 |  |
| 誤り | Its engineers avoided using React together with server technologies like Rails. | 79 |  |
| 正解 | Its engineers mostly added React to parts of existing pages, not whole pages. | 77 | Many of its pages added React to parts of existing pages instead of being built entirely with React.（100） |

- 和訳（直したもの）：誤り「エンジニアは、Railsのようなサーバーの技術とReactを組み合わせて使うことを避けていた。」、正解「エンジニアは主に、ページ全体ではなく既存ページの一部にReactを追加していた。」

#### #119 Responding to events

**Q239**（1 問目・要旨・(a)）比 1.48 → 0.91。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：In this chapter, you'll learn how to write components that handle interactions, update their state, and display different output over time.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It explains how to install React and set up a new project. | 58 |  |
| 正解 | It introduces event handling and state in React components. | 59 | It introduces how React components handle user events and use state to change what is displayed.（96） |
| 誤り | It compares built-in browser events with custom events in detail. | 65 |  |
| 誤り | It describes how to style an image gallery with CSS. | 52 |  |

- 和訳（直したもの）：正解「React のコンポーネントでのイベントの扱いと state を紹介している。」

**Q242**（4 問目・目的・(a)）比 1.83 → 0.82。正解を削り、誤りを 1 つ伸ばした

- 設問：Why does the author give examples like the input value, the current image, and the shopping cart in paragraph 11?
- 根拠の引用（直していない）：Components need to "remember" things: the current input value, the current image, the shopping cart.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Event handlers are not able to respond to clicks. | 49 |  |
| 誤り | Every component must have a shopping cart. | 42 |  |
| 正解 | Components need to remember information between interactions. | 61 | Components need a way to keep information, such as the current input value, between interactions.（97） |
| 誤り | Components cannot change what is shown on the screen after an interaction. | 74 | Components cannot change what is shown on the screen.（53） |

- 和訳（直したもの）：正解「コンポーネントは、やり取りの間も情報を覚えておく必要がある。」、誤り「コンポーネントは、やり取りの後に画面に表示される内容を変えられない。」

#### #174 Why Incremental Adoption?

**Q407**（1 問目・要旨・(a)）比 1.24 → 0.96。正解を削った

- 設問：What is the main idea of this passage?
- 根拠の引用（直していない）：Incremental adoption gives you control over the rollout process, letting you test the compiler on small parts of your app before expanding to the rest.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It lets you try the compiler on parts of your app and expand gradually. | 71 | It lets you try the compiler on small parts of your app first and expand coverage gradually.（92） |
| 誤り | It allows you to adopt the compiler without needing to test your app. | 69 |  |
| 誤り | It makes the compiler optimize your code faster than a full rollout would. | 74 |  |
| 誤り | It lets you avoid fixing any Rules of React violations in your codebase. | 72 |  |

- 和訳（直したもの）：正解「コンパイラをアプリの一部で試し、徐々に広げられる。」

#### #186 Step 1: Trigger a render

**Q597**（1 問目・要旨・(a)）比 1.34 → 0.94。正解を削り、誤りを 1 つ伸ばした

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：There are two reasons for a component to render:

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It describes how React commits changes to the DOM after rendering a component. | 78 | It describes how React commits changes to the DOM after rendering.（66） |
| 誤り | It shows how to write a `set` function for every kind of component. | 67 |  |
| 誤り | It compares the performance of the initial render and re-renders. | 65 |  |
| 正解 | It explains the first step of the rendering process: triggering a render. | 73 | It explains the first step of how React displays components, which is triggering a render.（90） |

- 和訳（直したもの）：誤り「コンポーネントをレンダーした後に React が変更を DOM にコミットする方法を説明している。」、正解「レンダーの過程の最初のステップである、レンダーのトリガーについて説明している。」

**Q598**（2 問目・詳細・(a)）比 1.51 → 0.90。正解を削った

- 設問：According to the passage, besides the initial render, when does a component render?
- 根拠の引用（直していない）：The component's (or one of its ancestors') state has been updated.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | The DOM node for the component is deleted. | 42 |  |
| 正解 | Its state or an ancestor's state is updated. | 44 | The component's own state or the state of one of its ancestors is updated.（74） |
| 誤り | The user moves the mouse over the component. | 44 |  |
| 誤り | The component's props are changed by the browser. | 49 |  |

- 和訳（直したもの）：正解「そのコンポーネントか祖先の state が更新される。」

#### #189 Rules of keys

**Q330**（4 問目・目的・(a)）比 1.47 → 0.93。正解を削り、誤りを 1 つ伸ばした

- 設問：Why does the author ask the reader to imagine files on a desktop without names?
- 根拠の引用（直していない）：Imagine that files on your desktop didn't have names.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To recommend naming each key after the matching file in your project | 68 | To recommend naming each key after a file in the project（56） |
| 誤り | To show that desktop applications render lists faster than React | 64 |  |
| 正解 | To show why referring to items by position alone gets confusing | 63 | To illustrate how identifying items only by their position becomes confusing when items change（94） |
| 誤り | To explain how React stores desktop files inside the browser | 60 |  |

- 和訳（直したもの）：誤り「各キーを、プロジェクト内の対応するファイルにちなんで名付けることを勧めるため」、正解「項目を位置だけで呼ぶと混乱する理由を示すため」

#### #503 Building for Production

**Q413**（1 問目・要旨・(a)）比 1.30 → 0.91。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：When it is time to deploy your app for production, simply run the `vite build` command.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It compares Vite with other bundlers in terms of build speed. | 61 |  |
| 誤り | It explains how to set up a development server with hot reloading. | 66 |  |
| 正解 | It explains production builds and the browsers they support. | 60 | It explains how to build an app for production and which browsers the result supports.（86） |
| 誤り | It describes how to write native ESM code for old browsers. | 59 |  |

- 和訳（直したもの）：正解「本番ビルドと、それがサポートするブラウザを説明している。」

**Q414**（2 問目・詳細・(a)）比 1.47 → 0.96。正解を削り、誤りを 1 つ伸ばした

- 設問：According to the passage, what happens if a target lower than the default is set with `build.target`?
- 根拠の引用（直していない）：If a lower target is set, Vite will still require these minimum browser support ranges as it relies on native ESM dynamic import, and `import.meta`:

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Vite shows an error and stops the build. | 40 |  |
| 誤り | Vite ignores the lower setting and uses the default browser support range instead. | 82 | Vite ignores the setting and uses the default browser support range.（68） |
| 誤り | Vite automatically generates polyfills for the lower target. | 60 |  |
| 正解 | Vite still requires browsers that support `import.meta` and ESM dynamic import. | 79 | Vite requires the minimum browser versions that support native ESM dynamic import and `import.meta`.（100） |

- 和訳（直したもの）：誤り「Vite はその低い設定を無視し、代わりにデフォルトのブラウザサポート範囲を使う。」、正解「Vite は、`import.meta` と ESM の動的 import に対応したブラウザを引き続き要求する。」

#### #513 TypeScript Compiler Options

**Q603**（1 問目・要旨・(a)）比 1.31 → 0.88。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：Some configuration fields under `compilerOptions` in `tsconfig.json` require special attention.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | How to migrate an existing TypeScript project from `tsc` to Vite | 64 |  |
| 誤り | Why type checking should always be disabled in Vite projects | 60 |  |
| 誤り | How to write a custom plugin for the Oxc Transformer | 52 |  |
| 正解 | How Vite handles the compiler options in `tsconfig.json` | 56 | How Vite uses certain `tsconfig.json` compiler options and which ones need attention（84） |

- 和訳（直したもの）：正解「Vite が `tsconfig.json` のコンパイラオプションをどう扱うか」

#### #520 Getting Started

**Q314**（1 問目・要旨・(a)）比 1.31 → 0.91。正解を削った

- 設問：What is the main purpose of the Overview section?
- 根拠の引用（直していない）：is a build tool that aims to provide a faster and leaner development experience for modern web projects

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It is a package manager that installs and updates the dependencies of web projects. | 83 |  |
| 正解 | It is a build tool with a dev server and a build command for faster development. | 80 | It is a build tool that offers a faster and leaner development experience through a dev server and a build command.（115） |
| 誤り | It is a JavaScript framework that replaces native ES modules with its own module system. | 88 |  |
| 誤り | It is a testing tool that checks whether web projects work in modern browsers. | 78 |  |

- 和訳（直したもの）：正解「より速く開発するための、開発サーバーとビルドコマンドを持つビルドツールである。」

**Q315**（2 問目・詳細・(a)）比 1.28 → 0.88。正解を削った

- 設問：According to the passage, which browsers does Vite target by default for production builds?
- 根拠の引用（直していない）：For this major, that corresponds to browser versions released around mid-2023.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It targets Baseline Widely Available browsers from around mid-2023. | 67 | It targets browser versions released around mid-2023, corresponding to Baseline Widely Available.（97） |
| 誤り | It targets legacy browsers by default through @vitejs/plugin-legacy. | 68 |  |
| 誤り | It targets `esnext` so that no syntax lowering is done. | 55 |  |
| 誤り | It targets only the latest browser versions, using Baseline Newly Available. | 76 |  |

- 和訳（直したもの）：正解「2023年半ば頃の、Baseline Widely Availableのブラウザを対象とする。」

#### #983 Concurrency and Burgers

**Q611**（5 問目・目的・(a)）比 1.25 → 0.92。正解を削った

- 設問：Why does the author write "Imagine you are the computer / program" in paragraph 15?
- 根拠の引用（直していない）：Imagine you are the computer / program

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To introduce a new tool for ordering food with a program | 56 |  |
| 正解 | To link the story's actions to how a program handles tasks | 58 | To help readers connect the actions in the story to how a program handles tasks（79） |
| 誤り | To explain how to build a fast food restaurant application | 58 |  |
| 誤り | To show that programs cannot do anything while they are waiting | 63 |  |

- 和訳（直したもの）：正解「話の中の行動を、プログラムがタスクを処理する方法と結びつけるため」

#### #984 Parallel Burgers

**Q612**（1 問目・要旨・(a)）比 1.31 → 0.98。正解を削った

- 設問：What is the main point of the "Parallel Burgers" story?
- 根拠の引用（直していない）：But still, the final experience is not the best. 😞

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It shows how to design a fast food restaurant with the most efficient number of cashiers. | 89 |  |
| 誤り | It shows that parallel processing always finishes tasks faster than concurrent processing. | 90 |  |
| 誤り | It shows that waiting in a line is better than waiting at a table. | 66 |  |
| 正解 | It shows that more processors do not mean a better experience if you wait synchronously. | 88 | It shows that having more processors does not necessarily make the experience better when you must wait synchronously.（118） |

- 和訳（直したもの）：正解「同期的に待つなら、プロセッサが多くても良い体験になるとは限らないことを示している。」

**Q615**（4 問目・推論・(a)）比 1.52 → 0.88。正解を削り、誤りを 1 つ伸ばした

- 設問：What can be inferred about the bank example?
- 根拠の引用（直していない）：And you have to wait 🕙 in the line for a long time or you lose your turn.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Banks always handle customers faster than fast food restaurants. | 64 |  |
| 誤り | Modern banks have fewer cashiers than before and more customers. | 64 |  |
| 誤り | Customers at banks can freely leave the line and return without losing their turn. | 82 | Customers at banks can freely leave the line without losing their turn.（71） |
| 正解 | Bank customers must wait a long time, like in the parallel burger store. | 72 | Banks of that kind also make customers wait for a long time while each cashier handles one client at a time.（108） |

- 和訳（直したもの）：誤り「銀行の客は、順番を失わずに自由に列を離れて戻ってこられる。」、正解「並列のバーガー店と同じように、銀行の客も長い時間待たなければならない。」

#### #988 Other forms of asynchronous code

**Q411**（2 問目・詳細・(a)）比 1.35 → 0.82。正解を削った

- 設問：According to the passage, what is a coroutine?
- 根拠の引用（直していない）：Coroutine is just the very fancy term for the thing returned by an `async def` function.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | A special kind of thread that Python uses to run code in parallel | 65 |  |
| 誤り | A feature of Go that Python copied for its `async` functions | 60 |  |
| 正解 | A fancy name for what an `async def` function returns | 53 | A fancy name for what an `async def` function returns, which can be paused at an `await`（88） |
| 誤り | A library that FastAPI uses to handle callbacks | 47 |  |

- 和訳（直したもの）：正解「`async def` 関数が返すものを指す大げさな呼び名」

#### #993 Program and Process

**Q318**（2 問目・詳細・(a)）比 1.22 → 0.90。正解を削った

- 設問：According to the passage, what does the word "process" refer to most specifically?
- 根拠の引用（直していない）：This doesn't refer to the file, nor to the code, it refers specifically to the thing that is being executed and managed by the operating system.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | The Python files that you write. | 32 |  |
| 正解 | A program while it is being executed. | 37 | A program that is running on the operating system.（50） |
| 誤り | The source code stored on disk. | 31 |  |
| 誤り | The executable file such as `python.exe`. | 41 |  |

- 和訳（直したもの）：正解「実行されている最中のプログラム。」

#### #994 Running on Startup

**Q338**（2 問目・要旨・(a)）比 1.26 → 0.97。正解を削った

- 設問：What is the main point of this passage?
- 根拠の引用（直していない）：you will probably want the server program (e.g. Uvicorn) to be started automatically on server startup

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Web APIs should be run only in certain situations to save resources. | 68 |  |
| 誤り | Cloud providers should be responsible for restarting API processes. | 67 |  |
| 正解 | Web APIs should start automatically whenever the server starts up. | 66 | Web APIs should be started automatically on server startup so they are always running.（86） |
| 誤り | Developers should avoid using Uvicorn on remote servers. | 56 |  |

- 和訳（直したもの）：正解「Web APIは、サーバーが起動するたびに自動的に開始されるべきである。」

#### #998 Memory per Process

**Q358**（4 問目・推論・(a)）比 1.23 → 0.97。正解を削った

- 設問：What can be inferred about running 4 workers that each load a 1 GB model on a server with 3 GB of RAM?
- 根拠の引用（直していない）：trying to load more than 4 GB of RAM will cause problems.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | The API could have problems because 4 GB is more than the server's RAM. | 71 | The API could run into memory problems because the total needed exceeds the available RAM.（90） |
| 誤り | The workers will share memory to avoid using more than 3 GB. | 60 |  |
| 誤り | The API will run normally but more slowly than before. | 54 |  |
| 誤り | The server will automatically reduce the model size to fit in the memory. | 73 |  |

- 和訳（直したもの）：正解「4 GBはサーバーのRAMより多いため、APIに問題が起きる可能性がある。」

#### #1013 About HTTPS

**Q374**（1 問目・要旨・(a)）比 1.23 → 0.83。正解を削った

- 設問：What is the main point of this passage?
- 根拠の引用（直していない）：But it is way more complex than that.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | HTTPS has several parts, like certificates and SNI, that developers should understand. | 86 | HTTPS involves several separate concerns, such as certificates, TCP-level encryption and SNI, that developers should understand.（128） |
| 誤り | HTTPS can be turned on with a single setting on any server, so developers rarely need to think about it. | 104 |  |
| 誤り | HTTPS requires a specific proxy to be installed before a FastAPI application can run. | 85 |  |
| 誤り | HTTPS is mainly a concern for consumers, so developers can leave it to the browser. | 83 |  |

- 和訳（直したもの）：正解「HTTPSには、証明書やSNIなど、開発者が理解しておくべき複数の要素がある。」

**Q377**（4 問目・詳細・(a)）比 1.29 → 0.98。正解を削った

- 設問：According to the passage, what does a TLS Termination Proxy do?
- 根拠の引用（直していない）：receiving the encrypted HTTPS requests, sending the decrypted HTTP requests to the actual HTTP application running in the same server

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It forwards encrypted requests unchanged and lets the application decrypt them. | 79 |  |
| 正解 | It decrypts incoming requests for the application and encrypts the app's responses. | 83 | It receives encrypted requests, passes decrypted HTTP requests to the application, and encrypts the responses.（110） |
| 誤り | It generates its own HTTPS certificates, so a third party is no longer needed. | 78 |  |
| 誤り | It rewrites the application's code so that the application can handle HTTPS directly. | 85 |  |

- 和訳（直したもの）：正解「受け取ったリクエストをアプリケーションのために復号し、アプリケーションのレスポンスを暗号化する。」

#### #1059 Frequently Asked Questions

**Q343**（1 問目・詳細・(a)）比 1.41 → 0.86。正解を削り、誤りを 1 つ伸ばした

- 設問：According to the passage, how is Vue maintained today?
- 根拠の引用（直していない）：Today, Vue is actively maintained by a team of both full-time and volunteer members from all around the world, where Evan serves as the project lead.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It is owned and maintained by a single large company. | 53 |  |
| 誤り | It is maintained only by volunteers around the world with no financial support. | 79 | It is maintained only by volunteers who have no financial support.（66） |
| 誤り | It is maintained only by Evan You, who created it in 2014. | 58 |  |
| 正解 | It is maintained by full-time staff and volunteers, led by Evan You. | 68 | It is maintained by a team of full-time and volunteer members, with Evan You as project lead.（93） |

- 和訳（直したもの）：誤り「資金援助のない、世界中のボランティアだけがメンテナンスしている。」、正解「Evan You を中心に、フルタイムのスタッフとボランティアがメンテナンスしている。」

**Q344**（2 問目・推論・(a)）比 1.22 → 0.94。正解を削った

- 設問：What can be inferred about when a team might choose Vue 2 for a new project?
- 根拠の引用（直していない）：You need to support IE11. Vue 3 leverages modern JavaScript features and does not support IE11.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Vue 2 is recommended for new projects because it is more stable. | 64 |  |
| 正解 | A project that must still support IE11 may need to use Vue 2. | 61 | Vue 3 does not support IE11, so projects that must support IE11 may need Vue 2.（79） |
| 誤り | Vue 2 does not support the Composition API in any version. | 58 |  |
| 誤り | Vue 3 has fewer features than Vue 2 because it removed many APIs. | 65 |  |

- 和訳（直したもの）：正解「IE11 をまだサポートしなければならないプロジェクトでは、Vue 2 が必要になる場合がある。」

#### #1060 Is Vue 2 Still Supported?

**Q390**（1 問目・要旨・(a)）比 1.21 → 0.81。正解を削った

- 設問：What is the current support status of Vue 2 according to the passage?
- 根拠の引用（直していない）：Vue 2 has entered maintenance mode: it will no longer ship new features, but will continue to receive critical bug fixes and security updates for 18 months starting from the 2.7 release date.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | Vue 2 is in maintenance mode and reached End of Life at the end of 2023. | 72 | Vue 2 receives only critical bug fixes and security updates, and reached End of Life on December 31st, 2023.（108） |
| 誤り | Vue 2 will be supported indefinitely through the Extended LTS program. | 70 |  |
| 誤り | Vue 2 was replaced by Vue 3 in July 2022 and no longer receives any updates. | 76 |  |
| 誤り | Vue 2 continues to receive new features, and support will end after the release of Vue 3. | 89 |  |

- 和訳（直したもの）：正解「Vue 2 は保守モードに入っており、2023年末にサポートが終了した。」

**Q391**（2 問目・詳細・(a)）比 1.22 → 0.82。正解を削り、誤りを 1 つ伸ばした（和訳は意味が変わらないのでそのまま）

- 設問：According to paragraph 2, why might some teams need Vue 2 Extended LTS?
- 根拠の引用（直していない）：However, we also understand that there could be teams or projects that cannot upgrade by this timeline while still needing to fulfill security and compliance requirements.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | They plan to stop using Vue entirely. | 37 |  |
| 正解 | They must meet security and compliance rules. | 45 | They need to meet security and compliance requirements.（55） |
| 誤り | They need to support browsers that run Vue 3. | 45 |  |
| 誤り | They want to use new features that were added to Vue 2. | 55 | They want to use new features added to Vue 2.（45） |

- 和訳（直したもの）：正解「セキュリティやコンプライアンスの決まりを守る必要がある。」、誤り「Vue 2 に追加された新機能を使いたい。」

#### #1062 Is Vue lightweight?

**Q404**（1 問目・要旨・(a)）比 1.21 → 0.95。正解を削った

- 設問：What is the main point of this passage?
- 根拠の引用（直していない）：The actual size of the application will depend on how many optional features you use from the framework.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Vue's size is the same whether or not a build tool is used. | 59 |  |
| 正解 | Vue's size depends on the features you use and whether you use a build tool. | 76 | Vue's size depends on which features are used, and it can be small, especially with a build tool.（97） |
| 誤り | Vue is not lightweight, so it should be replaced by petite-vue in every project. | 80 |  |
| 誤り | Vue is always the smallest framework, regardless of how it is used. | 67 |  |

- 和訳（直したもの）：正解「Vueのサイズは、使う機能とビルドツールを使うかどうかによって変わる。」

#### #1065 Releases

**Q416**（1 問目・要旨・(a)）比 1.30 → 0.95。正解を削った

- 設問：What is the main idea of the "Release Cycle" section?
- 根拠の引用（直していない）：Vue does not have a fixed release cycle.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Vue releases only patch versions and avoids adding new features. | 64 |  |
| 正解 | Vue has no fixed release cycle, but each release type has its own rules. | 72 | Vue does not follow a fixed schedule for releases, but each release type has its own general rules.（99） |
| 誤り | Vue publishes a new major version every 3 to 6 months on a fixed schedule. | 74 |  |
| 誤り | Vue makes all release decisions without announcing them to users in advance. | 76 |  |

- 和訳（直したもの）：正解「Vue には固定のリリースサイクルはないが、リリースの種類ごとに決まりがある。」

**Q418**（3 問目・推論・(a)）比 1.37 → 0.87。正解を削った

- 設問：Why is the compiled code compatibility issue described as a concern only for library authors?
- 根拠の引用（直していない）：This is only a concern for library authors, because in applications, the compiler version and the runtime version is always the same.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Applications always use pre-compiled code from older runtimes. | 62 |  |
| 誤り | Applications never use the Vue compiler, so compatibility is not relevant to them. | 82 |  |
| 正解 | In applications, the compiler and runtime versions are always the same. | 71 | The compiler and runtime versions are always the same in applications, so only library authors face the problem.（112） |
| 誤り | Library authors cannot upgrade to newer minor versions of Vue. | 62 |  |

- 和訳（直したもの）：正解「アプリケーションでは、コンパイラとランタイムのバージョンが常に同じである。」

#### #1099 Performance

**Q381**（1 問目・要旨・(a)）比 1.73 → 0.93。正解を削り、誤りを 1 つ伸ばした

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：Therefore, the first step of ensuring optimal performance is picking the right architecture for the type of application you are building:

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It introduces two aspects of performance and the first step to take. | 68 | It introduces two aspects of web performance and says that choosing the right architecture is the first step.（109） |
| 誤り | It compares Vue with other frameworks in terms of speed. | 56 |  |
| 誤り | It describes in detail how to measure Largest Contentful Paint on a page. | 73 | It describes how to measure Largest Contentful Paint in detail.（63） |
| 誤り | It explains how to manually optimize every Vue application. | 59 |  |

- 和訳（直したもの）：正解「パフォーマンスの2つの側面と、最初に取るべきステップを紹介している。」、誤り「ページのLargest Contentful Paintの測定方法を詳しく説明している。」

#### #1103 Production Deployment

**Q623**（1 問目・要旨・(a)）比 1.54 → 0.93。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：When deploying to production, we should drop all the unused, development-only code branches for smaller payload size and better performance.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | To explain how to drop development-only code when deploying Vue | 63 | To explain how to prepare Vue for production by using the right builds and removing development-only code（105） |
| 誤り | To describe how to debug Vue applications with the development tools | 68 |  |
| 誤り | To show how to create a new Vue project from scratch | 52 |  |
| 誤り | To compare Vue with other frameworks in terms of performance | 60 |  |

- 和訳（直したもの）：正解「Vue を本番環境に出すときに、開発専用のコードを取り除く方法を説明すること」

#### #1127 Why Composition API?

**Q620**（2 問目・詳細・(a)）比 1.31 → 0.89。正解を削った

- 設問：According to paragraph 1, what does Composition API do?
- 根拠の引用（直していない）：It solves all the drawbacks of mixins, the primary logic reuse mechanism for Options API.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It removes the need for third-party libraries such as RxJS. | 59 |  |
| 誤り | It replaces VueUse with a built-in collection of composable utilities. | 70 |  |
| 正解 | It fixes the problems of mixins used for reuse in Options API. | 62 | It solves the drawbacks of mixins, which were the main logic reuse mechanism of Options API.（92） |
| 誤り | It automatically splits large components into smaller files. | 60 |  |

- 和訳（直したもの）：正解「Options APIで再利用に使われていたミックスインの問題を解決する。」

**Q622**（4 問目・目的・(a)）比 1.36 → 0.96。正解を削った

- 設問：Why does the author mention the folder explorer component from Vue CLI's GUI?
- 根拠の引用（直していない）：Notice how code dealing with the same logical concern is forced to be split under different options, located in different parts of the file.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To prove that Vue CLI's GUI is faster than other folder explorer tools | 70 |  |
| 誤り | To demonstrate that Options API cannot be used in large applications | 68 |  |
| 正解 | To show how Options API can split one concern's code across options | 67 | To show how Options API can force code for one concern to be scattered across different options（95） |
| 誤り | To explain why folder navigation should not be part of a component | 66 |  |

- 和訳（直したもの）：正解「Options APIでは、1つの関心事のコードが複数のオプションに分かれてしまうことを示すため」

#### #1131 Comparison with React Hooks

**Q292**（1 問目・要旨・(a)）比 1.29 → 0.91。正解を削り、誤りを 1 つ伸ばした

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：However, the issues mentioned above do exist in its design and we noticed Vue's reactivity model happens to provide a way around them.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To show how to migrate a React app to Vue step by step | 54 |  |
| 誤り | To argue that React Hooks should no longer be used | 50 |  |
| 誤り | To introduce the performance benchmarks of Vue and React side by side | 69 | To introduce the performance benchmarks of Vue and React（56） |
| 正解 | To explain how Composition API avoids the issues of React Hooks | 63 | To explain how Vue Composition API avoids problems that React Hooks have（72） |

- 和訳（直したもの）：誤り「VueとReactのパフォーマンスのベンチマークを並べて紹介すること」、正解「Composition APIがReact Hooksの問題をどう避けているかを説明すること」

#### #1871 Secrets

**Q384**（1 問目・要旨・(a)）比 1.39 → 0.87。正解を削った

- 設問：What is the main point of this passage?
- 根拠の引用（直していない）：Kubernetes Secrets are, by default, stored unencrypted in the API server's underlying data store (etcd).

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It is an object that can be read only by the Pod that created it, so other users cannot access it. | 98 |  |
| 正解 | It is an object for sensitive data, stored unencrypted by default, so it needs extra steps. | 91 | It is an object for holding a small amount of sensitive data, but by default it is stored unencrypted, so extra steps are needed to use it safely.（146） |
| 誤り | It is an object that encrypts all confidential data automatically, so no extra security steps are needed. | 105 |  |
| 誤り | It is an object that replaces ConfigMaps for all configuration data, including non-sensitive settings. | 102 |  |

- 和訳（直したもの）：正解「機密データ用のオブジェクトだが、デフォルトでは暗号化されずに保存されるので、追加の対策が要る。」

#### #1931 Role of kubectl

**Q334**（1 問目・要旨・(a)）比 1.37 → 0.89。正解を削った

- 設問：What is the main idea of this passage?
- 根拠の引用（直していない）：The `kubectl` tool is the primary interface for creating, inspecting, updating, and deleting Kubernetes objects.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It is a component that runs inside the cluster and stores the cluster state. | 76 |  |
| 正解 | It is the main tool for managing Kubernetes objects through the API. | 68 | It is the main tool for creating, inspecting, updating, and deleting Kubernetes objects through the API.（104） |
| 誤り | It is a library that replaces the Kubernetes API for client programs. | 69 |  |
| 誤り | It is a web dashboard for viewing Kubernetes objects in a browser. | 66 |  |

- 和訳（直したもの）：正解「API を通して Kubernetes オブジェクトを管理するための主要なツールである。」

#### #1937 Understanding Kubernetes objects

**Q310**（1 問目・要旨・(a)）比 1.39 → 0.88。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：This page explains how Kubernetes objects are represented in the Kubernetes API, and how you can express them in `.yaml` format.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It compares Kubernetes objects with traditional virtual machines. | 65 |  |
| 誤り | It explains how to install `kubectl` and connect it to a cluster. | 65 |  |
| 正解 | It explains Kubernetes objects and their desired and current state. | 67 | It explains what Kubernetes objects are and how they represent the desired and current state of a cluster.（106） |
| 誤り | It lists the Client Libraries available for different programming languages. | 76 |  |

- 和訳（直したもの）：正解「Kubernetes オブジェクトと、その望ましい状態と現在の状態を説明している。」

**Q313**（4 問目・詳細・(a)）比 1.51 → 0.98。正解を削った

- 設問：In the Deployment example, what does the Kubernetes system do when one of the three instances fails?
- 根拠の引用（直していない）：the Kubernetes system responds to the difference between spec and status by making a correction--in this case, starting a replacement instance.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It deletes the Deployment and creates a new one. | 48 |  |
| 誤り | It waits for the user to start a new instance manually. | 55 |  |
| 誤り | It changes the Deployment `spec` to specify two replicas. | 57 |  |
| 正解 | It starts a new instance so the status matches the spec. | 56 | It compares the actual state with the desired state and starts a replacement instance.（86） |

- 和訳（直したもの）：正解「status が spec と合うように、新しいインスタンスを起動する。」

#### #1955 Static type-checking

**Q322**（2 問目・詳細・(a)）比 1.36 → 0.93。正解を削った（本文の 9 語の並びを写していたので言い換えた）

- 設問：According to paragraph 2, why might finding a bug by running the code not always work?
- 根拠の引用（直していない）：We might not have tested the feature thoroughly enough, so we might never actually run into a potential error that would be thrown!

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | Our tests might miss the case that causes the error. | 52 | We might not have tested the feature thoroughly enough to trigger the error.（76） |
| 誤り | Saving a file prevents the code from being re-run. | 50 |  |
| 誤り | The error message from the runtime is always unclear. | 53 |  |
| 誤り | TypeScript is not able to describe the shapes of values. | 56 |  |

- 和訳（直したもの）：正解「テストが、エラーを起こす場合を見逃すかもしれない。」

#### #1966 About this Handbook

**Q352**（1 問目・詳細・(a)）比 1.35 → 0.79。正解を削った

- 設問：According to paragraph 1, what problem makes JavaScript development difficult to manage at scale?
- 根拠の引用（直していない）：While the size, scope, and complexity of programs written in JavaScript has grown exponentially, the ability of the JavaScript language to express the relationships between different units of code has not.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | JavaScript has gained powerful features for expressing relationships between units of code as programs have grown. | 114 |  |
| 正解 | JavaScript programs grew more complex, but the language's ways to link code units did not. | 90 | JavaScript programs have become much larger and more complex, but the language's ability to express relationships between units of code has not kept pace.（154） |
| 誤り | JavaScript has become less popular because it is mainly used for small webpage scripts. | 87 |  |
| 誤り | JavaScript's runtime semantics have been simplified so that large programs are easy to manage. | 94 |  |

- 和訳（直したもの）：正解「JavaScriptのプログラムはより複雑になったが、コードの単位どうしをつなぐ言語の手段は追いついていない。」

#### #2011 The Compose file

**Q351**（3 問目・詳細・(a)）比 1.39 → 0.81。正解を削り、誤りを 1 つ伸ばした

- 設問：When multiple Compose files are merged, simple attributes such as a single value are ...
- 根拠の引用（直していない）：Simple attributes and maps get overridden by the highest order Compose file, lists get merged by appending.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | kept from the first Compose file in the list you set | 52 | kept from the first Compose file listed（39） |
| 誤り | combined by appending the values together | 41 |  |
| 誤り | converted into a list automatically | 35 |  |
| 正解 | set by the Compose file that ranks highest | 42 | replaced by the value from the highest order Compose file（57） |

- 和訳（直したもの）：誤り「指定した一覧の最初の Compose ファイルの値が保持される。」、正解「順序が最も高い Compose ファイルの値になる。」

#### #2072 When to use bind mounts

**Q369**（2 問目・詳細・(a)）比 1.20 → 0.96。正解を削った

- 設問：Which of the following is listed as a use case for bind mounts?
- 根拠の引用（直していない）：When you want to create or generate files in a container and persist the files onto the host's filesystem.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It is used when you want to copy a container's files to another container. | 74 |  |
| 誤り | It is used when you want to hide the host's files from every container. | 71 |  |
| 誤り | It is used when you want Docker to manage a new storage directory for you. | 74 |  |
| 正解 | It is used when you want files made in a container to stay on the host. | 71 | It is used when you want files created in a container to remain on the host's filesystem.（89） |

- 和訳（直したもの）：正解「コンテナ内で作ったファイルをホストに残したいときに使う。」

### M9-R1（54 問・33 件）

#### #149 Purity: Components as formulas

**Q539**（1 問目・要旨・(a)）比 1.39 → 0.95。正解を削った

- 設問：What is the main idea of this passage?
- 根拠の引用（直していない）：React assumes that every component you write is a pure function.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It shows how to write math formulas as JavaScript functions. | 60 |  |
| 誤り | It compares functional programming with object-oriented programming in JavaScript. | 82 |  |
| 誤り | It describes how to improve the performance of React components in large codebases. | 83 |  |
| 正解 | It explains that React components should be pure functions, like math formulas. | 79 | It explains that React components should behave like pure functions that return the same output for the same input.（115） |

- 和訳（直したもの）：正解「React のコンポーネントは、数式のような純粋関数であるべきだと説明している。」

**Q540**（2 問目・詳細・(a)）比 1.21 → 0.92。正解を削った

- 設問：According to the passage, which is a characteristic of a pure function?
- 根拠の引用（直していない）：It does not change any objects or variables that existed before it was called.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It updates existing objects so that later calls are faster. | 59 |  |
| 誤り | It changes its output depending on the current time. | 52 |  |
| 誤り | It always reads values from global variables to decide its result. | 66 |  |
| 正解 | It never changes values that were there before it was called. | 61 | It does not modify objects or variables that were already there before the call.（80） |

- 和訳（直したもの）：正解「呼び出される前からある値を変更しない。」

#### #219 Step 3: Find the minimal but complete representation of UI state

**Q553**（2 問目・詳細・(a)）比 1.64 → 0.94。正解を削り、誤りを 1 つ伸ばした

- 設問：According to the passage, why is the filtered list of products not state?
- 根拠の引用（直していない）：it can be computed by taking the original list of products and filtering it according to the search text and value of the checkbox

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It can be computed from the other data the app already has. | 59 | It can be worked out from the product list plus the user's query and the checkbox setting.（90） |
| 誤り | It is too large to be stored inside a single component's state. | 63 | It is too large to be stored inside a component.（48） |
| 誤り | It never changes while the user interacts with the app. | 55 |  |
| 誤り | It is received from a parent component as props. | 48 |  |

- 和訳（直したもの）：正解「アプリがすでに持っているほかのデータから計算できる。」、誤り「大きすぎて、1つのコンポーネントの state の中に保存できない。」

**Q556**（5 問目・目的・(a)）比 1.30 → 0.89。正解を削り、誤りを 1 つ伸ばした

- 設問：Why does the author mention the shopping list in paragraph 2?
- 根拠の引用（直していない）：If you want to also display the number of items in the list, don't store the number of items as another state value--instead, read the length of your array.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | To show a value that can be computed rather than stored in state | 64 | To give an example of data that can be calculated instead of being stored in state（82） |
| 誤り | To explain why arrays are better than objects for storing state | 63 |  |
| 誤り | To show that every displayed value needs its own separate state variable | 72 | To show that every displayed value needs its own state variable（63） |
| 誤り | To demonstrate how to build a list component with a loop | 56 |  |

- 和訳（直したもの）：正解「state に保存せずに計算で求められる値を示すため」、誤り「表示されるすべての値に、それぞれ別の専用の state 変数が必要であることを示すため」

#### #548 Why Vite

**Q577**（1 問目・要旨・(a)）比 1.44 → 0.99。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：Rather than incrementally improving existing approaches, it rethought how code should be served during development.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To describe how to configure Vite for a large production build | 62 |  |
| 正解 | To explain why Vite was made and how it differs from older bundlers | 67 | To explain why Vite was created and how its development approach differs from traditional bundlers（98） |
| 誤り | To compare Vite with Snowpack and WMR in terms of speed and features | 68 |  |
| 誤り | To argue that bundling is no longer necessary for web applications | 66 |  |

- 和訳（直したもの）：正解「Vite が作られた理由と、従来のバンドラーとの違いを説明すること」

#### #968 WebSockets

**Q463**（1 問目・目的・追加）比 1.19 → 0.79。正解を削った

- 設問：Why does the author use a simple HTML document inside a long string in the example?
- 根拠の引用（直していない）：But it's the simplest way to focus on the server-side of WebSockets and have a working example.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It shows how a modern frontend framework handles WebSockets. | 60 |  |
| 正解 | It keeps the focus on the server code with a working demo. | 58 | It is a convenient way to concentrate on the server code and still have a working demo.（87） |
| 誤り | It avoids the need to install any extra Python library. | 55 |  |
| 誤り | It is the approach most teams choose when they release real applications. | 73 |  |

- 和訳（直したもの）：正解「動くデモを用意しつつ、サーバー側のコードに集中できる。」

**Q465**（3 問目・詳細・(a)）比 1.41 → 0.94。正解を削った

- 設問：According to the passage, what can a WebSocket route do with messages?
- 根拠の引用（直していない）：You can receive and send binary, text, and JSON data.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Binary data is supported only when the route uses Starlette directly. | 69 |  |
| 誤り | Messages must be converted to JSON before the route can handle them. | 68 |  |
| 誤り | Only text messages can be received, while JSON data can only be sent. | 69 |  |
| 正解 | Raw bytes, plain text and JSON can all be both received and sent. | 65 | Several kinds of information, such as raw bytes, plain text, and JSON, can go in both directions.（97） |

- 和訳（直したもの）：正解「生のバイト列、プレーンテキスト、JSONのどれも、受信も送信もできる。」

#### #990 Benchmarks

**Q455**（1 問目・要旨・(a)）比 1.24 → 0.93。正解を削った

- 設問：What is the main point of the section "Benchmarks and speed"?
- 根拠の引用（直していない）：When you check the benchmarks, it is common to see several tools of different types compared as equivalent.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | Benchmark results need careful reading, since tools with different roles are often compared as equals. | 102 | Benchmark results should be read carefully, because tools with different roles and features are often compared as if they were the same.（136） |
| 誤り | Uvicorn is the best choice for most applications because it gets the highest score in every benchmark. | 102 |  |
| 誤り | FastAPI is slower than Starlette, so developers who care about speed should prefer simpler tools. | 97 |  |
| 誤り | Benchmarks are unreliable because independent groups rarely test Python frameworks under realistic conditions. | 110 |  |

- 和訳（直したもの）：正解「役割の違うツールが同等に比べられることが多いので、ベンチマークの結果は注意して読む必要がある。」

**Q458**（4 問目・推論・(a)）比 1.50 → 0.87。正解を削った

- 設問：What can be inferred about writing an application directly on Uvicorn?
- 根拠の引用（直していない）：That would mean that your code would have to include more or less, at least, all the code provided by Starlette (or FastAPI).

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Uvicorn cannot run any application unless the application is written with Starlette or FastAPI. | 95 |  |
| 正解 | It would save little, as you would rewrite much of what a framework already provides. | 85 | Building an application directly on Uvicorn would save little, because you would end up writing much of the code that a framework already provides.（147） |
| 誤り | Uvicorn would become slower than Starlette if developers wrote more of their own application code. | 98 |  |
| 誤り | Writing directly on Uvicorn is the usual way to get the best results in benchmarks. | 83 |  |

- 和訳（直したもの）：正解「得るものは少ない。フレームワークがすでに提供しているものの多くを書き直すことになるからだ。」

#### #1025 `fastapi dev`

**Q473**（2 問目・詳細・追加）比 1.17 → 0.98。正解を削った

- 設問：What happens if `FASTAPI_ENV` is already set when you run `fastapi dev`?
- 根拠の引用（直していない）：If `FASTAPI_ENV` is already set, its existing value is preserved.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It is deleted before the app is imported. | 41 |  |
| 正解 | It is kept unchanged instead of being replaced. | 47 | It is kept as it is and not replaced with `development`.（56） |
| 誤り | It is changed to `production` automatically. | 44 |  |
| 誤り | It is replaced with `development` in every case. | 48 |  |

- 和訳（直したもの）：正解「置き換えられず、そのまま保たれる。」

#### #1048 FastAPI

**Q429**（2 問目・詳細・追加）比 1.18 → 0.97。正解を削った

- 設問：According to the passage, how were the figures marked with an asterisk (*) obtained?
- 根拠の引用（直していない）：* estimation based on tests conducted by an internal development team, building production applications.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | They were calculated by comparing FastAPI with NodeJS and Go in benchmark tests. | 80 |  |
| 誤り | They were reported by the sponsors who financially support the FastAPI project. | 79 |  |
| 誤り | They were taken from a public survey of open-source developers around the world. | 80 |  |
| 正解 | They were estimated from tests run by an in-house team building real products. | 78 | They were estimated from experiments carried out by an in-house team working on real products.（94） |

- 和訳（直したもの）：正解「実際の製品を作っている社内のチームが行ったテストから見積もられた。」

#### #1051 Python Types Intro

**Q431**（1 問目・詳細・追加）比 1.17 → 0.95。正解を削った

- 設問：According to the passage, what is a benefit of declaring types for variables?
- 根拠の引用（直していない）：By declaring types for your variables, editors and tools can give you better support.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Python programs run faster once type hints are added to variables. | 66 |  |
| 誤り | Type hints are required for every Python variable in a program. | 63 |  |
| 正解 | Editors and other tools can help you more while you are coding. | 63 | Tools such as editors can offer better help when variable types are declared.（77） |
| 誤り | Type hints replace the need for editors to offer autocompletion. | 64 |  |

- 和訳（直したもの）：正解「コードを書いている間、エディタなどのツールがより多く手助けしてくれる。」

**Q432**（2 問目・要旨・(a)）比 1.23 → 0.95。正解を削った

- 設問：What is the main purpose of this chapter?
- 根拠の引用（直していない）：It covers only the minimum necessary to use them with FastAPI... which is actually very little.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It is a quick introduction to the type hints FastAPI needs. | 59 | It is a brief overview of the minimum needed to use type hints with FastAPI.（76） |
| 誤り | It is a reference for installing FastAPI and its editor tools. | 62 |  |
| 誤り | It is a complete guide to every advanced feature of Python. | 59 |  |
| 誤り | It is a comparison of FastAPI with other Python frameworks. | 59 |  |

- 和訳（直したもの）：正解「FastAPI に必要な型ヒントの簡単な入門である。」

#### #1101 Bundle Size and Tree-shaking

**Q568**（1 問目・要旨・(a)）比 1.24 → 0.94。正解を削った

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：One of the most effective ways to improve page load performance is shipping smaller JavaScript bundles.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It introduces the built-in components that Vue provides. | 56 |  |
| 誤り | It describes how to write templates that compile faster in development. | 71 |  |
| 正解 | It explains how to speed up page loads by shipping less JavaScript. | 67 | It explains how to make web pages load faster by sending less JavaScript to the browser.（88） |
| 誤り | It compares Vue with other frameworks in terms of runtime speed. | 64 |  |

- 和訳（直したもの）：正解「送るJavaScriptを減らして、ページの読み込みを速くする方法を説明している。」

**Q569**（2 問目・詳細・(a)）比 1.22 → 0.91。正解を削った

- 設問：According to the passage, what is one benefit of using a build step with Vue templates?
- 根拠の引用（直していない）：When using a build step, templates are pre-compiled so we don't need to ship the Vue compiler to the browser.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | The templates are converted into plain HTML files that need no JavaScript. | 74 |  |
| 誤り | The production bundle is split into several files that load on demand. | 70 |  |
| 正解 | The Vue compiler no longer has to be shipped to the user's browser. | 67 | The compiler no longer has to be sent to the browser, which cuts the amount of JavaScript.（90） |
| 誤り | The Vue APIs are automatically replaced with lighter versions. | 62 |  |

- 和訳（直したもの）：正解「Vueのコンパイラを利用者のブラウザに送る必要がなくなる。」

#### #1137 Render Pipeline

**Q561**（1 問目・詳細・(a)）比 1.42 → 0.94。正解を削った

- 設問：According to the passage, what does the runtime renderer do during the patch step?
- 根拠の引用（直していない）：The runtime renderer walks the new tree, compares it with the old one, and applies necessary updates to the actual DOM.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It recompiles the template into a new render function and mounts the component again. | 85 |  |
| 正解 | It compares a new virtual DOM tree to the previous one and updates the real DOM. | 80 | It produces a new virtual DOM tree, checks the differences against the previous tree, and changes the real DOM as needed.（121） |
| 誤り | It updates the real DOM first and then creates a virtual DOM tree to match it. | 78 |  |
| 誤り | It discards the old virtual DOM tree and rebuilds every DOM node from scratch. | 78 |  |

- 和訳（直したもの）：正解「新しい仮想DOMツリーを前のツリーと比べ、実際のDOMを更新する。」

**Q563**（3 問目・詳細・(a)）比 1.31 → 0.95。正解を削った

- 設問：Why does Vue recommend templates by default?
- 根拠の引用（直していない）：Templates are easier to statically analyze due to their more deterministic syntax.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | They give developers the full power of JavaScript when working with vnodes. | 75 |  |
| 誤り | They remove the need for a compilation step, so apps start faster. | 66 |  |
| 誤り | They are better suited to highly dynamic logic than any other approach. | 71 |  |
| 正解 | They are close to HTML and easy to analyze, which allows optimizations. | 71 | They look similar to HTML and are easier for the compiler to analyze, which enables optimizations.（98） |

- 和訳（直したもの）：正解「HTMLに近く、解析しやすいので、最適化ができる。」

#### #1157 Composables

**Q567**（3 問目・要旨・(a)）比 1.47 → 0.85。正解を削った

- 設問：What is the main purpose of the "Recommendation" section?
- 根拠の引用（直していない）：Vitest is a unit testing framework designed specifically for this purpose, created and maintained by Vue / Vite team members.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To describe how to set up Pinia in a test | 41 |  |
| 誤り | To explain how to write tests for Composables | 45 |  |
| 正解 | To recommend Vitest for Vite-based Vue projects | 47 | To recommend Vitest as a unit testing framework that fits Vite-based Vue projects（81） |
| 誤り | To compare Vitest with several other testing frameworks | 55 |  |

- 和訳（直したもの）：正解「Vite ベースの Vue プロジェクトに Vitest を勧めること」

#### #1166 IDE Support

**Q557**（1 問目・要旨・追加）比 1.19 → 0.94。正解を削った

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：Visual Studio Code (VS Code) is strongly recommended for its great out-of-the-box support for TypeScript.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It recommends editors and TypeScript settings for Vue projects. | 63 | It recommends editors and explains how to configure TypeScript for Vue projects.（80） |
| 誤り | It compares Vue 2 and Vue 3 in terms of performance. | 52 |  |
| 誤り | It explains how to migrate a project from JavaScript to TypeScript. | 67 |  |
| 誤り | It describes how to build a custom VS Code extension for Vue. | 61 |  |

- 和訳（直したもの）：正解「Vue プロジェクト向けのエディタと TypeScript の設定を勧めている。」

**Q560**（4 問目・推論・(a)）比 1.26 → 0.92。正解を削った

- 設問：Why does the passage recommend enabling `compilerOptions.strict` when using Options API?
- 根拠の引用（直していない）：If you're using Options API, you need to set `compilerOptions.strict` to `true` (or at least enable `compilerOptions.noImplicitThis`, which is a part of the `strict` flag) to leverage type checking of `this` in component options.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Because `this` is always typed as `any` in Vue 3 components. | 60 |  |
| 誤り | Because `strict` is required for all projects created with `create-vue`. | 72 |  |
| 正解 | Because `strict` lets TypeScript type-check `this` in the options. | 66 | Because the `strict` flag includes `noImplicitThis`, which enables type checking of `this`.（91） |
| 誤り | Because Options API cannot be used with Vite and esbuild. | 57 |  |

- 和訳（直したもの）：正解「`strict` によって、TypeScript がオプション内の `this` を型チェックできるから。」

#### #1658 Dependencies

**Q434**（1 問目・要旨・追加）比 1.17 → 0.87。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：FastAPI has a very powerful but intuitive Dependency Injection system.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To compare FastAPI's Dependency Injection with the systems of other web frameworks | 82 |  |
| 正解 | To explain Dependency Injection in FastAPI and show a simple dependency | 71 | To explain the idea of Dependency Injection in FastAPI and introduce a basic dependency function（96） |
| 誤り | To show how to protect database connections by using authentication roles | 73 |  |
| 誤り | To describe how to migrate older FastAPI projects to a newer version | 68 |  |

- 和訳（直したもの）：正解「FastAPIのDependency Injectionを説明し、簡単な依存関係を示すこと」

#### #1704 Response Status Code

**Q451**（1 問目・要旨・(a)）比 1.24 → 0.97。正解を削った

- 設問：What is the main purpose of the first section of the passage, before "About HTTP status codes"?
- 根拠の引用（直していない）：The same way you can specify a response model, you can also declare the HTTP status code used for the response with the parameter `status_code` in any of the path operations:

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | To show how to set a response's HTTP status code in the decorator | 65 | To show how to set the HTTP status code of a response through a decorator parameter（83） |
| 誤り | To compare the different decorator methods available in FastAPI | 63 |  |
| 誤り | To explain how to define the response model for each path operation | 67 |  |
| 誤り | To describe how to write the body of a response in OpenAPI docs | 63 |  |

- 和訳（直したもの）：正解「デコレータでレスポンスのHTTPステータスコードを設定する方法を示すこと」

#### #1710 The `password` flow

**Q444**（1 問目・要旨・追加）比 1.19 → 0.90。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：But in this case, the same FastAPI application will handle the API and the authentication.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It describes how to set up a separate server that authenticates users for an independent API. | 93 |  |
| 誤り | It shows how to write the code that creates and signs tokens in a FastAPI application. | 86 |  |
| 誤り | It compares the `password` flow with the other flows defined in OAuth2. | 71 |  |
| 正解 | It explains the `password` flow in one FastAPI app that also handles authentication. | 84 | It explains how the `password` flow works when one FastAPI application handles both the API and authentication.（111） |

- 和訳（直したもの）：正解「認証も扱う 1 つの FastAPI アプリでの `password` フローを説明している。」

**Q445**（2 問目・詳細・(a)）比 1.21 → 0.88。正解を削った

- 設問：According to the passage, why is it an advantage that a token is normally set to expire?
- 根拠の引用（直していない）：And if the token is stolen, the risk is less.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | The user can avoid typing the `username` and `password` again. | 62 |  |
| 正解 | A stolen token stops working after a while, which limits the risk. | 66 | A stolen token stops working after a limited period, so the damage it can cause is smaller.（91） |
| 誤り | The frontend no longer has to send the token in the `Authorization` header. | 75 |  |
| 誤り | The API can skip checking the `username` and `password` at login. | 65 |  |

- 和訳（直したもの）：正解「盗まれたトークンもしばらくすると使えなくなるので、リスクが小さくなる。」

#### #1716 OpenID Connect

**Q447**（1 問目・詳細・(a)）比 1.47 → 0.99。正解を削った

- 設問：According to paragraph 2, what does OpenID Connect do with respect to OAuth2?
- 根拠の引用（直していない）：It just extends OAuth2 specifying some things that are relatively ambiguous in OAuth2, to try to make it more interoperable.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It replaces OAuth2 with a completely separate authentication system. | 68 |  |
| 誤り | It is Facebook's own variation of OAuth2 used for its login. | 60 |  |
| 正解 | It pins down vague parts of OAuth2 so systems work together better. | 67 | It clarifies points that OAuth2 leaves loosely defined so that implementations work together better.（100） |
| 誤り | It adds encryption features that OAuth2 does not provide. | 57 |  |

- 和訳（直したもの）：正解「OAuth2 の曖昧な部分を定めて、システム同士がよりうまく連携できるようにする。」

**Q450**（4 問目・推論・(a)）比 1.44 → 0.94。正解を削った

- 設問：What can be inferred about the `password` flow from paragraphs 23 to 28?
- 根拠の引用（直していない）：that can be perfectly used for handling authentication in the same application directly

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It is the oldest OAuth2 flow and is no longer supported. | 56 |  |
| 正解 | It suits an application that handles authentication itself. | 59 | Unlike the other listed flows, it suits an application that handles its own authentication.（91） |
| 誤り | It is mainly intended for building providers like GitHub. | 57 |  |
| 誤り | It can only be used when logging in through Google or Facebook. | 63 |  |

- 和訳（直したもの）：正解「認証を自分で処理するアプリケーションに向いている。」

#### #1736 Testing

**Q469**（1 問目・詳細・(a)）比 1.20 → 0.96。正解を削った

- 設問：According to the passage, why can you use `pytest` directly with `TestClient`?
- 根拠の引用（直していない）：This allows you to use `pytest` directly without complications.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | The client calls must use `await` so that FastAPI can handle each request correctly. | 84 |  |
| 誤り | The test functions must be declared with `async def` so that pytest can run them in parallel. | 93 |  |
| 誤り | The test functions must be placed in the same file as the FastAPI application to be discovered. | 95 |  |
| 正解 | The test functions and client calls are plain synchronous code, with no `async` or `await`. | 91 | The test functions and client calls are ordinary synchronous ones, so pytest can be used without extra difficulty.（114） |

- 和訳（直したもの）：正解「テスト関数もクライアント呼び出しも、`async` や `await` を使わない普通の同期的なコードである。」

**Q471**（3 問目・要旨・(a)）比 1.20 → 0.95。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：Thanks to Starlette, testing FastAPI applications is easy and enjoyable.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To compare FastAPI's testing tools with those of other web frameworks in detail. | 80 |  |
| 誤り | To describe how to run asynchronous database operations inside FastAPI tests. | 77 |  |
| 正解 | To explain how to test a FastAPI application with `TestClient` and `pytest`. | 76 | To explain how to write and run tests for a FastAPI application using `TestClient` and `pytest`.（96） |
| 誤り | To show how to organize a large FastAPI application into several modules. | 73 |  |

- 和訳（直したもの）：正解「`TestClient` と `pytest` で FastAPI アプリケーションをテストする方法を説明すること。」

#### #1754 kube-controller-manager

**Q483**（3 問目・詳細・(a)）比 1.45 → 0.83。正解を削った

- 設問：According to paragraph 8, why might you run more than one copy of the cloud-controller-manager?
- 根拠の引用（直していない）：You can scale horizontally (run more than one copy) to improve performance or to help tolerate failures.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Running several copies is only possible in a learning environment. | 66 |  |
| 誤り | Running several copies makes the cloud provider unnecessary. | 60 |  |
| 誤り | A single copy is always faster than several copies. | 51 |  |
| 正解 | Extra copies can raise performance and fault tolerance. | 55 | Running several copies can improve performance and help the system keep working during failures.（96） |

- 和訳（直したもの）：正解「コピーを増やすと、性能が上がり、障害にも耐えやすくなる。」

#### #1757 What is cgroup v2?

**Q499**（3 問目・詳細・(a)）比 1.26 → 0.93。正解を削り、誤りを 1 つ伸ばした

- 設問：According to the passage, what is the recommended way to use cgroup v2?
- 根拠の引用（直していない）：The recommended way to use cgroup v2 is to use a Linux distribution that enables and uses cgroup v2 by default.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It is advised to wait until all Kubernetes features fully support cgroup v2. | 76 | It is advised to wait until all Kubernetes features support cgroup v2.（70） |
| 誤り | It is advised to run cgroup v1 and cgroup v2 together on every node. | 68 |  |
| 誤り | It is advised to manually rebuild the kernel to add cgroup v2 support. | 70 |  |
| 正解 | It is advised to pick a Linux distro that enables cgroup v2 by default. | 71 | It is advised to choose a Linux distribution in which cgroup v2 is turned on by default.（88） |

- 和訳（直したもの）：誤り「すべての Kubernetes 機能が cgroup v2 に完全に対応するまで待つことが推奨されている。」、正解「cgroup v2 がデフォルトで有効な Linux ディストリビューションを選ぶことが推奨されている。」

#### #1783 Planning a cluster

**Q484**（1 問目・要旨・(a)）比 1.33 → 0.92。正解を削った

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：Before choosing a guide, here are some considerations:

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It introduces the core concepts of Kubernetes to complete beginners. | 68 |  |
| 誤り | It explains how to install Kubernetes step by step on a single computer. | 72 |  |
| 誤り | It compares the performance of different Kubernetes distros. | 60 |  |
| 正解 | It lists points to consider before choosing a cluster setup guide. | 66 | It helps readers think about choices before they pick a guide for building a Kubernetes cluster.（96） |

- 和訳（直したもの）：正解「クラスター構築のガイドを選ぶ前に考える点を挙げている。」

#### #1869 Supporting multiple clusters, users, and authentication mechanisms

**Q503**（1 問目・要旨・(a)）比 1.39 → 0.92。正解を削った

- 設問：What is the main purpose of kubeconfig files according to the passage?
- 根拠の引用（直していない）：Use kubeconfig files to organize information about clusters, users, namespaces, and authentication mechanisms.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | To create new clusters automatically for each user | 50 |  |
| 誤り | To store the source code of applications running in a cluster | 61 |  |
| 正解 | To organize cluster, user and authentication information | 56 | To organize information about clusters, users, namespaces, and authentication methods（85） |
| 誤り | To replace the API server with a command-line tool | 50 |  |

- 和訳（直したもの）：正解「クラスター、ユーザー、認証の情報を整理すること」

**Q504**（2 問目・詳細・(a)）比 1.27 → 0.88。正解を削った

- 設問：According to paragraph 2, what does the term "kubeconfig file" mean?
- 根拠の引用（直していない）：This is a generic way of referring to configuration files.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It is a general name for cluster access files. | 46 | It is a general name for any file that sets up access to clusters.（66） |
| 誤り | It is the only file that `kubectl` can read. | 44 |  |
| 誤り | It is a file that must always be named `kubeconfig`. | 52 |  |
| 誤り | It is a file that stores the code of the API server. | 52 |  |

- 和訳（直したもの）：正解「クラスターへのアクセスの設定ファイルの総称である。」

#### #1899 Use cases

**Q490**（1 問目・要旨・(a)）比 1.39 → 0.88。正解を削り、誤りを 1 つ伸ばした

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：Here are some common use cases and suggested solutions.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It describes how Kubernetes encrypts images in storage. | 55 |  |
| 誤り | It compares the performance of different cloud providers. | 57 |  |
| 正解 | It lists common private registry cases and a solution for each. | 63 | It lists common situations for private registries and the solution suited to each.（82） |
| 誤り | It explains how to install a private registry on each node step by step. | 72 | It explains how to install a private registry step by step.（59） |

- 和訳（直したもの）：正解「プライベートレジストリのよくあるケースと、それぞれの解決策を挙げている。」、誤り「各ノードにプライベートレジストリをインストールする手順を順を追って説明している。」

**Q492**（3 問目・詳細・(a)）比 1.24 → 0.85。正解を削り、誤りを 1 つ伸ばした

- 設問：For a cluster where only a few proprietary images need stricter access control, what does the passage suggest?
- 根拠の引用（直していない）：Move sensitive data into a Secret resource, instead of packaging it in an image.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Make all images public so that any Pod can pull them easily. | 60 | Make all images public to simplify access.（42） |
| 誤り | Avoid using any admission controller. | 37 |  |
| 正解 | Put sensitive data in a Secret instead of an image. | 51 | Keep sensitive data out of images by using a Secret.（52） |
| 誤り | Give each Pod its own private registry. | 39 |  |

- 和訳（直したもの）：誤り「どのPodも簡単に取得できるように、すべてのイメージを公開する。」、正解「機密データをイメージではなくSecretに入れる。」

#### #1912 Should I add a custom resource to my Kubernetes cluster?

**Q487**（1 問目・要旨・(a)）比 1.33 → 0.92。正解を削った

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：Signs that your API might not be declarative include:

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It lists the steps for migrating an API to RPCs. | 48 |  |
| 正解 | It describes how declarative and imperative APIs differ. | 56 | It describes the features that distinguish declarative APIs from imperative ones.（81） |
| 誤り | It explains how to install a custom resource in a cluster. | 58 |  |
| 誤り | It compares the performance of different Kubernetes versions. | 61 |  |

- 和訳（直したもの）：正解「宣言的APIと命令的APIの違いを説明している。」

#### #1930 Core Components

**Q475**（1 問目・要旨・(a)）比 1.25 → 0.95。正解を削った

- 設問：What is the main purpose of this page?
- 根拠の引用（直していない）：This page provides a high-level overview of the essential components that make up a Kubernetes cluster.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It compares Kubernetes with other container platforms. | 54 |  |
| 誤り | It describes how to write a custom controller for Kubernetes. | 61 |  |
| 誤り | It explains how to install a Kubernetes cluster step by step. | 61 |  |
| 正解 | It introduces the main parts of a cluster and their roles. | 58 | It introduces the main parts of a Kubernetes cluster and what each one does.（76） |

- 和訳（直したもの）：正解「クラスタの主要な部品とその役割を紹介している。」

**Q476**（2 問目・詳細・(a)）比 1.25 → 0.93。正解を削った

- 設問：According to the passage, what does `kube-scheduler` do?
- 根拠の引用（直していない）：kube-scheduler : Looks for Pods not yet bound to a node, and assigns each Pod to a suitable node.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It makes sure that the containers of a Pod are running. | 55 |  |
| 誤り | It keeps network rules on nodes up to date for Services. | 56 |  |
| 正解 | It picks a good node for each Pod that has none yet. | 52 | It finds Pods that have no node yet and gives each one a fitting node.（70） |
| 誤り | It stores all API server data in a key value store. | 51 |  |

- 和訳（直したもの）：正解「まだノードのないPodそれぞれに、適したノードを選ぶ。」

#### #1942 Labels

**Q501**（2 問目・詳細・(a)）比 1.23 → 0.99。正解を削った

- 設問：According to the passage, why do the shared labels use a common prefix?
- 根拠の引用（直していない）：The shared prefix ensures that shared labels do not interfere with custom user labels.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It marks the labels as private so that only their owners can read them. | 71 |  |
| 正解 | It stops shared labels from clashing with the custom labels users add. | 70 | It keeps the standard labels from conflicting with labels that users create themselves.（87） |
| 誤り | It makes kubectl and the dashboard require the labels on every object. | 70 |  |
| 誤り | It guarantees that every application name is unique across the cluster. | 71 |  |

- 和訳（直したもの）：正解「共有のラベルが、ユーザーが付ける独自のラベルとぶつからないようにする。」

#### #1967 How is this Handbook Structured

**Q587**（1 問目・要旨・(a)）比 1.20 → 0.94。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：The handbook is split into two sections:

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It describes the two parts of the TypeScript documentation and their purposes. | 78 | It describes how the TypeScript documentation is organized into two parts and what each part is for.（100） |
| 誤り | It lists the compiler options that every TypeScript developer should memorize. | 78 |  |
| 誤り | It compares the TypeScript Handbook with handbooks for other programming languages. | 83 |  |
| 誤り | It explains why TypeScript does not have an official language specification. | 76 |  |

- 和訳（直したもの）：正解「TypeScript のドキュメントの2つの部分と、それぞれの目的を説明している。」

#### #1990 Compose Watch versus bind mounts

**Q519**（1 問目・詳細・追加）比 1.18 → 0.93。正解を削った

- 設問：According to the passage, what advantage does `watch` have over a bind mount?
- 根拠の引用（直していない）：Watch rules let you ignore specific files or entire directories within the watched tree.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It can track changes in services that use pre-built images. | 59 |  |
| 誤り | It can share a host directory more quickly than a bind mount. | 61 |  |
| 正解 | It can leave out specific files or folders from watching. | 57 | It can ignore particular files or whole directories in the watched tree.（72） |
| 誤り | It can match files by using glob patterns. | 42 |  |

- 和訳（直したもの）：正解「特定のファイルやフォルダを監視の対象から外せる。」

#### #1995 When to use jobs

**Q530**（1 問目・要旨・追加）比 1.18 → 0.83。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：Docker Engine keeps a run record for every execution, including the exit code, and evaluates each schedule itself.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It shows how to move existing services into jobs by using init containers in a Compose file. | 92 |  |
| 誤り | It compares how the experimental jobs extension changes in behavior between Docker Engine releases. | 99 |  |
| 正解 | It explains what jobs are, what they add, and which tasks they are not suited for. | 82 | It explains what jobs are, what they add compared with manually run services, and which work they are not suited for.（117） |
| 誤り | It describes how to write cron schedules for services that must keep running without stopping. | 94 |  |

- 和訳（直したもの）：正解「jobとは何か、何が加わるのか、どんな作業には向いていないのかを説明している。」

#### #2001 Default network and service discovery

**Q526**（1 問目・要旨・(a)）比 1.35 → 0.91。正解を削った

- 設問：What is the main purpose of this section?
- 根拠の引用（直していない）：Each service registers its name with an internal DNS server, so containers can reach each other using the service name directly.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It explains how to write a custom network driver to replace the `bridge` driver. | 80 |  |
| 誤り | It explains how to run a service directly on the host network stack. | 68 |  |
| 正解 | It explains how services on the default network reach each other by name. | 73 | It explains how the default network lets services find and reach each other by name, and how ports are used.（108） |
| 誤り | It explains how to connect services that belong to separate Compose projects. | 77 |  |

- 和訳（直したもの）：正解「デフォルトネットワーク上のサービスが、名前で互いに接続できる仕組みを説明している。」

**Q527**（2 問目・詳細・追加）比 1.17 → 0.93。正解を削った

- 設問：According to paragraph 11, why should you reference services by name instead of by IP address?
- 根拠の引用（直していない）：When containers are recreated, for example after a configuration change, they receive a new IP address.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | A recreated container may get a new IP address, but its service name stays the same. | 84 | A recreated container can be assigned a different address, while the name of its service does not change.（105） |
| 誤り | The internal DNS server blocks any request that uses an IP address instead of a name. | 85 |  |
| 誤り | Service names are resolved faster than IP addresses when a container starts. | 76 |  |
| 誤り | Containers on the `bridge` driver cannot communicate with each other through IP addresses. | 90 |  |

- 和訳（直したもの）：正解「再作成されたコンテナには新しい IP アドレスが付くことがあるが、サービス名は変わらない。」

**Q529**（4 問目・詳細・(a)）比 1.23 → 0.88。正解を削った

- 設問：According to paragraph 13, which port should the `web` service use when it connects to `db` over the Compose network?
- 根拠の引用（直していない）：Networked service-to-service communication uses the `CONTAINER_PORT`.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | 8001, the port that is published on the host machine | 52 |  |
| 誤り | 8000, the port that the `web` service itself exposes | 52 |  |
| 誤り | 80, the default port used for HTTP traffic | 42 |  |
| 正解 | 5432, the database's port inside its container | 46 | 5432, the port that the database listens on inside its container（64） |

- 和訳（直したもの）：正解「5432。コンテナ内のデータベースのポート」

#### #2016 Why do my services take 10 seconds to recreate or stop?

**Q533**（1 問目・詳細・追加）比 1.19 → 0.89。正解を削った

- 設問：According to the passage, what does a 10-second wait usually indicate?
- 根拠の引用（直していない）：If you are waiting for this timeout, it means that your containers aren't shutting down when they receive the `SIGTERM` signal.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | The containers ignore the timeout setting in Compose. | 53 |  |
| 誤り | The containers stop too quickly and lose their data. | 52 |  |
| 誤り | The containers are sent a `SIGKILL` before the 10 seconds have passed. | 70 |  |
| 正解 | The containers do not exit when they get the `SIGTERM` signal. | 62 | The containers keep running instead of exiting once the termination signal arrives.（83） |

- 和訳（直したもの）：正解「コンテナが `SIGTERM` シグナルを受けても終了しない。」

**Q534**（2 問目・詳細・(a)）比 1.45 → 0.95。正解を削った

- 設問：What happens when you use the string form of `CMD` in a Dockerfile?
- 根拠の引用（直していない）：Using the string form causes Docker to run your process using `bash` which doesn't handle signals properly.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It makes Compose ignore the `stop_signal` setting. | 50 |  |
| 誤り | It changes the command into the JSON form automatically. | 56 |  |
| 誤り | It stops the container with `SIGKILL` right away. | 49 |  |
| 正解 | It runs the app via `bash`, which mishandles signals. | 53 | It starts the application through `bash`, which does not handle signals properly.（81） |

- 和訳（直したもの）：正解「アプリを `bash` 経由で実行し、`bash` はシグナルを正しく扱わない。」

#### #2037 Network drivers

**Q506**（1 問目・要旨・(a)）比 1.29 → 0.95。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：Several drivers exist by default, and provide core networking functionality:

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It compares the speed of each network driver using benchmark results. | 69 |  |
| 正解 | It introduces Docker's built-in network drivers and what each is for. | 69 | It introduces the built-in ways Docker can connect containers, each suited to different needs.（94） |
| 誤り | It explains step by step how to write a custom network plugin for Docker. | 73 |  |
| 誤り | It describes how to set up a Swarm cluster across several nodes. | 64 |  |

- 和訳（直したもの）：正解「Docker に標準で備わるネットワークドライバーと、それぞれの用途を紹介している。」

**Q507**（2 問目・詳細・(a)）比 1.50 → 0.98。正解を削った

- 設問：According to the passage, when is the `macvlan` driver sometimes the best choice?
- 根拠の引用（直していない）：Using the `macvlan` driver is sometimes the best choice when dealing with legacy applications that expect to be directly connected to the physical network, rather than routed through the Docker host's network stack.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | When an old app must connect straight to the physical network, not through the host. | 84 | When an older application needs a direct connection to the physical network instead of passing through the host's network layers.（129） |
| 誤り | When a container should use the host's networking directly without any isolation. | 81 |  |
| 誤り | When a container must be completely cut off from other containers and the host. | 79 |  |
| 誤り | When containers running under several Docker daemons need to communicate across nodes. | 86 |  |

- 和訳（直したもの）：正解「古いアプリが、ホストを経由せずに物理ネットワークへ直接つながる必要があるとき。」

#### #2078 Lazy pulling

**Q536**（1 問目・要旨・(a)）比 1.21 → 0.91。正解を削った

- 設問：What is the main benefit of lazy pulling described in the passage?
- 根拠の引用（直していない）：With lazy pulling, containers can start before their images are fully downloaded.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | It compresses image layers so that they download faster. | 56 |  |
| 誤り | It stores all layer data in the containerd content store in advance. | 68 |  |
| 正解 | It lets containers start before the image is fully downloaded. | 62 | It allows containers to start before their images have been completely downloaded.（82） |
| 誤り | It lets containers run without ever contacting a registry. | 58 |  |

- 和訳（直したもの）：正解「イメージのダウンロードが終わる前にコンテナを起動できる。」

**Q537**（2 問目・詳細・追加）比 1.17 → 0.94。正解を削った

- 設問：According to the passage, what happens when you use `docker push` on an image with missing layer content?
- 根拠の引用（直していない）：`docker push` cannot upload missing layers, but can reuse them if the target registry supports mounting them from the source repository.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Missing layers are downloaded automatically from the registry just before the push begins. | 90 |  |
| 正解 | Missing layers cannot be uploaded, but the target registry may mount them from the source. | 90 | Missing layers cannot be uploaded, though the registry may be able to link to them from the original repository.（112） |
| 誤り | Missing layers cause the push to fail whenever the target registry is different from the source. | 96 |  |
| 誤り | Missing layers are skipped, and the push always finishes with an incomplete image in the target. | 96 |  |

- 和訳（直したもの）：正解「欠けているレイヤーはアップロードできないが、ターゲットのレジストリがソースからマウントできる場合がある。」

**Q538**（3 問目・推論・(a)）比 1.21 → 0.95。正解を削った

- 設問：What can be inferred about running a lazily pulled image?
- 根拠の引用（直していない）：For example, the stargz snapshotter keeps the data it fetches in its own cache.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | The missing content is uploaded to the registry whenever the image runs. | 72 |  |
| 誤り | The content store is always filled in as soon as the container finishes starting. | 81 |  |
| 誤り | The snapshotter deletes fetched data after each run, so nothing is kept. | 72 |  |
| 正解 | Fetched data may stay only in the snapshotter's cache, not the content store. | 77 | The data may remain only in the snapshotter's own storage, so the content store can still lack it.（98） |

- 和訳（直したもの）：正解「取得したデータは、コンテンツストアではなくスナップショッタのキャッシュにだけ残ることがある。」

#### #2081 Images and layers

**Q515**（1 問目・要旨・(a)）比 1.32 → 0.88。正解を削った

- 設問：What is the main purpose of this passage?
- 根拠の引用（直していない）：A Docker image is built up from a series of layers.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 正解 | It explains image layers and the writable layer that a container adds. | 70 | It explains how a Docker image consists of stacked layers and how a container adds its own writable layer.（106） |
| 誤り | It compares different storage drivers and recommends the fastest one. | 69 |  |
| 誤り | It explains how to write a Dockerfile that produces the smallest possible image. | 80 |  |
| 誤り | It describes how to copy files from a Docker client into a running container. | 77 |  |

- 和訳（直したもの）：正解「イメージのレイヤーと、コンテナが加える書き込み可能なレイヤーを説明している。」

**Q518**（4 問目・推論・追加）比 1.19 → 0.91。正解を削った

- 設問：What can be inferred about deleting a file inside a running container?
- 根拠の引用（直していない）：All changes made to the running container, such as writing new files, modifying existing files, and deleting files, are written to this thin writable container layer.

| | 選択肢（直した後） | 文字数 | 直す前（直したものだけ） |
| --- | --- | --- | --- |
| 誤り | Writing a new file in a running container changes the last layer of the image. | 78 |  |
| 誤り | Changes made in a running container are saved by rebuilding the Dockerfile. | 75 |  |
| 誤り | The container layer is read-only, just like the layers beneath it. | 66 |  |
| 正解 | Deleting it does not shrink the image layers under the container layer. | 71 | Deleting a file inside a running container does not make the underlying image layers smaller.（93） |

- 和訳（直したもの）：正解「削除しても、コンテナレイヤーの下にあるイメージのレイヤーは小さくならない。」

