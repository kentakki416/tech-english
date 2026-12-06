# step6: 章末テスト（M3-6）

> **実装（#216）で変えたこと（`relaunch/decisions.md` の D92）**：この設計書の下の記述より、次を正とする。(1) `loading.tsx` は置かず、無い章の 404 は目次と問題で決め、自分の結果だけを `Suspense` で読む（D85 (1)・D86 (1)）。(2) 3 つの部品に `initialAnswer` を足さず、`restoreExerciseDraft` で答えから途中の値に戻す。(3) 始める前の「3 / 9 まで答えています」は「9 問中 3 問に答えています」。(4) 上部バーの「3 / 9」は今の問題の番号（答えた数は下の線と番号のタブの点）。(5) 640px 未満は、答えている間の前後のボタンと、結果の主要ボタン・「もう一度受ける」を `page-bottom` で下端に張り付かせる。(6) 送れなかった後は答えを固定し、同じ答えで送り直させる。(7) 合格の印がまだでユニットを終えたときの文の 2 文目は「ボードに戻ると、進んだマスを確かめられます」。(8) 採点できたら Server Action で `refresh()` を呼び、400・404 のときは `updateTag("grammar-content")` で教材のキャッシュを捨てる（`revalidatePath` は呼ばない）。(9) 端末の保存に受け始めたときの問題の印を添え、教材が直った後の保存からは「続きから」を出さない。(10) 節を全部終えて章末テストが未受験の章を、文法の一覧の「続きから」に出す（D86 (2)）

> **着手の前に決めること（#190 の相互レビュー、`relaunch/decisions.md` の D78 (2)）**：この画面に `loading.tsx` を置くと、Next.js は骨組みを先に流すので、無い章・節の URL の `notFound()` が HTTP の 404 ではなく「200 + `noindex` の meta」になる（ログインの後の画面〈M1-9〉では受け入れた）。`/grammar` 以下はログインしなくても開く公開のページで、検索の結果に出るかに効く。推奨：公開の中身（目次・章・節・章末テストの問題）は教材のカタログから `generateStaticParams` で作り、`dynamicParams = false` にして、無い章・節は描く前に 404 にする（中身は 1 時間のキャッシュで、章と節の数が決まっているため）。ログインした人の進み・最高点だけを、ページの中の `Suspense` で別に読み、その部分にだけ骨組みを出す（`loading.tsx` はページ全体に置かない）。404 ではなく「200 + `noindex`」で足りるとするなら、そう決めた理由をこの設計書に書く。決めるのはこの step を書き直す人（M3-3 の作者）とディレクタ。下書きの章を出し分ける（M3-9）ので、`generateStaticParams` の章の一覧は本番では公開した章だけになることも確かめる

`/grammar/[chapterKey]/test` に章末テストの画面を作る。始める前（問題の数・所要時間・最高点・前回の結果）→ 答えている（1 問ずつ、正誤は出さない、番号のタブで前の問題に戻れる）→ 採点（全問そろったら `POST /api/grammar-progress/tests/:chapterKey`）→ 結果（正答数・正答率・合格の印・得た XP・ルミ・マスの進み・問題ごとの ✓ / ✕ と解説）。テストの画面はナビを出さず、読解の解答と同じ専用の上部バーにする（README の未決 11）。

