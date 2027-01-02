# M9-R7 公開中の本文と設問の手直し（M9-R6 の 48 本の外）の一覧

読解の監査（`content/audit/reading-2027-01-02.md`）の imo 2〜6 と nit のうち、M9-R6 の 48 本の外の公開中 149 本（版 `2026-12-27.2`〜`.4`）を直した。直したのは作者の DB（`tech-english_dev_e142`。オーナーの `tech-english_dev` を読むだけで写したもの）だけで、オーナーの DB には何も書いていない（`import:passages` の計画を `--apply` なしで流しただけ）。取り込みは統括がする。

## 結論

- **54 本を直し、公開をやめたものは 0 本**。e142 の公開中は 197 本のまま（Easy 88 → 83・Normal 92 → 96・Hard 17 → 18）
- **語義の設問で長さの目立つもの**（正解がほかのどれより 2 割以上長いか短い）：149 本で **30 問（長い 21・短い 9）→ 0 問**。197 本全体では 174 問中 11 問（6.3%）で、11 問とも M9-R6 の 48 本の側（完了条件の 10% 以下は、R6 の直しの前から満たす）
- **体験用に出る Easy**：78 本 → 73 本。平均の文が 20 語以上のものは 4 本 → **0 本**（いちばん長いのは #2868 の 18.7 語）
- **空の見出し・リンクの題の残り・裸の URL・重なる段落**：149 本で **0**（下の「探し方」の当たりで残るものは誤検出）。重なる段落の組 (119,203)(552,1065)(1062,1101)(1869,1931) は、どれも片方が 48 本の側で、M9-R6 で扱う。(1062,1101) と (1869,1931) は監査に無い組
- G2（統括が頼んだ別のモデル）は 3 回。1 回目 39 / 39・2 回目 5 / 5 が正解と一致し、別解 0。指摘で直した設問は下の「G2 の結果」
- 取り込みの計画（オーナーの DB、`--apply` なし）：11 ソース unchanged・新しいタグ無し・`insert 0, replace 54, unchanged 0, skip 0`・正解が長さで目立つ設問の警告 (none)
- **#1048 は 145 語**になった（宣伝・推薦の言葉と裸の URL を外したため。本文候補の下限の 200 語を下回る）。まとまりはあるので公開を続け、M9-R5 の補充で入れ替える候補にする（統括と合意）

## 直し方

- admin の問題の編集（`POST /api/admin/passage/:id/unpublish` → `PUT /api/admin/passage/:id` → `POST …/publish`）で直した。正解の位置は変えていない。公開し直すと `published_at` カラムが今の時刻になるので、直す前の値に SQL で戻した
- ブロックの数と種類は PUT で変えられないので、変える 6 本（968・990・1048・1650・1930・3564）は M9-R1a と同じく SQL でブロックを入れ替え、根拠と用語集のブロックの番号を付け直してから PUT した。外したブロックにあった用語集の語は消した
- PUT は `word_count` カラムを数え直さないので、本文を直した件は passage-extractor と同じ数え方で数え直し、制限時間を計算式で計算し直した（1048・1166・1650・2081・2145・2482・2721・3401・5930 で変わった）
- 段落の番号が変わった 990・1048・3564 は、設問文・和訳・解説の「paragraph N」「段落 N」を今の番号に直した。54 本すべてで、設問文の段落の番号が根拠の段落と合い、解説の段落の番号が本文の範囲にあることを確かめた

## 件ごとの直し

### 本文（抽出の崩れ・コードの抜け・案内の段落）