仕様は README の [章末テスト](../README.md#章末テスト) と [必要な画面の「章末テスト」](../README.md#章末テスト-1)、判断は未決 6（全問に答えて採点したら完了、70% 以上は合格の印）・11（ナビを出さない）の推奨で書く。問題の部品（4 択・並べ替え・穴埋め）は M3-5 のものを使う。

web だけの step。api（M3-10）の契約を使うだけ。ログインしていないときの「ログインして章末テストを受ける」は M3-8。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [使う API](#使う-api)
- [依存](#依存)
- [画面の構成](#画面の構成)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
  - [参考のサービスとの比較](#参考のサービスとの比較)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| URL | ファイル | 内容 |
| --- | --- | --- |
| `/grammar/[chapterKey]/test` | `app/grammar/[chapterKey]/test/page.tsx`（Server。M1-5 の `(with-nav)` の外）→ `GrammarTestRunner`（Client） | 新規。始める前・答えている・結果 |

ナビを出さない画面は、読解の解答（`app/attempts/[id]`）と同じく route group の外に置く。節のページ（`app/(with-nav)/grammar/[chapterKey]/[sectionName]`）と同じ URL の下にあるが、`test` は決まった名前のセグメントなので `[sectionName]` より先に選ばれる（節の名前に `test` は使えない。README の解説書の構造）。`next build` でルートの衝突が出ないことを確かめる。

### 呼び出す API

| API | 呼ぶ場所 | 呼び方 | 認証 |
| --- | --- | --- | --- |
| `GET /api/grammar` | page.tsx | `grammarContentApi.getCatalog`（キャッシュ。章の番号・名前・次の章） | 不要 |
| `GET /api/grammar/tests/:chapterKey`（M3-9） | page.tsx | `grammarContentApi.getTest`（キャッシュ） | 不要 |
| `GET /api/grammar-progress/tests/:chapterKey`（M3-10） | page.tsx | `grammarProgressApi.getTest`（最高点・合格・前回の結果） | 必須 |
| `GET /api/user` | page.tsx | `getUser`（端末に保存する答えのキーにユーザーの ID を入れる） | 必須 |
| `GET /api/user/stats` | page.tsx | `getUserStats`（結果の XP の累計） | 必須 |
| `POST /api/grammar-progress/tests/:chapterKey`（M3-10） | `actions.ts` | `submitGrammarTestAction` → `grammarProgressApi.submitTest` | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/app/grammar/[chapterKey]/test/page.tsx`（新規） | 中身・自分の結果・ユーザー・統計を並べて取り、`GrammarTestRunner` を描く |
| `apps/web/src/app/grammar/[chapterKey]/test/actions.ts`（新規） | `submitGrammarTestAction` |
| `apps/web/src/app/grammar/[chapterKey]/test/loading.tsx`（新規） | 上部バーと始める前のカードの骨組み |
| `apps/web/src/features/grammar/grammar-content.api.ts` | `getTest`（M3-4 で作っていなければ足す） |
| `apps/web/src/features/grammar/grammar-progress.api.ts` | `getTest`・`submitTest` を足す |
| `apps/web/src/features/grammar/test-flow.ts`（新規） | 純関数：未回答の数・採点できるか・採点できない理由・送る答えの並び・点数の書き方・結果のルミの反応・結果の主要ボタン・端末の答えが新しいか |
| `apps/web/src/features/grammar/test-progress-storage.ts`（新規） | 端末（localStorage）に答えている途中の答えを保存する・読む・消す |
| `apps/web/src/features/grammar/exercise-text.ts` | `restoreReorderPlacement`（保存した並びからチップの添字を戻す）を足す |
| `apps/web/src/features/xp/xp-labels.ts` | 変えない（章末テストの 2 つの名前は M3-10 で足した。初めての採点の正解は「正解 N 問」、2 回目からは「最高点の更新 N 問」） |
| `apps/web/src/components/features/grammar/GrammarTestRunner.tsx`（新規） | 画面の全体と状態（始める前・答えている・送信中・結果） |
| `apps/web/src/components/features/grammar/GrammarTestTopBar.tsx`（新規） | 専用の上部バー（やめる・章の名前・n / N・効果音・採点する・進みの線） |
| `apps/web/src/components/features/grammar/GrammarTestIntro.tsx`（新規） | 始める前のカード |
| `apps/web/src/components/features/grammar/GrammarTestAnswering.tsx`（新規） | 答えている画面（番号のタブ・問題のカード・前後と採点のボタン・採点できない理由・ショートカット） |
| `apps/web/src/components/features/grammar/GrammarTestResult.tsx`（新規） | 結果（M2-7 の `CompletionHero` に札 3 つ〈正解・得た XP・時間〉・合格の印・マスの進み・「次は」を渡し、主要ボタンと問題ごとの結果を続ける） |
| `apps/web/src/features/learning-reward/path-progress.ts`・`PathProgressNote.tsx`（M3-5 のファイルに足す） | 合格の印がまだでユニットのマスが埋まったときの文（`isTestPassed`。D80 (5)） |
| `apps/web/src/components/features/grammar/GrammarTestResultList.tsx`・`GrammarTestResultItem.tsx`（新規） | 問題ごとの結果の一覧と 1 問。結果と、始める前の「前回の結果を見る」の両方で使う |
| `apps/web/src/components/features/grammar/ExerciseResultDetails.tsx`（新規） | 正誤・正しい答え・解説・よくある間違い。M3-5 の `ExerciseFeedback` から切り出し、帯と結果の一覧で共有する |
| `apps/web/src/components/features/grammar/ExerciseFeedback.tsx` | 中身を `ExerciseResultDetails` に置き換える（見た目は変えない） |
| `apps/web/src/components/features/grammar/ChoiceExercise.tsx`・`ReorderExercise.tsx`・`FillBlankExercise.tsx` | `initialAnswer`（前の問題に戻ったときに選んだ答えを出す）を足す。章末テストの 4 択も M3-5 の `orderChoices`（`features/grammar/choice-order.ts`）で利用者と設問で決まる順に並べ、答えは元の番号で送る（D73） |
| `GrammarTestResultItem.tsx` の 4 択の行 | 結果の選択肢も、答えたときと同じ `orderChoices` の順で出す（答えたときと結果で並びが変わると、どれを選んだか追えない） |
| `apps/web/test/**` | 下の [テスト](#テスト) |
| `docs/screenshots/web-grammar-chapter-test/` | after（新規の画面） |

## 使う API

### `GET /api/grammar-progress/tests/passive-voice`

2 回受けて、最高点が 7 / 9 のとき。

```json
{
  "best_correct_count": 7,
  "chapter_key": "passive-voice",
  "exercise_count": 9,
  "is_passed": true,
  "last_submission": {
    "correct_count": 6,
    "exercise_count": 9,
    "is_passed": false,
    "results": [
      {
        "answer": { "choice_index": 2, "type": "choice" },
        "exercise_key": "deprecated-meaning",
        "result": {
          "correct_answer": { "choice_index": 1, "type": "choice" },
          "explanation_ja": "is deprecated は「非推奨になっている」という状態を表す受動態。…",
          "is_correct": false,
          "mistake_ja": "…"
        }
      }
    ],
    "submitted_at": "2026-12-04T09:12:03.120Z"
  },
  "submission_count": 2
}
```

（`results` は 9 つ。上は 1 つまで）。まだ受けていなければ `best_correct_count` と `last_submission` が null、`submission_count` が 0、`is_passed` が false。`is_passed` は最高点の合格、`last_submission` の `exercise_count`・`is_passed` はその採点の時点の問題の数と合格（「前回 6 / 9」の分母は `last_submission.exercise_count`。教材の更新で問題の数が変わっても前回の採点の数で出す）。

### `POST /api/grammar-progress/tests/passive-voice`

```json
{
  "active_seconds": 512,
  "answers": [
    { "answer": { "choice_index": 1, "type": "choice" }, "exercise_key": "deprecated-meaning" },
    { "answer": { "tokens": ["The", "token", "was", "rejected"], "type": "reorder" }, "exercise_key": "token-rejected-order" },
    { "answer": { "text": "is required", "type": "fill_blank" }, "exercise_key": "field-required" }
  ],
  "client_activity_id": "0c7e5f2a-9b14-4d36-8a1e-2f6b3c9d4e51"
}
```

（`answers` は全問。上は 3 つまで）

```json
{
  "best_correct_count": 8,
  "correct_count": 8,
  "exercise_count": 9,
  "is_best_passed": true,
  "is_first_submission": false,
  "is_passed": true,
  "results": [
    {
      "answer": { "choice_index": 1, "type": "choice" },
      "exercise_key": "deprecated-meaning",
      "result": { "correct_answer": { "choice_index": 1, "type": "choice" }, "explanation_ja": "…", "is_correct": true, "mistake_ja": "…" }
    }
  ],
  "rewards": {
    "path": { "completed_tiles": [] },
    "streak": { "current": 5, "is_first_of_day": false },
    "xp": { "breakdown": [{ "amount": 2, "count": 1, "kind": "grammar_test_correct_answers" }], "earned": 2 }
  }
}
```

| 状況 | api | action の返す値 | 画面 |
| --- | --- | --- | --- |
| 正常（初めて・受け直し・送り直し） | 200（送り直しは 1 回目と同じ返事） | `{ response, status: "submitted" }` | 結果 |
| 全問そろっていない・設問の中身が変わった | 400 | `{ status: "invalid" }` | 「問題が更新されました。ページを読み込み直してください」と「読み込み直す」 |
| テストが無い（下書きで隠れた） | 404 | `{ status: "invalid" }` | 同上 |
| api に届かない | ― | `{ status: "failed" }` | 「採点できませんでした」と「もう一度送る」（同じ `client_activity_id`） |

M3-7b の後は、現在地のマスがこの章末テストなら `rewards.path.completed_tiles`（埋まったマスの配列。D34 (3)）に章末テストのマスが入る（全問に答えて採点したら、正誤を問わず埋まる。README の未決 6）。O16 でボードは文法の章の 1 本道になり（`relaunch/decisions.md` の D68）、章末テストのマスはユニットの最後（報酬のマス。蛍籠）なので、ここで埋まるとユニットの完了になる。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M3-10 | `GET`・`POST /api/grammar-progress/tests/:chapterKey` と `submitGrammarTestRequestSchema`・`submitGrammarTestResponseSchema`・`getGrammarTestProgressResponseSchema` | 前提 |
| M3-9 | `GET /api/grammar/tests/:chapterKey` と `getGrammarTestResponseSchema` | 前提 |
| M3-5 | `ChoiceExercise`・`ReorderExercise`・`FillBlankExercise`・`ExercisePrompt`・`InlineCodeText`・`ExerciseFeedback`・`exercise-text.ts`・`ChoiceOption`・`playCorrect` / `playWrong` は使わない（テストの間は正誤を出さない） | 前提 |
| M3-4・M3-3 | `grammar-toc.ts`（`buildGrammarChapterHref`・`buildGrammarTestHref`・次の章）・`grammar-content.api.ts` | 前提 |
| M2-4・M2-7 | `CompletionStats`・`CompletionStatCard`・`describeXpBreakdownSummary`（M2-4）、`CompletionHero`・`completion-reaction.ts` の `LumiReactionContent`・`describeWrongAnswersLink`・`playChime`（M2-7） | 前提。M2-7 の props の名前が違えばそれに合わせる |
| M3-5 | `PathProgressNote`（D34 (3) で埋まったマスの配列 `completedTiles` を受ける形）・`features/learning-reward/path-progress.ts`（`ResultLink`・`BOARD_HREF`） | 前提（O16 で M2-7 から M3-5 に移した。D71 (3)） |
| M1-3 | `Button`・`ButtonLink`・`ProgressBar`・`Keycap`・`SoundEffectToggle` | 前提 |

## 画面の構成

README の [必要な画面の「章末テスト」](../README.md#章末テスト-1) を正にする。ここでは区画の中の並び・状態・キーボードを足す。

### 上部バー（`GrammarTestTopBar`）

読解の解答（`SolvingScreen` の上部バー）と同じ作り：高さ 56px、`canvas` の地、下に 2px の進みの線。

| 位置 | 中身 |
| --- | --- |
| 左 | 「← やめる」（章のトップ `/grammar/[chapterKey]` へ。`title` は「答えはこの端末に 24 時間保存されます」）。結果の画面では「← 章のトップへ」 |
| 中（768px 以上） | 「第 6 章 受動態 章末テスト」 |
| 右 | 答えているときだけ「3 / 9」（Rubik、`tabular-nums`）、`SoundEffectToggle`（アイコンだけ、44px）、1024px 以上で primary（sm）「採点する」（全問そろうまで押せない） |
| 下の線 | 答えた数 / 全問の割合で `primary` の線。読み上げには出さない（数は右の「3 / 9」と番号のタブで伝える） |

ナビ（サイドバー・下のタブ）は出さない。ルミ・XP・広告は結果でだけ出す（B8）。

### 始める前（`GrammarTestIntro`）

| 部分 | 中身 |
| --- | --- |
| 見出し | 「第 6 章 受動態」の下に h1「章末テスト」 |
| 中身 | 「9 問」「約 10 分」、「全問に答えると採点できます。正答 70% 以上で合格の印が付きます」（70% は api の値ではないので、文は README の仕様の文として出す。数で判定しない） |
| 自分の結果 | 受けたことがあれば「最高点 7 / 9」と合格の印（✓ 合格 / 「合格の印はまだです」）、「前回 6 / 9（12 月 4 日）」と ghost「前回の結果を見る」（押すと下に `GrammarTestResult` を前回の結果だけで出す。XP・ルミ・マスは出さない）。受けたことが無ければ「まだ受けていません」 |
| 端末に途中の答えがある | 「3 / 9 まで答えています」と primary（lg）「続きから」、secondary「最初から」（端末の答えを消して始める） |
| 無い | primary（lg）「始める」 |
| 補足 | 「答えている途中の答えは、この端末に 24 時間保存されます」 |

### 答えている

```mermaid
flowchart TB
  tabs["番号のタブ（1〜9。答えた印・いまの問題）"]
  card["問題のカード（暗い地）<br/>出どころの札・問い・答える部品<br/>正誤は出さない"]
  nav["前の問題 / 次の問題（J / K）<br/>最後の問題で全問そろえば：採点する（Enter）"]
  blocker["採点できない理由：あと 2 問答えると採点できます"]
  tabs --> card --> nav --> blocker
```

| 部分 | 中身 |
| --- | --- |
| 番号のタブ | 44px 四方のボタンを横に並べ、はみ出したら横にスクロール（スマホ）。答えた問題は下に藤色の点、いまの問題は `raised` の地と `aria-current="step"`。名前は「問 3（回答済み）」 |
| 問題のカード | M3-5 の `ExercisePrompt` と形式ごとの部品（`feedback` に null を渡すので正誤を出さない）。前に答えた問題に戻ると、選んだ答えが出ている（`initialAnswer`） |
| 下のボタン | secondary「前の問題」（`Keycap` K）・「次の問題」（`Keycap` J）。最後の問題で全問そろっていれば primary（lg）「採点する」、そろっていなければ押せない見た目と理由の 1 行（「あと 2 問答えると採点できます」。未回答の番号のタブに移るリンクを添える：「問 4 へ」） |
| 送信中 | 「採点する」を `isBusy`、文言「採点しています」。答えの部品と番号のタブを押せなくする |
| 送れなかった | 「採点できませんでした。通信を確かめてもう一度送ってください」と secondary「もう一度送る」 |
| 問題が更新された（400・404） | 「問題が更新されました。ページを読み込み直してください」と「読み込み直す」 |

### 結果（`GrammarTestResult`）

問題を解いた後の画面の完了の区画（[relaunch/design/completion-screen.md](../../../relaunch/design/completion-screen.md) の「章末テストの結果」。D80 (4)）。1〜6 を M2-7 の `CompletionHero` で作り、読解の結果・節の完了と同じ形にする。

| 順 | 中身 |
| --- | --- |
| 1 | ルミの反応（`resolveGrammarTestReaction`：全問正解 `celebrate`、合格 `cheer`、合格の印がまだは `oops` からうなずいて `encourage`） |
| 2 | 見出しと一言：全問正解「全問正解」「6 章 命令文をすべて身に付けました」、合格「合格です」「6 章 命令文の章末テストに合格しました」、合格の印がまだ「おつかれさまでした」「解説を読んで、もう一度挑戦しましょう」 |
| 3 | 札 3 つ：「正解」8 / 9（補足に正答率「89%」と合格の札「✓ 合格」。まだなら「56%」だけ）・「得た XP」+46（ユニットを終えたら補足「ユニット +20」）・「時間」9:44（補足「目安 10 分」）。下に内訳の 1 行（0 なら M2-4 の「この回で得た XP はありません」）。点数・正答率・合格の札は札の中に入れ、別の見出しにしない |
| 4 | 最高点を更新したら「最高点を更新しました」。合格の印がまだなら、札の下に「合格の印はまだです」の枠の札と「間違えた 4 問の解説を見る」（押すと問題ごとの結果の最初の間違いへ送る） |
| 5 | その日の最初の学習なら「連続 N 日目」（`CompletionHero`） |
| 6 | `PathProgressNote`（マスの進みだけ）。ユニットの最後で合格していれば「ユニットを完了しました」。**合格の印がまだでマスが埋まったときは「6 章のマスをすべて終えました」「合格の印は、もう一度受けるといつでも付けられます。ボードに戻ると、次の章へ進みます」**（「ユニットを完了しました」と「合格の印はまだです」を並べない。D80 (5)） |
| 7 | 「次は 7 章 受動態 の 7-1 から」（次の章が無ければ出さない）→ 主要ボタン 1 つ（`resolveTestResultActions`：マスが埋まったら「ボードに戻る」、埋まらなければ次の章があれば「次の章へ」、無ければ「章のトップへ」）と secondary「もう一度受ける」 |
| 8 | 「問題ごとの結果」：問題ごとに `<details>`。間違えた問題は開いた状態、正解した問題はたたむ。`summary` は「問 3 ✕」と問いの 1 行。中身は答えの部品の押せない表示（M3-5 の部品に `feedback` を渡す）と `ExerciseResultDetails` |

- 採点の直後だけ動かす（同じ画面の中で出すので URL の印は要らない。D80 (7)）。1.5 秒以内に出終わり、押せば最後の状態まで飛ぶ（M2-7）
- 全問正解と合格のときに短い 1 音（M2-7 の `playChime`。効果音の設定で止まる。D80 (6)）
- 結果を出したら画面の一番上にスクロールする。見出しへのフォーカスは `CompletionHero` が移す
- 前回の結果を見るとき（始める前の「前回の結果を見る」）は、点数と 8 だけを出す（区画は出さない）
- 合格の印がまだでもマスが埋まりユニットの完了になる決まり（先へ進めなくしない）はそのまま（D80 (5)）。ボードの蛍籠のお祝いも同じにするかは、M2-6 の判定で録画を見て決める

### 幅ごと

| 幅 | 違い |
| --- | --- |
| 1024px 以上 | 本文の列は最大 720px で中央。上部バーに「採点する」 |
| 640〜1023px | 同じ列。上部バーの「採点する」は出さず、最後の問題の下のボタンだけ |
| 640px 未満 | 列は画面幅（左右 16px）。番号のタブは横にスクロール。下のボタンは幅いっぱい |

### キーボード

| キー | 働き | 効く場所 |
| --- | --- | --- |
| `1`〜`4` | 4 択の選択肢を選ぶ | 答えているとき（入力欄の外） |
| `J` / `K` | 次の問題 / 前の問題 | 答えているとき（入力欄の外） |
| `Enter` | 次の問題へ（答えていれば）。最後の問題で全問そろっていれば採点する | 答えているとき。穴埋めの入力欄の中でも（変換中は除く） |
| `Enter` / `Space`・`Backspace` | 並べ替えのチップ（M3-5 と同じ） | 並べ替えの問題 |
| `Tab` | 番号のタブ・問題・下のボタンの順 | どこでも |

ショートカットは画面の `keydown` で受ける（テストの画面は問題を解くだけの画面なので、読解の解答の `useAttemptShortcuts` と同じ受け方でよい）。入力欄の中の文字は奪わない（`isEditableTarget`）。

## 処理フロー

### 画面の状態

```mermaid
stateDiagram-v2
  state "始める前" as Intro
  state "答えている" as Answering
  state "送信中" as Submitting
  state "結果" as Result
  [*] --> Intro
  Intro --> Answering: 始める（新しい client_activity_id）
  Intro --> Answering: 続きから（端末の答えと client_activity_id）
  Answering --> Answering: 答える・問題を移る（端末に保存）
  Answering --> Submitting: 採点する（全問そろっている）
  Submitting --> Result: 200（端末の答えを消す）
  Submitting --> Answering: 失敗（もう一度送る）
  Result --> Answering: もう一度受ける（新しい client_activity_id）
```

### 採点する

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant R as GrammarTestRunner（Client）
    participant L as localStorage
    participant S as actions.ts（Server Action）
    participant API as Express API

    U->>R: 始める
    R->>R: client_activity_id を作る
    loop 問題ごと
        U->>R: 答える・移る
        R->>L: 答え・いまの番号・秒数・client_activity_id を保存
    end
    U->>R: 採点する（全問そろっている）
    R->>S: submitGrammarTestAction(chapterKey, { active_seconds, answers, client_activity_id })
    S->>API: POST /api/grammar-progress/tests/:chapterKey
    API-->>S: 正答数・合格・最高点・問題ごとの結果・rewards
    S-->>R: { response, status: "submitted" }
    R->>L: 消す
    R-->>U: 結果（点数・合格・XP・ルミ・マス・問題ごとの解説）
```

### 処理の流れ

1. page.tsx は `chapterKey` を見て、目次・テストの問題（キャッシュ）と、自分の結果・ユーザー・統計を並べて取る。テストが無い（404）か、目次にその章が無ければ `notFound()`
2. `GrammarTestRunner` は端末に保存した途中の答え（`readGrammarTestProgress`）を読み、`isGrammarTestProgressFresh`（24 時間以内で、問題のキーが今の問題とそろう）なら始める前に「続きから」を出す
3. 「始める」は新しい `client_activity_id`（`crypto.randomUUID()`）と空の答えで、「続きから」は保存した値で答えている状態にする。`useActiveSeconds` は答えている間だけ進め、保存した秒数から続ける
4. 答え・いまの番号が変わるたびに、答え・番号・秒数・`client_activity_id`・保存した時刻を端末に保存する
5. 「採点する」は全問そろっているときだけ押せる（`canSubmitGrammarTest`）。答えを問題の順に並べ（`buildTestSubmitAnswers`）、Server Action を呼ぶ
6. `submitted` なら端末の答えを消し、結果を出す。`failed` なら同じ `client_activity_id` と答えで送り直せるようにする（api は 1 回目と同じ返事を返す）。`invalid` なら読み込み直しを案内する
7. 「もう一度受ける」は答えを消し、新しい `client_activity_id` で答えている状態にする

## 設計方針

- **テストの間は正誤を出さない**（README の章末テスト）。M3-5 の部品に `feedback` として null を渡し、`playCorrect`・`playWrong` も鳴らさない（選ぶ・置く音だけ）
- **採点はまとめて 1 回**。答えは 1 問ずつ api に送らない（章末テストは最後にまとめて採点する仕様。api の記録も採点 1 回で 1 行）
- **途中の答えは端末に 24 時間保存する**。M3 では api に途中を記録しない（README の記録の持ち方は採点だけ）。読解の解答の途中経過（`features/attempt/attempt-progress.ts`）と同じく localStorage に保存し、閉じても続きから受けられる。キーにユーザーの ID と章のキーを入れ、同じ端末でほかの人の答えを出さない。問題のキーが今の問題とそろわない（教材が直った）保存は捨てる
- **二重に採点しない**。`client_activity_id` はテストを始めたときに 1 つ作り、送り直しでも同じ値を送る（api が 1 回目と同じ返事を返す）。送信中は「採点する」を `isBusy` にし（C2・D28）、答えの部品も押せなくする
- **合格の判定を web でしない**。合格の印（「✓ 合格」・「合格の印はまだです」・マスの文の `isTestPassed`）は api の `is_best_passed`（最高点の合格。受け直して下回っても合格のまま）、この回の点に結びつくもの（ルミの反応・チャイム・間違えた問題の案内）は `is_passed`（この回の合格）。始める前の「正答 70% 以上で合格」は仕様の説明の文で、判定には使わない（R5・F6。「あと何問で合格」は出さない。出すなら api に合格に要る正解の数を返してもらう）
- **XP の重みを web に書かない**。結果の XP は `rewards.xp` をそのまま描く（M2-4 の札と内訳の行）。「ユニット +20」も内訳の `unit_completed` の `amount` をそのまま出す。累計はページを開いたときの累計に得た XP を足す
- **ナビを出さない**（README の未決 11）。テストは問題を解くだけの画面で、読解の解答と同じく専用の上部バーにする。やめると章のトップへ戻る（答えは端末に残る）
- **前に戻れる**（Duolingo と違い、テストなので見直しを許す）。番号のタブで移り、答えを変えられる
- **結果の問題ごとの表示は、M3-5 の部品の押せない表示を使う**。正誤・正しい答え・解説・よくある間違いは `ExerciseResultDetails` にまとめ、節の帯と同じ文と見た目にする
- 結果の後に `router.refresh()` も `revalidatePath` も呼ばない。章のトップ・章の一覧は cookie を読む動的な画面で、開き直せば新しい最高点が出る（`revalidatePath` は中身のキャッシュも捨てる。M3-5 の設計方針と同じ）

## 対応内容

### `apps/web/src/features/grammar/test-flow.ts`（新規）

```ts
import type { GrammarAnswer, LearningActivityRewards } from "@repo/api-schema"

import { BOARD_HREF, type ResultLink } from "@/features/learning-reward/path-progress"
import type { LumiReactionContent } from "@/features/learning-reward/completion-reaction"

export const GRAMMAR_TEST_PROGRESS_TTL_MS = 24 * 60 * 60 * 1000

export type GrammarTestAnswers = Readonly<Record<string, GrammarAnswer>>

export type GrammarTestSubmitAnswer = {
  answer: GrammarAnswer
  exercise_key: string
}

export type TestResultActions = {
  primary: ResultLink
  secondary: ResultLink[]
}

export const countUnansweredTestExercises = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): number =>
  exerciseKeys.filter(key => answers[key] === undefined).length

export const canSubmitGrammarTest = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): boolean =>
  exerciseKeys.length > 0 && countUnansweredTestExercises(exerciseKeys, answers) === 0

export const describeTestSubmitBlocker = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): string | null => {
  const unanswered = countUnansweredTestExercises(exerciseKeys, answers)
  return unanswered === 0 ? null : `あと ${unanswered} 問答えると採点できます`
}

export const findFirstUnansweredIndex = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): number | null => {
  const index = exerciseKeys.findIndex(key => answers[key] === undefined)
  return index === -1 ? null : index
}

export const buildTestSubmitAnswers = (exerciseKeys: readonly string[], answers: GrammarTestAnswers): GrammarTestSubmitAnswer[] =>
  exerciseKeys.flatMap(key => {
    const answer = answers[key]
    return answer ? [{ answer, exercise_key: key }] : []
  })

export const formatTestScore = ({ correctCount, exerciseCount }: { correctCount: number, exerciseCount: number }): string =>
  `${correctCount} / ${exerciseCount}`

export const formatTestRate = ({ correctCount, exerciseCount }: { correctCount: number, exerciseCount: number }): string =>
  exerciseCount === 0 ? "0%" : `${Math.round((correctCount / exerciseCount) * 100)}%`

export const resolveGrammarTestReaction = ({
  chapterLabel,
  correctCount,
  exerciseCount,
  isPassed,
}: {
  /**
   * 「6 章 命令文」
   */
  chapterLabel: string
  correctCount: number
  exerciseCount: number
  isPassed: boolean
}): LumiReactionContent => {
  if (exerciseCount > 0 && correctCount === exerciseCount) {
    return { alt: "全問正解して跳ねて喜ぶルミ", heading: "全問正解", message: `${chapterLabel}をすべて身に付けました`, motion: "celebrate" }
  }
  if (isPassed) {
    return { alt: "合格して跳ねて喜ぶルミ", heading: "合格です", message: `${chapterLabel}の章末テストに合格しました`, motion: "cheer" }
  }
  return { alt: "うなずいて手を握り、励ますルミ", heading: "おつかれさまでした", message: "解説を読んで、もう一度挑戦しましょう", motion: "encourage" }
}

export const describeNextChapterUp = (nextChapter: { number: number, title: string } | null): string | null =>
  nextChapter === null ? null : `次は ${nextChapter.number} 章 ${nextChapter.title} の ${nextChapter.number}-1 から`

export const resolveTestResultActions = ({
  chapterHref,
  nextChapter,
  rewards,
}: {
  chapterHref: string
  nextChapter: ResultLink | null
  rewards: LearningActivityRewards
}): TestResultActions => {
  const afterTest = nextChapter ?? { href: chapterHref, label: "章のトップへ" }
  if (rewards.path.completed_tiles.length > 0) {
    return { primary: { href: BOARD_HREF, label: "ボードに戻る" }, secondary: [afterTest] }
  }
  return { primary: afterTest, secondary: nextChapter ? [{ href: chapterHref, label: "章のトップへ" }] : [] }
}

export const isNewGrammarTestBest = ({
  correctCount,
  previousBestCorrectCount,
}: {
  correctCount: number
  previousBestCorrectCount: number | null
}): boolean => previousBestCorrectCount !== null && correctCount > previousBestCorrectCount

export const isGrammarTestProgressFresh = ({
  exerciseKeys,
  now,
  savedAnswerKeys,
  savedAt,
}: {
  exerciseKeys: readonly string[]
  now: number
  savedAnswerKeys: readonly string[]
  savedAt: number
}): boolean =>
  now - savedAt < GRAMMAR_TEST_PROGRESS_TTL_MS && savedAnswerKeys.every(key => exerciseKeys.includes(key))
```

- `GRAMMAR_TEST_PROGRESS_TTL_MS` の上の `/** */` に「読解の解答の途中経過と同じ 24 時間。翌日に続きから受けても、前日に読んだ内容を忘れていない長さ」を書く
- `isGrammarTestProgressFresh` の上の `/** */` に「教材が直って問題のキーが変わった保存は、答えの並びがずれるので捨てる」を書く
- 「もう一度受ける」は `resolveTestResultActions` に入れない（リンクではなく状態を戻すボタンなので、`GrammarTestResult` が別に描く）

### `apps/web/src/features/grammar/test-progress-storage.ts`（新規）

`features/attempt/attempt-progress.ts` と同じ作り（版・形の検査・`try / catch`）。

```ts
import type { GrammarAnswer } from "@repo/api-schema"

const GRAMMAR_TEST_PROGRESS_KEY_PREFIX = "grammar-test-progress:"

const GRAMMAR_TEST_PROGRESS_VERSION = 1

export type GrammarTestProgress = {
  activeSeconds: number
  answers: Record<string, GrammarAnswer>
  clientActivityId: string
  currentIndex: number
  savedAt: number
  version: typeof GRAMMAR_TEST_PROGRESS_VERSION
}

export const buildGrammarTestProgressKey = (userId: number, chapterKey: string): string =>
  `${GRAMMAR_TEST_PROGRESS_KEY_PREFIX}${userId}:${chapterKey}`

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const isGrammarAnswer = (value: unknown): value is GrammarAnswer =>
  isRecord(value) && (
    (value.type === "choice" && typeof value.choice_index === "number")
    || (value.type === "reorder" && Array.isArray(value.tokens) && value.tokens.every(token => typeof token === "string"))
    || (value.type === "fill_blank" && typeof value.text === "string")
  )

const isGrammarTestProgress = (value: unknown): value is GrammarTestProgress =>
  isRecord(value)
  && value.version === GRAMMAR_TEST_PROGRESS_VERSION
  && typeof value.activeSeconds === "number"
  && isRecord(value.answers)
  && Object.values(value.answers).every(isGrammarAnswer)
  && typeof value.clientActivityId === "string"
  && typeof value.currentIndex === "number"
  && typeof value.savedAt === "number"

export const readGrammarTestProgress = (key: string): GrammarTestProgress | null => {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    return isGrammarTestProgress(parsed) ? parsed : null
  } catch {
    return null
  }
}

export const writeGrammarTestProgress = (key: string, progress: Omit<GrammarTestProgress, "version">): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify({ ...progress, version: GRAMMAR_TEST_PROGRESS_VERSION }))
  } catch {
    return
  }
}