| ID | 直したこと |
| --- | --- |
| 1930 | 定義の一覧 12 ブロック（「kube-apiserver : …」など）を箇条書きの項目にし、「語 : 説明」を「語: 説明」にした（和訳も）。P2「Here's a brief overview of the main components:」→「The sections below give a brief overview of the main components.」、P3・P9 に主語（These components …）を足した。P12 の「Read Container Runtimes to learn more.」を外した。Q2・Q3 の根拠の引用を合わせ、Q3 語義の C を copies data from に |
| 968 | 中身の無い見出し「In production」を外した（見出しには番号が付かないので段落の番号は変わらない）。P14「You could also use `from starlette.websockets import WebSocket`.」→「Instead of importing `WebSocket` from FastAPI, you could also use …」。Q2 語義の C を complicated → safe に |
| 990 | 平らになった入れ子の「Uvicorn:」「Starlette:」「FastAPI:」の 3 段落を見出しにした（段落 11 以降が 1〜3 ずつ詰まる）。題 Benchmarks → FastAPI Benchmarks and Speed。Q3 語義の誤りを長く、Q5 の誤りを正解と同じ形にした（G2） |
| 524 | P16 のリンクの題「Ambiguous `default` import from CJS modules - Bundling CJS \| Rolldown」を「See Rolldown's docs about ambiguous `default` imports from CJS modules for more details.」に（和訳も）。用語集 Ambiguous → ambiguous。**難易度 Normal → Hard**（CJS の相互運用の条件を正確に追う本文。平均の文 18.4 語）。題 → Vite Migration: Lightning CSS and CommonJS Interop。Q2 語義の C を improve → improve on に |
| 3401 | P1 のリンクの文字だけの文「Read How Pods handle problems with containers to learn more.」を外した |
| 1048 | 裸の URL だけの P1・P2 と、「Opinions」の節（推薦の言葉 4 段落）を外した（284 → 145 語）。段落の番号を合わせ、Q1 の解説から推薦の言葉を指す文を外した。Q3 語義の誤りの長さを合わせた |
| 2284 | P18 の引用の裸の URL（See https://vite.dev/guide/troubleshooting.html#…）を外した |
| 3564 | P3（IRC とメーリングリストの案内）を外した。題 → Writing Exporters: Maintainability and Purity |
| 203 | 本文が指すコードが無い：P2 に「今の `index` を普通のローカル変数に入れておく」を足し、P3 を「Its `handleClick` event handler updates the local variable `index` when the button is clicked.」に（和訳も）。Q3 語義の C を delete → discard に |
| 2145 | P6 をコードを見ずに読める文に書き換えた（`realInputRef` が実際の DOM ノードを持ち、`useImperativeHandle` が `focus` だけのオブジェクトを親に渡す）。用語集 holds → hold。**難易度 Easy → Normal**。Q2 の根拠の引用を合わせ、誤りを正解と同じ形にした（G2） |
| 2595 | P5「This example uses a manifest…」→「The following example uses a manifest for a `Pod` named `counter`, …」 |
| 1051 | 最後の段落に「without type hints, the editor cannot tell what type `first_name` is」を足した |
| 1650 | P1「configure it」→「configure CORS」。続きの無い最後の段落「The middleware responds to two particular types of HTTP request...」を外した。**難易度 Easy → Normal**。Q3 の根拠の引用を合わせ、誤りを正解と同じ形にした（G2） |
| 1676 | P17「You could also use `from starlette.requests import Request`.」→「Instead of importing `Request` from FastAPI, you could also use …」 |
| 1710 | P1「understand what all that is」→「understand what the `password` flow is」 |
| 2883 | P5・P6 に、抜けたコードの代わりの例（`router = APIRouter()`・`@router.get("/users/")`）を足した |
| 2932 | P1「Again, just with that same Python type declaration」→「Just by declaring the path parameter with a Python type」。題 → Path Parameters: Documentation and Route Order |
| 2963 | P8「This example might seem verbose. … we are mixing」→「The full code of this tutorial might seem verbose. … it mixes」。Q2 の根拠の引用を合わせた |
| 5930 | 平らになった入れ子とリンクの題：P2 を「in two ways:」に、P3「GUI」→「In the GUI, there are two places to look:」、P6 の閉じない括弧とリンクの題「Environment Variables - Default Environment Variables」を外し、P12 の「Also see our CI Environment Overview - …」を外した。**難易度 Easy → Normal**（平均の文 22.7 語） |
| 2234・2459 | リンクの題「See The `public` Directory」「See Guide - Composables」を文に |

### 難易度と題

| ID | 直したこと |
| --- | --- |
| 2721・2482 | 難易度 Easy → Normal（平均の文 24.7・20.9 語） |
| 551 | 題 Releases → Vite Releases: Release Cycle and Supported Versions |
| 4058 | 題 Statements → DuckDB Transaction Statements |
| 5463 | 題 Secrets → DuckDB Secrets and Prepared Statements |
| 2237 | 題 appType → Vite Options: appType, devtools, and tsconfig |
| 1990 | 題 Compose Watch versus bind mounts → Compose Watch: Path Rules and Bind Mounts |

### 設問