export const clearGrammarTestProgress = (key: string): void => {
  try {
    window.localStorage.removeItem(key)
  } catch {
    return
  }
}
```

- ファイルの先頭の `/** */` に「ブラウザでだけ動かすので `server-only` を付けない。localStorage はプライベートブラウズや容量超過で例外になるため、読み書きはすべて `try / catch` で包み、失敗しても画面は動かす（保存できなくても受けられる）」を書く
- 答えの形の検査は、`grammarAnswerSchema.safeParse` が使えるならそれにする（`@repo/api-schema` の zod を web で使ってよい。手で書いた検査より正確）

### `apps/web/src/features/grammar/exercise-text.ts`（足す）

```ts
export const restoreReorderPlacement = (tokens: readonly string[], answerTokens: readonly string[]): number[] => {
  const used = new Set<number>()
  return answerTokens.flatMap(token => {
    const index = tokens.findIndex((candidate, candidateIndex) => candidate === token && !used.has(candidateIndex))
    if (index === -1) return []
    used.add(index)
    return [index]
  })
}
```

同じ語が 2 つあっても、前から順に使っていない添字を当てる（置いた順は答えの順のまま）。

### 3 つの部品の `initialAnswer`（M3-5 のファイルを変える）

| 部品 | 足す props | 初めの state |
| --- | --- | --- |
| `ChoiceExercise` | `initialAnswer?: GrammarAnswer \| null` | `initialAnswer?.type === "choice" ? initialAnswer.choice_index : null` |
| `ReorderExercise` | 同上 | `initialAnswer?.type === "reorder" ? restoreReorderPlacement(exercise.tokens, initialAnswer.tokens) : []` |
| `FillBlankExercise` | 同上 | `initialAnswer?.type === "fill_blank" ? initialAnswer.text : ""` |

`useState` の初めの値にだけ使う（問題を移るときは `key` で部品を作り直すので、props の変化を追わない）。M3-5 の節の確認問題は渡さない（null）。

### `apps/web/src/features/grammar/grammar-progress.api.ts`（足す）

```ts
getTest: async (chapterKey: string): Promise<GetGrammarTestProgressResponse> => {
  const raw = await apiClient.get<unknown>(`/api/grammar-progress/tests/${encodeURIComponent(chapterKey)}`)
  return getGrammarTestProgressResponseSchema.parse(raw)
},
submitTest: async (chapterKey: string, input: SubmitGrammarTestRequest): Promise<SubmitGrammarTestResponse> => {
  const raw = await apiClient.post<unknown>(`/api/grammar-progress/tests/${encodeURIComponent(chapterKey)}`, input)
  return submitGrammarTestResponseSchema.parse(raw)
},
```

オブジェクトのキーの順（`answer`・`complete`・`get`・`getSection`・`getTest`・`submitTest`）に並べる。`submitTest` の上の `/** */` に「`client_activity_id` で冪等なので、失敗したら同じ値で送り直してよい」。

### `apps/web/src/app/grammar/[chapterKey]/test/actions.ts`（新規）

```ts
"use server"