| ID | 直したこと |
| --- | --- |
| 203 Q2 | main_idea → detail。設問文を「According to the passage, what is the `useState` Hook for?」に（和訳も） |
| 3583 Q2 | main_idea → detail。選択肢を、本文の言い回しの写しと単純な反転でない形にした（G2）。FAQ の寄せ集めなので、公開は続ける |
| 3656 Q1 | 「なぜ」を問う detail → inference（本文は「勧める」とも「場所に依存しない」とも書かず、段落 4 の事実から導く）。設問文の recommend → suggest … as an alternative to（G2）。選択肢を正解と同じ形にした（G2） |
| 2081 | 298 語で 4 問 → Q4 を外して 3 問。Q4 は Q2 と同じ「消しても下のレイヤーは小さくならない」を問い、A・B が削除の話になっていなかった（A・B の直しはこれで要らない） |
| 1166 | 300 語で 4 問 → Q3（語義 provides → offers。基本の語で、誤りが読まずに退けられる）を外して 3 問 |
| 2381 Q3 | 4 つの選択肢の共通の頭「A crash that happens every time the app starts would usually be」を設問文に移した（和訳も） |

### 語義の設問の長さ

次の 30 問で、誤りの選択肢の長さを正解に合わせた（正解の位置は変えない。解説の誤りの語も合わせた）。正解の文を変えたのは 2466 だけ（use → adopt。誤りに employ の別の意味の hire を入れるため）。

149 Q3・203 Q3・524 Q2・968 Q2・990 Q3・1025 Q3・1048 Q3・1137 Q2・1157 Q2・1650 Q2・1658 Q3・1726 Q3・1869 Q3・1891 Q3・1930 Q3・2016 Q3・2070 Q2・2165 Q3・2173 Q3・2392 Q3・2466 Q3・2678 Q3・2866 Q3・3623 Q3・3630 Q3・3656 Q3・3675 Q3・3824 Q3・5443 Q3・5463 Q2

## 直さなかったもの

| ID | 理由 |
| --- | --- |
| 1704・1716 | 入れ子の箇条書きが平らになっているが、「語: 説明」の形で読める |
| 2912・2918・2962 | FastAPI の tutorial でコードが無いが、コードを前提にした文が無く、本文がまとまる |
| 552・3698 | 最初の見出しの直後が見出し。文書の題と最初の節の見出しで、M9-R1a と同じく残す |
| 2973 | P14 の `http://127.0.0.1:8000/docs` は手順の一部（監査でも問題なし） |
| 1658 P25・P27 の版の食い違い（0.95.0 と 0.95.1）、990 P11・1650 P9 の読みにくい言い回し | 原文のままで、設問に関わらない（G2 の英語の指摘） |

## G2 の結果

- 1 回目（39 問・34 本。直した設問と、根拠のブロックの文を変えた設問）：39 / 39 が正解と一致、別解 0。形で当てられる 5 問（2145 Q2・3656 Q1・1650 Q3・3583 Q2・990 Q5）の誤りを、本文の事実から作ったニアミスで、正解と同じ長さ・同じ形（理由つき・対比・「how to … and what …」）に直した。3656 Q1 の設問文の recommend を直した
- 2 回目（その 5 問）：5 / 5 が一致、別解 0。3583 Q2 は C が本文の言い回しの写しで A がその反転のため「対の片方」で絞れる、D が本文を読まずに消せる、との指摘で、4 つとも「It is built for X, while Y.」の形にして C を本文の言い換えにした。1650 Q3 の C（独自のミドルウェア。見出しと矛盾して消せる）を `max_age` の話に、990 Q5 の B（Uvicorn より速い。本文を読まずに消せる）を「Starlette と公平に比べられる相手」に替えた
- 3 回目（その 3 問）：統括に頼んだ（結果で食い違えば追いのコミットで直す）
- 語義の設問は、辞書の第一義で決まるものが多い（解き手の指摘）。M9-R7 の範囲の外で、M9-R4 の判定と同じ扱い

## 探し方

- 149 本のブロックを機械で探し、当たったものを本文・設問・用語集と読み比べた：中身の無い見出し（見出しの次が見出しか本文の終わり）、inline code の外の URL、「:」で終わる段落の次がコード・箇条書き・引用でない、「 : 」の定義の一覧、below・above・following・this example・the code などの語、リンクの題の形（「 - 」「 \| 」・文の途中の大文字の The）、IRC・mailing list などの案内の語、ほかの本文と 12 語以上同じ文（197 本で）
- 語義の長さは、前後の空白を除いた選択肢の文字数で、正解 × 100 ≥ ほかのどれよりも長い × 120（長い）、正解 × 120 ≤ ほかのどれよりも短い × 100（短い）
- 平均の文は、段落と引用のブロックを文（`.!?` の後の空白と大文字）に分けた語数の平均（監査と同じ）

## 取り込みの後に published_at を戻す SQL

`import:passages --apply` は置き換えた本の `published_at` カラムを取り込みの時刻にする。新着順の並びを変えないよう、`--apply` の後にオーナーの DB で流す（値は写した時点のオーナーの DB のもの）。

取り込みが `published_at` カラムを今の時刻にするのは、読み上げの音声のタスクに本文が変わった本を作り直させるため（音声は `passage_audios` テーブルの `updated_at` カラムが `published_at` より前の本を作り直し、それまでは ready として返さない）。音声の行がある本で戻すと、古い本文の音声が ready のまま残るので、音声の行が無い本だけを戻す（写した時点のオーナーの DB には、54 本とも音声の行が無い）。

```sql
UPDATE passages AS p SET published_at = v.published_at::timestamp
FROM (VALUES
  (149, '2026-12-27T02:13:10.448'),
  (203, '2026-12-27T02:13:10.448'),
  (524, '2026-12-27T02:13:10.448'),
  (551, '2026-12-27T02:13:10.448'),
  (968, '2026-12-27T02:13:10.448'),
  (990, '2026-12-27T02:13:10.448'),
  (1025, '2026-12-27T02:13:10.448'),
  (1048, '2026-12-27T02:13:10.448'),
  (1051, '2026-12-27T02:13:10.448'),
  (1137, '2026-12-27T02:13:10.448'),
  (1157, '2026-12-27T02:13:10.448'),
  (1166, '2026-12-27T02:13:10.448'),
  (1650, '2026-12-27T02:13:10.448'),
  (1658, '2026-12-27T02:13:10.448'),
  (1676, '2026-12-27T02:13:10.448'),
  (1710, '2026-12-27T02:13:10.448'),
  (1726, '2026-12-27T02:13:10.448'),
  (1869, '2026-12-27T02:13:10.448'),
  (1891, '2026-12-27T02:13:10.448'),
  (1930, '2026-12-27T02:13:10.448'),
  (1990, '2026-12-27T02:13:10.448'),
  (2016, '2026-12-27T02:13:10.448'),
  (2070, '2026-12-27T02:13:10.448'),
  (2081, '2026-12-27T02:13:10.448'),
  (2145, '2027-01-01T19:12:30.152'),
  (2165, '2027-01-01T19:12:30.152'),
  (2173, '2027-01-01T19:12:30.152'),
  (2234, '2027-01-01T19:12:30.152'),
  (2237, '2027-01-01T19:12:30.152'),
  (2284, '2027-01-01T19:12:30.152'),
  (2381, '2027-01-01T16:22:16.661'),
  (2392, '2027-01-01T16:22:16.661'),
  (2459, '2027-01-01T19:12:30.152'),
  (2466, '2027-01-01T19:12:30.152'),
  (2482, '2027-01-01T19:12:30.152'),
  (2595, '2027-01-01T19:12:30.152'),
  (2678, '2027-01-01T16:22:16.661'),
  (2721, '2027-01-01T19:12:30.152'),
  (2866, '2027-01-01T19:12:30.152'),
  (2883, '2027-01-01T19:12:30.152'),
  (2932, '2027-01-01T19:12:30.152'),
  (2963, '2027-01-01T19:12:30.152'),
  (3401, '2027-01-01T16:22:16.661'),
  (3564, '2027-01-01T16:22:16.661'),
  (3583, '2027-01-01T16:22:16.661'),
  (3623, '2027-01-01T16:22:16.661'),
  (3630, '2027-01-01T19:12:30.152'),
  (3656, '2027-01-01T19:12:30.152'),
  (3675, '2027-01-01T16:22:16.661'),
  (3824, '2027-01-01T16:22:16.661'),
  (4058, '2027-01-01T16:22:16.661'),
  (5443, '2027-01-01T19:12:30.152'),
  (5463, '2027-01-01T19:12:30.152'),
  (5930, '2027-01-01T19:12:30.152')
) AS v(id, published_at)
WHERE p.id = v.id AND p.status = 'published'
  AND NOT EXISTS (SELECT 1 FROM passage_audios AS a WHERE a.passage_id = p.id);
```

## 書き出し

- `m9-r7-export.json`（54 本・11 ソース。sha256 の先頭 `8805755e0cf7f323`）。e142 から `export:passages --passage-ids=<54 本>` で書き出した
- 作者の DB で bob として 6 本（2381・1930・990・3583・5930・1048）を開始して解き、提出した。6 本とも結果の画面に移り、`reading_attempts` テーブルで全問正解（3/3・3/3・5/5・3/3・3/3・3/3）、ブラウザのコンソールの error 0