import {
  type SubmitGrammarTestRequest,
  submitGrammarTestRequestSchema,
  type SubmitGrammarTestResponse,
} from "@repo/api-schema"

import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { ApiClientError } from "@/libs/api-client"

export type SubmitGrammarTestActionResult =
  | { response: SubmitGrammarTestResponse, status: "submitted" }
  | { status: "failed" }
  | { status: "invalid" }

export const submitGrammarTestAction = async (
  chapterKey: string,
  input: SubmitGrammarTestRequest,
): Promise<SubmitGrammarTestActionResult> => {
  const parsed = submitGrammarTestRequestSchema.safeParse(input)
  if (!parsed.success) return { status: "invalid" }
  try {
    return { response: await grammarProgressApi.submitTest(chapterKey, parsed.data), status: "submitted" }
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 400 || error.status === 404)) return { status: "invalid" }
    return { status: "failed" }
  }
}
```

`revalidatePath` を呼ばない理由（[設計方針](#設計方針)）は、ファイルの先頭の `/** */` に 1 か所だけ書く。

### `apps/web/src/app/grammar/[chapterKey]/test/page.tsx`（新規）

```tsx
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"

import { GrammarTestRunner } from "@/components/features/grammar/GrammarTestRunner"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { buildGrammarChapterHref, findGrammarChapter, findNextGrammarChapter } from "@/features/grammar/grammar-toc"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"
import { ApiClientError } from "@/libs/api-client"
import { redirectIfSessionRejected } from "@/libs/session"

type Props = {
  params: Promise<{ chapterKey: string }>
}

const loadTest = cache(async (chapterKey: string) => {
  try {
    return await grammarContentApi.getTest(chapterKey)
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 400 || error.status === 404)) return null
    throw error
  }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapterKey } = await params
  const [catalog, test] = await Promise.all([grammarContentApi.getCatalog(), loadTest(chapterKey)])
  const chapter = findGrammarChapter(catalog, chapterKey)
  return { title: chapter && test ? `第 ${chapter.number} 章 ${chapter.title} 章末テスト` : "章末テストが見つかりません" }
}

export default async function GrammarChapterTestPage({ params }: Props) {
  const { chapterKey } = await params
  const [catalog, test] = await Promise.all([grammarContentApi.getCatalog(), loadTest(chapterKey)])
  const chapter = findGrammarChapter(catalog, chapterKey)
  if (!chapter || !test) notFound()

  const [user, progress, stats] = await Promise.all([
    getUser(),
    grammarProgressApi.getTest(chapterKey).catch(redirectIfSessionRejected),
    getUserStats().catch(() => null),
  ])
  const nextChapter = findNextGrammarChapter(catalog, chapterKey)

  return (
    <GrammarTestRunner
      chapterHref={buildGrammarChapterHref(chapterKey)}
      chapterLabel={`第 ${chapter.number} 章 ${chapter.title}`}
      nextChapter={nextChapter ? { href: buildGrammarChapterHref(nextChapter.key), label: "次の章へ" } : null}
      progress={progress}
      test={test}
      userId={user.id}
      xpTotal={stats?.xp.total ?? null}
    />
  )
}
```

- `findGrammarChapter`・`findNextGrammarChapter`・`buildGrammarChapterHref` は M3-4・M3-3 の `grammar-toc.ts` の関数（無いものはこの step で足す。名前は実装に合わせる）
- `loadTest` の 404 の見分け方は、M3-4 の `publicApiClient` が投げるエラーの形に合わせる（`ApiClientError` でなければその型で `status` を見る）
- `grammarProgressApi.getTest` の 401 は `redirectIfSessionRejected`、それ以外の失敗は `error.tsx` に任せる（受けられないので）
- ログインしていない人（M3-8 で `/grammar` が公開になった後）は、`getAccessToken()` が null のときに `getUser` を呼ばず、始める前の代わりに「ログインして章末テストを受ける」を出す（M3-8 で足す）

### `apps/web/src/components/features/grammar/GrammarTestRunner.tsx`（新規）

```tsx
"use client"

import { useEffect, useEffectEvent, useState } from "react"

import type { GetGrammarTestProgressResponse, GetGrammarTestResponse, GrammarAnswer } from "@repo/api-schema"

import {
  submitGrammarTestAction,
  type SubmitGrammarTestActionResult,
} from "@/app/grammar/[chapterKey]/test/actions"
import {
  buildGrammarTestProgressKey,
  clearGrammarTestProgress,
  type GrammarTestProgress,
  readGrammarTestProgress,
  writeGrammarTestProgress,
} from "@/features/grammar/test-progress-storage"
import { buildTestSubmitAnswers, canSubmitGrammarTest, isGrammarTestProgressFresh } from "@/features/grammar/test-flow"
import type { ResultLink } from "@/features/learning-reward/path-progress"
import { useActiveSeconds } from "@/libs/use-active-seconds"

import { GrammarTestAnswering } from "./GrammarTestAnswering"
import { GrammarTestIntro } from "./GrammarTestIntro"
import { GrammarTestResult } from "./GrammarTestResult"
import { GrammarTestTopBar } from "./GrammarTestTopBar"

type Session = {
  answers: Record<string, GrammarAnswer>
  clientActivityId: string
  currentIndex: number
  initialSeconds: number
}

type Phase = "answering" | "intro" | "result"

type SubmitStatus = "failed" | "idle" | "invalid" | "sending"

type SubmittedResult = Extract<SubmitGrammarTestActionResult, { status: "submitted" }>["response"]

export function GrammarTestRunner({
  chapterHref,
  chapterLabel,
  nextChapter,
  nextChapterUp,
  progress,
  test,
  userId,
  xpTotal,
}: {
  chapterHref: string
  chapterLabel: string
  nextChapter: ResultLink | null
  nextChapterUp: { number: number, title: string } | null
  progress: GetGrammarTestProgressResponse
  test: GetGrammarTestResponse
  userId: number
  xpTotal: number | null
}) {
  const storageKey = buildGrammarTestProgressKey(userId, test.chapter_key)
  const exerciseKeys = test.exercises.map(exercise => exercise.key)
  const [phase, setPhase] = useState<Phase>("intro")
  const [saved, setSaved] = useState<GrammarTestProgress | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>("idle")
  const [result, setResult] = useState<SubmittedResult | null>(null)
  const [bestBeforeSubmit, setBestBeforeSubmit] = useState(progress.best_correct_count)
  const [bestAfterSubmit, setBestAfterSubmit] = useState(progress.best_correct_count)
  const activeSeconds = useActiveSeconds({ initialSeconds: session?.initialSeconds ?? 0, isRunning: phase === "answering" })

  const loadSaved = useEffectEvent(() => {
    const stored = readGrammarTestProgress(storageKey)
    const isFresh = stored !== null && isGrammarTestProgressFresh({
      exerciseKeys,
      now: Date.now(),
      savedAnswerKeys: Object.keys(stored.answers),
      savedAt: stored.savedAt,
    })
    if (isFresh) setSaved(stored)
    else clearGrammarTestProgress(storageKey)
  })

  useEffect(() => {
    loadSaved()
  }, [])

  const start = (from: GrammarTestProgress | null) => {
    setSession(from
      ? { answers: from.answers, clientActivityId: from.clientActivityId, currentIndex: from.currentIndex, initialSeconds: from.activeSeconds }
      : { answers: {}, clientActivityId: crypto.randomUUID(), currentIndex: 0, initialSeconds: 0 })
    setSubmitStatus("idle")
    setResult(null)
    setBestBeforeSubmit(bestAfterSubmit)
    setPhase("answering")
  }

  const update = (next: Session) => {
    setSession(next)
    writeGrammarTestProgress(storageKey, {
      activeSeconds,
      answers: next.answers,
      clientActivityId: next.clientActivityId,
      currentIndex: next.currentIndex,
      savedAt: Date.now(),
    })
  }

  const submit = async () => {
    if (!session || submitStatus === "sending" || !canSubmitGrammarTest(exerciseKeys, session.answers)) return
    setSubmitStatus("sending")
    const response = await submitGrammarTestAction(test.chapter_key, {
      active_seconds: activeSeconds,
      answers: buildTestSubmitAnswers(exerciseKeys, session.answers),
      client_activity_id: session.clientActivityId,
    })
    if (response.status !== "submitted") {
      setSubmitStatus(response.status)
      return
    }
    clearGrammarTestProgress(storageKey)
    setSaved(null)
    setResult(response.response)
    setBestAfterSubmit(response.response.best_correct_count)
    setSubmitStatus("idle")
    setPhase("result")
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <GrammarTestTopBar
        answeredCount={session ? exerciseKeys.filter(key => session.answers[key] !== undefined).length : 0}
        canSubmit={session !== null && canSubmitGrammarTest(exerciseKeys, session.answers)}
        chapterHref={chapterHref}
        chapterLabel={chapterLabel}
        exerciseCount={exerciseKeys.length}
        isSubmitting={submitStatus === "sending"}
        phase={phase}
        onSubmit={() => void submit()}
      />
      <main className="mx-auto max-w-[720px] px-4 py-8 sm:px-6">
        {phase === "intro" && (
          <GrammarTestIntro chapterLabel={chapterLabel} progress={progress} saved={saved} test={test} onStart={start} />
        )}
        {phase === "answering" && session && (
          <GrammarTestAnswering
            session={session}
            submitStatus={submitStatus}
            test={test}
            onChange={update}
            onSubmit={() => void submit()}
          />
        )}
        {phase === "result" && result && (
          <GrammarTestResult
            activeSeconds={activeSeconds}
            chapterHref={chapterHref}
            chapterLabel={chapterLabel}
            nextChapter={nextChapter}
            nextChapterUp={nextChapterUp}
            previousBestCorrectCount={bestBeforeSubmit}
            result={result}
            test={test}
            xpTotal={xpTotal}
            onRetake={() => start(null)}
          />
        )}
      </main>
    </div>
  )
}
```

- `GrammarTestAnswering`（同じフォルダ。番号のタブ・問題のカード・下のボタン・ショートカット）を足す。変更のファイルの表に入れる
- `useActiveSeconds` は答えているときだけ進み、保存した秒数（`initialSeconds`）から続ける。`session` を作り直したときに `initialSeconds` が変わっても、フックの中の数は続く（保存した秒数は「続きから」のときだけ意味がある）。ずれが気になるなら、`GrammarTestAnswering` の中で `useActiveSeconds` を持ち、`session` ごとに作り直す（`key={session.clientActivityId}`）
- 端末の保存は描画の後（`useEffect` の中の `loadSaved`）に読む。サーバーの描画とハイドレーションで「続きから」の有無が食い違わないように、最初は「始める」で描き、読めたら「続きから」に変わる（始める前のカードの中だけが変わるので、ずれは小さい）
- 送信中は `GrammarTestAnswering` の答えの部品と番号のタブを押せなくする（`submitStatus === "sending"`）

### `apps/web/src/components/features/grammar/GrammarTestResult.tsx`（新規）

```tsx
"use client"

import type { GetGrammarTestResponse, SubmitGrammarTestResponse } from "@repo/api-schema"

import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { PathProgressNote } from "@/components/features/learning-reward/PathProgressNote"
import { Button, ButtonLink } from "@/components/ui/Button"
import {
  describeNextChapterUp,
  formatTestRate,
  isNewGrammarTestBest,
  resolveGrammarTestReaction,
  resolveTestResultActions,
} from "@/features/grammar/test-flow"
import type { ResultLink } from "@/features/learning-reward/path-progress"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"

import { GrammarTestResultList } from "./GrammarTestResultList"

export function GrammarTestResult({
  activeSeconds,
  chapterHref,
  chapterLabel,
  nextChapter,
  nextChapterUp,
  previousBestCorrectCount,
  result,
  test,
  xpTotal,
  onRetake,
}: {
  activeSeconds: number
  chapterHref: string
  chapterLabel: string
  nextChapter: ResultLink | null
  nextChapterUp: { number: number, title: string } | null
  previousBestCorrectCount: number | null
  result: SubmitGrammarTestResponse
  test: GetGrammarTestResponse
  xpTotal: number | null
  onRetake: () => void
}) {
  const score = { correctCount: result.correct_count, exerciseCount: result.exercise_count }
  const reaction = resolveGrammarTestReaction({ ...score, chapterLabel, isPassed: result.is_passed })
  const actions = resolveTestResultActions({ chapterHref, nextChapter, rewards: result.rewards })
  const isNewBest = isNewGrammarTestBest({ correctCount: result.correct_count, previousBestCorrectCount })
  const unitXp = result.rewards.xp.breakdown.find(item => item.kind === "unit_completed")
  const wrongItems = result.results.filter(item => !item.result.is_correct)
  const nextUp = describeNextChapterUp(nextChapterUp)

  const showWrongAnswers = () => {
    const first = wrongItems[0]
    if (!first) return
    const target = document.getElementById(`test-result-${first.exercise_key}`)
    target?.scrollIntoView({ behavior: "smooth", block: "start" })
    target?.querySelector("summary")?.focus({ preventScroll: true })
  }

  return (
    <div>
      <CompletionHero
        extra={(
          <div className="mt-5 space-y-4 text-left">
            {isNewBest && <p className="text-center text-[13px] font-bold text-fg">最高点を更新しました</p>}
            {!result.is_best_passed && (
              <p className="text-center">
                <span className="inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 text-xs font-bold text-fg-muted">合格の印はまだです</span>
              </p>
            )}
            <PathProgressNote completedTiles={result.rewards.path.completed_tiles} isTestPassed={result.is_best_passed} />
            {nextUp !== null && <p className="text-center text-[13px] text-fg-muted">{nextUp}</p>}
          </div>
        )}
        hasChime={result.is_passed}
        isAnimated
        reaction={reaction}
        streakDays={result.rewards.streak.is_first_of_day ? result.rewards.streak.current : null}
        wrongAnswers={result.is_passed ? null : { count: wrongItems.length, onShow: showWrongAnswers }}
      >
        <CompletionStats
          footnote={describeXpBreakdownSummary({
            breakdown: result.rewards.xp.breakdown,
            total: xpTotal === null ? null : xpTotal + result.rewards.xp.earned,
          })}
        >
          <CompletionStatCard
            format="count"
            label="正解"
            note={(
              <span className="inline-flex items-center gap-1.5">
                {formatTestRate(score)}
                {result.is_best_passed && <span className="rounded-full bg-primary px-1.5 font-bold text-on-primary">✓ 合格</span>}
              </span>
            )}
            order={0}
            suffix={` / ${result.exercise_count}`}
            tone="correct"
            value={result.correct_count}
          />
          <CompletionStatCard
            format="xp"
            label="得た XP"
            note={unitXp ? `ユニット +${unitXp.amount}` : undefined}
            order={1}
            tone="xp"
            value={result.rewards.xp.earned}
          />
          <CompletionStatCard format="duration" label="時間" note={`目安 ${test.minutes} 分`} order={2} tone="muted" value={activeSeconds} />
        </CompletionStats>
      </CompletionHero>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <ButtonLink href={actions.primary.href} size="lg" variant="primary">{actions.primary.label}</ButtonLink>
        <Button size="md" variant="secondary" onClick={onRetake}>もう一度受ける</Button>
        {actions.secondary.map(link => (
          <ButtonLink key={link.href} href={link.href} size="md" variant="ghost">{link.label}</ButtonLink>
        ))}
      </div>
      <GrammarTestResultList className="mt-12" results={result.results} test={test} />
    </div>
  )
}
```

- `activeSeconds` は `GrammarTestRunner` が採点に送った秒数（`active_seconds`）。`chapterLabel`（「6 章 命令文」）と `nextChapterUp`（次の章の番号と題。無ければ null）は page.tsx がカタログから渡す
- `test.minutes` は章末テストの目安の分（教材の `test.yaml` の `minutes`。M3-9 のレスポンスに無ければ、page.tsx がカタログから渡す）
- 「問題ごとの結果」の `GrammarTestResultItem` に `id={`test-result-${exercise_key}`}` と `scroll-mt-4` を足す（「間違えた N 問の解説を見る」の送り先）

- `previousBestCorrectCount` は、`GrammarTestRunner` が持つ受ける前の最高点（ページを開いたときの `progress.best_correct_count`。結果を出した後は `result.best_correct_count` に置き換えて、続けて受け直したときの比べる相手にする）
- `GrammarTestResultList`（同じフォルダ）は見出し「問題ごとの結果」と `<ol>` で、`GrammarTestResultItem` を並べる
- `GrammarTestResultItem` は `<details open={!item.result.is_correct}>`。`summary` は「問 3」と ✓ / ✕（`sr-only` で「正解」/「不正解」）と問いの 1 行。中身は M3-5 の部品に `feedback={{ answer: item.answer, exerciseKey: item.exercise_key, phase: "review", result: item.result }}` を渡した押せない表示と、`ExerciseResultDetails`。中身に無い問題（教材が直った）は問いを出さず、答えと結果だけ
- 前回の結果（始める前の「前回の結果を見る」）は、`last_submission.results` で `GrammarTestResultItem` の一覧と点数だけを出す（XP・ルミ・マス・主要ボタンは出さない）。`GrammarTestResult` に `isReviewOnly` を足すか、一覧の部分を `GrammarTestResultList` に切り出して両方から使う（切り出す方にする）

### `apps/web/src/features/learning-reward/path-progress.ts`・`PathProgressNote.tsx`（M3-5 のファイルに足す）

合格の印がまだでユニットのマスが埋まったときに、「ユニットを完了しました」と「合格の印はまだです」を並べない（D80 (5)）。`describeCompletedTiles` に `isTestPassed`（既定は true）を足し、`PathProgressNote` も同じ名前の prop をそのまま渡す。

```ts
export const describeCompletedTiles = (tiles: readonly CompletedTile[], { isTestPassed = true }: { isTestPassed?: boolean } = {}): PathNoteContent | null => {
  const unitCompletedTile = tiles.find(tile => tile.is_unit_completed)
  if (unitCompletedTile && !isTestPassed) {
    return {
      detail: "合格の印は、もう一度受けるといつでも付けられます。ボードに戻ると、次の章へ進みます",
      heading: `${unitCompletedTile.unit_title}のマスをすべて終えました`,
    }
  }
  // ここから下は M3-5 のまま
```

`path-progress.test.ts` に「合格の印がまだでユニットを終えたら、ユニットの完了と書かない」を足す。

### `apps/web/src/components/features/grammar/ExerciseResultDetails.tsx`（新規）

M3-5 の `ExerciseFeedback` の、ボタンとフォーカスを除いた中身（✓ / ✕ と見出し、「正しい答え：」、「解説：」、不正解のときだけ「よくある間違い：」）を、props `exercise`・`answer`・`result` で描く部品にする。`ExerciseFeedback` はこれを使って帯（地・左の線・「次の問題へ」・フォーカス）を描く。帯の中の `role="status"` は `ExerciseFeedback` に残す（結果の一覧では読み上げを流さない）。

### `apps/web/src/components/features/grammar/GrammarTestTopBar.tsx`（新規）

`SolvingScreen` の `<header>` と同じ作り（`h-14`・`border-b border-line`・`bg-canvas`・下に 2px の線）。左の「やめる」は `Link`（フォーカスの輪は `focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus`。`outline-none` を使わない。D26 (4)）、右の「採点する」は `Button`（sm、`hidden lg:inline-flex`、`disabled={!canSubmit}`、`isBusy={isSubmitting}`）。下の線の幅は `answeredCount / exerciseCount`（結果の画面では出さない）。

### `xp-labels.ts`

変えない。章末テストの 2 つの名前は M3-10 で足した（「章末テストを初めて採点」、正解は初めての採点で「正解 N 問」・2 回目からは「最高点の更新 N 問」）。

## 動作確認

### テスト

#### `apps/web/test/features/grammar/test-flow.test.ts`（新規）

```ts
import { describe, expect, it } from "vitest"

import {
  buildTestSubmitAnswers,
  canSubmitGrammarTest,
  describeNextChapterUp,
  describeTestSubmitBlocker,
  formatTestRate,
  GRAMMAR_TEST_PROGRESS_TTL_MS,
  isGrammarTestProgressFresh,
  resolveGrammarTestReaction,
  resolveTestResultActions,
} from "@/features/grammar/test-flow"

const KEYS = ["a", "b", "c"]

const choice = (index: number) => ({ choice_index: index, type: "choice" as const })

const rewardsWith = (completedTiles: { is_unit_completed: boolean, key: string, title: string, unit_title: string }[]) => ({
  path: { completed_tiles: completedTiles },
  streak: { current: 3, is_first_of_day: false },
  xp: { breakdown: [], earned: 0 },
})

describe("test-flow", () => {
  describe("正常系", () => {
    it("全問そろうと採点できる", () => {
      expect(canSubmitGrammarTest(KEYS, { a: choice(0), b: choice(1), c: choice(2) })).toBe(true)
    })

    it("送る答えは問題の順に並ぶ", () => {
      expect(buildTestSubmitAnswers(KEYS, { b: choice(1), a: choice(0), c: choice(2) }).map(item => item.exercise_key)).toEqual(KEYS)
    })

    it("全問正解は celebrate、合格は cheer、合格の印がまだは encourage で、見出しが替わる", () => {
      const chapterLabel = "6 章 命令文"
      expect(resolveGrammarTestReaction({ chapterLabel, correctCount: 9, exerciseCount: 9, isPassed: true })).toEqual(expect.objectContaining({ heading: "全問正解", message: "6 章 命令文をすべて身に付けました", motion: "celebrate" }))
      expect(resolveGrammarTestReaction({ chapterLabel, correctCount: 7, exerciseCount: 9, isPassed: true })).toEqual(expect.objectContaining({ heading: "合格です", motion: "cheer" }))
      expect(resolveGrammarTestReaction({ chapterLabel, correctCount: 6, exerciseCount: 9, isPassed: false })).toEqual(expect.objectContaining({ heading: "おつかれさまでした", motion: "encourage" }))
    })

    it("次の章があれば「次は」の文、無ければ null", () => {
      expect(describeNextChapterUp({ number: 7, title: "受動態" })).toBe("次は 7 章 受動態 の 7-1 から")
      expect(describeNextChapterUp(null)).toBeNull()
    })

    it("マスが埋まったら主要ボタンはボードに戻る、補助に次の章", () => {
      const actions = resolveTestResultActions({
        chapterHref: "/grammar/passive-voice",
        nextChapter: { href: "/grammar/prepositions", label: "次の章へ" },
        rewards: rewardsWith([{ is_unit_completed: true, key: "passive-voice.test", title: "第 6 章 章末テスト", unit_title: "受動態" }]),
      })
      expect(actions.primary).toEqual({ href: "/", label: "ボードに戻る" })
      expect(actions.secondary).toEqual([{ href: "/grammar/prepositions", label: "次の章へ" }])
    })

    it("正答率は四捨五入した百分率", () => {
      expect(formatTestRate({ correctCount: 7, exerciseCount: 9 })).toBe("78%")
    })
  })

  describe("異常系", () => {
    it("未回答があると採点できず、残りの数を出す", () => {
      expect(canSubmitGrammarTest(KEYS, { a: choice(0) })).toBe(false)
      expect(describeTestSubmitBlocker(KEYS, { a: choice(0) })).toBe("あと 2 問答えると採点できます")
    })

    it("問題が 0 問なら採点できない", () => {
      expect(canSubmitGrammarTest([], {})).toBe(false)
    })

    it("24 時間を過ぎた保存と、今の問題に無いキーを含む保存は使わない", () => {
      const now = 1_000_000_000
      expect(isGrammarTestProgressFresh({ exerciseKeys: KEYS, now, savedAnswerKeys: ["a"], savedAt: now - GRAMMAR_TEST_PROGRESS_TTL_MS })).toBe(false)
      expect(isGrammarTestProgressFresh({ exerciseKeys: KEYS, now, savedAnswerKeys: ["removed"], savedAt: now })).toBe(false)
    })
  })
})
```

ほかに：`resolveTestResultActions`（マスが埋まらず次の章あり → 主要が次の章・補助が章のトップ、次の章なし → 主要が章のトップ）、`findFirstUnansweredIndex`、`formatTestRate`（0 問）、`isNewGrammarTestBest`（初回・更新・同点・下回る）。

#### `apps/web/test/features/grammar/test-progress-storage.test.tsx`（新規。localStorage を使うので jsdom）

保存して読める、版が違う・壊れた JSON・答えの形が違う保存は null、消すと null、localStorage が例外を投げても読み書きが例外にならない（`vi.spyOn(Storage.prototype, "setItem")` で投げる）。

#### `apps/web/test/features/grammar/exercise-text.test.ts`（足す）

`restoreReorderPlacement`：同じ語が 2 つある並びで添字が前から順に当たる、知らない語は落ちる。

#### `apps/web/test/components/features/grammar/GrammarTestAnswering.test.tsx`（新規）

- 番号のタブで問題を移ると、前に選んだ答えが選ばれた状態で出る
- 全問そろうまで「採点する」が押せず、理由の文が出る
- `J` / `K` で問題を移り、`1` で 4 択を選べる（入力欄の中では `J` を奪わない）

### コマンド

```bash
pnpm --filter "web^..." build
pnpm --filter web test test/features/grammar test/components/features/grammar
pnpm --filter web typecheck
pnpm --filter web build
pnpm lint:fix
```

`pnpm --filter web build` は、`app/grammar/[chapterKey]/test` と `app/(with-nav)/grammar/[chapterKey]/[sectionName]` が衝突しないことの確かめ。

### D3 のシナリオ

前提：M3-10 までの api。ローカルは下書きが見える。`/api/dev/login?as=alice` でログイン。受動態の章（`passive-voice`、9 問）を使う。

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（初めて受ける） | alice、受動態の章末テストを受けていない | `/grammar/passive-voice/test` →「始める」→ 9 問に答える →「採点する」 | 始める前に「まだ受けていません」。答えている間はナビ・ルミ・XP が出ず、正誤も出ない。結果に点数・正答率・合格の印・ルミ・+XP（初めての採点と正解の数）。間違えた問題は開いた状態で解説とよくある間違い |
| 正常（受け直して最高点を更新） | alice、前回 6 / 9 | 「もう一度受ける」で 8 問正解 | 「最高点を更新しました」、XP は更新した 2 問の分だけ |
| 正常（受け直して下回る） | alice、最高点 8 / 9 | 5 問正解 | 合格の印は今回の点で決まらず api の `is_best_passed`（最高点で合格なら合格のまま。「合格の印はまだです」は出ない）。XP は 0（「この回で得た XP はありません」） |
| 正常（前回の結果を見る） | alice、受けたことがある | テストの画面を開き直し、「前回の結果を見る」 | 点数と問題ごとの結果だけ（XP・ルミ・主要ボタンなし） |
| 境界（途中でやめて続きから） | alice | 4 問答えて「やめる」→ 章のトップ → テストの画面を開く →「続きから」 | 「4 / 9 まで答えています」。続きから 5 問目、1〜4 問目の答えが残っている。番号のタブで戻ると選んだ答えが出る |
| 境界（最初から） | alice、端末に途中の答え | 「最初から」 | 答えが空で 1 問目から |
| 境界（24 時間を過ぎた保存） | alice | 端末の保存の `savedAt` を開発ツールで 25 時間前にして開く | 「続きから」が出ず「始める」 |
| 境界（未回答がある） | alice | 8 問だけ答えて最後の問題へ | 「採点する」が押せず「あと 1 問答えると採点できます」と「問 4 へ」 |
| 境界（合格ちょうど） | alice | 9 問中 7 問正解（70% 以上の最初の数） | 合格の印（api の判定） |
| 境界（全問正解） | alice | 9 問正解 | ルミ `celebrate`「全問正解です」 |
| 結果が章のトップと一覧に出る | alice、採点した後 | 「章のトップへ」→ `/grammar/passive-voice`、`/grammar` | 章のトップの章末テストのカードに最高点と合格の印。章の一覧のカードに合格の印 |
| 学習記録 | alice、今日まだ学んでいない | 採点する →「進捗」 | 学習カレンダーの今日が学習した日になり、学習時間が増える。結果に「連続 N 日目」 |
| エラー（送れない） | alice | 全問答えた後に api を止めて「採点する」→ api を起動して「もう一度送る」 | 「採点できませんでした」と「もう一度送る」。送り直すと結果。DB の `grammar_activities` の `test` の行は 1 つだけ |
| エラー（問題が更新された） | alice | 答えている途中で、ローカルの教材の章末テストの問題を 1 つ消して api を作り直し、「採点する」 | 「問題が更新されました。ページを読み込み直してください」 |
| キーボードだけ | alice | マウスを使わずに始めて、`1`〜`4`・`J` / `K`・`Enter`・並べ替えのキーで採点まで | 結果まで行ける。フォーカスの輪が見える |
| マスが埋まる（M3-7b の後） | alice、現在地が `passive-voice.test` のマス | 採点する | 「マスを 1 つ進めました」（ユニットの最後なら「ユニットを完了しました」）、主要ボタン「ボードに戻る」 |
| 存在しない章 | alice | `/grammar/no-such-chapter/test` | 404 |
| 375px | alice | 375×667 で始める〜結果 | 番号のタブが横にスクロールし、画面ははみ出さない。下のボタンは幅いっぱい |

記録を戻す SQL（dev の DB）：

```sql
DELETE FROM grammar_activities
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')
  AND section_key = 'passive-voice.test';

DELETE FROM grammar_section_progress
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')
  AND section_key = 'passive-voice.test';
```

端末の途中の答えは、開発ツールの localStorage で `grammar-test-progress:` で始まるキーを消す。

スクリーンショット（`docs/screenshots/web-grammar-chapter-test/`、1280px と 375px）：始める前（初めて・受けたことがある・続きから）、答えている（4 択・並べ替え・穴埋め、未回答があって採点できない）、結果（合格・不合格・全問正解）、前回の結果。動き：結果のルミと XP の数が増える動き（M2-4 の動き。通常と reduced motion）の GIF（D4）。

### 参考のサービスとの比較

品質ゲートの C-2「練習」「結果・完了」。PR では Duolingo のレッスン（とテスト）、TryHackMe のルームの問題と完了（分析チームの資料の画面）と並べて判定を埋める。

| 観点 | 参考 | tech-english | 判定の見込み |
| --- | --- | --- | --- |
| ★ 答えた直後に正誤と解説が出る | （章末テストは仕様で最後にまとめる） | 採点の直後に全問の正誤と、間違えた問題の解説を開いた状態で | 同等（テストとしての仕様。PR に理由を書く） |
| ★ 今が何問目か（n / N）と残り | Duolingo の進み具合のバー | 上部バーの「3 / 9」と進みの線、番号のタブの答えた印、採点できない理由の残りの数 | 上回る |
| ★ キーボードだけで最後まで終えられる | Duolingo の web | `1`〜`4`・`J` / `K`・`Enter` | 同等 |
| 正誤は色と印の両方 | 緑 / 赤と記号 | ✓ / ✕ と「正解」「あなたの回答」、`sr-only` の「正解」/「不正解」 | 同等 |
| 途中でやめても答えた分が残る | TryHackMe は答えた問題が残る、Duolingo は最初から | 端末に 24 時間保存し、続きから | 同等 |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo の完了の XP・正答率・時間 | ルミ・見出しの下に正解（正答率と合格の札）・得た XP・時間の 3 つの札（M2-7 の完了の区画） | 同等 |
| ★ 次の行動が 1 つに決まっている | 「続ける」 | 主要ボタン 1 つ（ボードに戻る / 次の章へ / 章のトップへ） | 同等 |
| 解説・間違いに戻れる | Duolingo は間違いの見直し | 問題ごとの結果（間違いは開いた状態）、前回の結果を見る | 上回る |
| キャラクターの反応が結果に合っている | 結果に応じたキャラクター | 全問・合格・合格の印がまだで、ルミの動き（跳ねる・励ます）と見出しが替わる | 同等以上 |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 4 択の選択肢を利用者と設問で決まる順に出し、受け直しと結果でも同じ順。答えは元の番号で送り、結果の ✓ / ✕ が正しい選択肢に付く（D73） | D3 と、開発ツールの通信の `choice_index` |
| 章の全節から出題される（ロードマップ） | 出題は api の章末テストの問題（教材の `test.yaml`。章の全節の内容から 8〜10 問）。D3 の「初めて受ける」で 9 問すべてを出す |
| 結果が章のトップと進捗に出る（ロードマップ） | D3 の「結果が章のトップと一覧に出る」と「学習記録」（4 機能の到達度は M6-4） |
| ★ 全問に答えるまで採点できず、採点したら完了（README の未決 6） | `test-flow.test.ts`・D3 の「未回答がある」 |
| ★ 途中でやめても答えた分が残る（C-2「練習」） | D3 の「途中でやめて続きから」 |
| ★ 送り直しで採点が 2 回にならない | D3 の「送れない」と DB の行の数 |
| ★ テストの間にナビ・ルミ・XP・正誤を出さない（B8・README の未決 11） | スクリーンショット |
| ★ 結果が読解の結果と同じ完了の区画の形で、1.5 秒以内に出終わり押せば飛ぶ。合格の印がまだでマスが埋まったとき、「ユニットを完了しました」と「合格の印はまだです」を並べない。全問正解と合格のときだけ 1 音（D80 (4)〜(6)。C8・C9） | 合格・全問正解・合格の印がまだ（ユニットの最後）のスクリーンショットと録画（D4。通常と reduced motion、375px と 1280px） |
| ★ C-2「練習」「結果・完了」の比較表に「劣る」が無い | 上の表を PR に |
| ★ mobile の型チェックが通る | `pnpm typecheck` |

## 次の step での利用

- **M3-8**：ログインしていないとき、始める前の代わりに問題の数・所要時間と「ログインして章末テストを受ける」を出す（`getUser` を呼ばない）
- **M3-7b**：結果の主要ボタンが `rewards.path.completed_tiles` で「ボードに戻る」になる（作り済み。M3-7b の後に D3 の「マスが埋まる」を確かめ直す）。ユニットの完了で、ホームのボードの蛍籠が開く（M2-6）
- **M5-4**：Pro の章で Free の人が「始める」を押したときの鍵（`grammar_chapter_locked` の 403）と案内
- **M6-5**：学習履歴に章末テストの採点を出す
