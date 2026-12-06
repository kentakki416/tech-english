# step5: 確認問題と節の完了（M3-5）

> **M3-5e で変えたこと（`relaunch/decisions.md` の D106 (3)）**：この設計書の下の穴埋めの記述（画面の構成の「幅は 12ch 以上で入力に合わせて広がる」、`FillBlankExercise.tsx` の `size={Math.max(12, shownText.length + 2)}`、「送るのは入力のまま」）より、次を正とする。(a) 入力欄の `size` は `exercise-text.ts` の `calculateFillBlankInputSize` で決める。字数を数えるときに East Asian Width が F / W の文字（全角の英数字・空白・かな・漢字など）を 2 字に数え、下限 12 字・余白 2 字は今のまま（全角 1 字は `size` の約 1.5 字分の幅で描かれるため）。`ｈａｓ　ｂｅｅｎ　ｄｅｌｅｔｅｄ` のような全角の答えも、打っている間と採点の後のどちらでも全体が見える。半角の答えの幅は変わらない。(b) かな・漢字・和文の記号（U+3001〜U+303F）を含む答えは、`buildGrammarAnswer` が null を返して送らない（`listJapaneseInputCharacters`。NFKC でならしてから見るので、全角の空白〈U+3000〉は空白になって当たらず、半角カナはかなになって当たる）。節の確認問題は「答える」を押せず（Enter でも送らない）、ボタンの横の理由を「「。」は日本語の文字です。英字で入力してください」（当たった文字を 3 字まで。4 字以上は「「い」「か」「っ」などは…」）にし、入力欄の `aria-describedby` でもつなぐ。穴埋めの Enter で止めたときは理由を画面に入れる（`scrollIntoView`。375px では下のタブの裏に隠れることがあるため。4 択・並べ替えの選ぶ前の Enter ではスクロールしない）。章末テスト（step6）は、その問題を未回答のままにし、入力欄の下に同じ理由を出す（入力欄の `aria-describedby`。Enter で止めたときは理由を画面に入れる）。api は今のまま不正解として採点する（400 にすると古い web から送った答えが記録されなくなるため）。(c) `@repo/grammar-content` の build で、穴埋めの `accepted` にかな・漢字・和文の記号を書くと `accepted_japanese` のエラーで止める（(b) で web が送らない答えを正解にしないため）

節のページ（M3-4）の末尾の枠（`GrammarExerciseSlot`）を、確認問題を 1 問ずつ解く区画（`GrammarExerciseArea`）に差し替える。答えるとすぐ下の帯に正誤・正しい答え・解説（間違えたときはよくある間違いも）を出し、全問に 1 回答えたら、1 回目に間違えた問題だけをもう一度出す。条件がそろったら「この節を完了する」で完了し、得た XP・ルミの反応・「マスを 1 つ進めました」・連続 N 日目と、主要ボタン 1 つ（ボードに戻る / 次の節へ / 章末テストへ）を出す。目次に完了と途中の印を付ける。4 択の選択肢は新しい共通の部品 `components/ui/ChoiceOption.tsx` にし、M3-11 で読解の解答にも使う（D23 (1)）。

仕様は README の [確認問題](../README.md#確認問題)・[節の完了](../README.md#節の完了)・[節のページ](../README.md#節のページ)、設計は [web の作り](../README.md#web-の作り)・[節の完了の判定](../README.md#節の完了の判定)。判断は README の未決 4（完了の条件）・7（空所の無い 4 択・句読点つきのチップ）・8（ヒント）・11（ナビは畳んだまま出す）の推奨で書く。

web だけの step。api（M3-2）の契約を使うだけで、api・DB は変えない。ログインしていないときの確認問題の区画（見本の 1 問と「ログインして確認問題を解く」）は M3-8。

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

| URL | ファイル | この step で変わること |
| --- | --- | --- |
| `/grammar/[chapterKey]/[sectionName]` | `app/(with-nav)/grammar/[chapterKey]/[sectionName]/page.tsx`（Server）→ `GrammarExerciseArea`（Client） | 確認問題を解ける。節を完了できる。目次に完了・途中の印 |

### 呼び出す API

| API | 呼ぶ場所 | 呼び方 | 認証 |
| --- | --- | --- | --- |
| `GET /api/grammar/sections/:sectionKey`（M3-9） | page.tsx | `grammarContentApi.getSection`（キャッシュ。M3-4 のまま） | 不要 |
| `GET /api/grammar-progress`（M3-2） | page.tsx | `grammarProgressApi.get`（目次の印） | 必須 |
| `GET /api/grammar-progress/sections/:sectionKey`（M3-2） | page.tsx | `grammarProgressApi.getSection`（答えた問題・完了の状態） | 必須 |
| `GET /api/user/stats` | page.tsx | `getUserStats`（M1-5 の `cache`。完了の区画の XP の累計） | 必須 |
| `POST /api/grammar-progress/sections/:sectionKey/answers`（M3-2） | `actions.ts` | `answerGrammarExerciseAction` → `grammarProgressApi.answer` | 必須 |
| `POST /api/grammar-progress/sections/:sectionKey/complete`（M3-2） | `actions.ts` | `completeGrammarSectionAction` → `grammarProgressApi.complete` | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/components/ui/ChoiceOption.tsx`（新規） | 4 択の選択肢の部品。既定・選択中・正解・不正解と、採点の後のほかの選択肢（控えめ）。記号 A〜D、✓ / ✕ と「正解」「あなたの回答」（D20） |
| `apps/web/src/app/mock/ui/UiCatalog.tsx` | 部品の一覧に `ChoiceOption` の 5 つの状態（既定・選択中・正解・不正解・控えめ、和文と英文）を足す（M1-3 の決まり：部品の状態を一覧で見られる） |
| `apps/web/src/features/grammar/exercise-flow.ts`（新規） | 純関数：出す順（1 回目 → 解き直し）、いまの状態と `n / N`、完了できない理由の文、答えを記録に足す |
| `apps/web/src/features/grammar/exercise-text.ts`（新規） | 純関数：空所 `____` で文を分ける、インラインのコード、和文か、並べ替えの欄の操作 |
| `apps/web/src/features/grammar/section-complete.ts`（新規） | 純関数：完了の区画のルミの反応・見出し・一言、「次は」の文と主要ボタン |
| `apps/web/src/features/grammar/choice-order.ts`（新規） | 純関数：利用者と設問で決まる 4 択の表示の順（D73。M3-6 も使う） |
| `apps/web/src/features/learning-reward/path-progress.ts`（新規） | 純関数：埋まったマスの文（`describeCompletedTiles`）、`BOARD_HREF`・`ResultLink`。M3-6 も使う（O16 で M2-7 から移した） |
| `apps/web/src/components/features/learning-reward/PathProgressNote.tsx`（新規） | 「マスを 1 つ進めました」（マスの進みだけ。連続日数は M2-7 の `CompletionHero` が札の下に出す）。M3-6 も使う |
| `apps/web/src/features/grammar/grammar-toc.ts` | 変えない。M3-3 が作った `buildGrammarSectionStateMap`（節ごとの完了・途中・未着手）を目次の印に使う |
| `apps/web/src/features/grammar/grammar-progress.api.ts` | `answer`・`complete` を足す |
| `apps/web/src/features/grammar/load-section-learner.ts`（新規） | `server-only`。ログインしているかを見て、節の進み・全体の進み・XP の累計を並べて取る |
| `apps/web/src/features/xp/xp-labels.ts` | 内訳の名前に文法の 4 つ（M3-10 がまだなら章末テストの 2 つは M3-6 で足す） |
| `apps/web/src/libs/sound-effects.ts` | `playCorrect`・`playWrong`（Web Audio の合成。効果音の設定に従う） |
| `apps/web/src/app/(with-nav)/grammar/[chapterKey]/[sectionName]/page.tsx` | 進みを取り、`GrammarExerciseSlot` を `GrammarExerciseArea` に差し替え、`GrammarToc` に印を渡す |
| `apps/web/src/app/(with-nav)/grammar/[chapterKey]/[sectionName]/actions.ts`（新規） | `answerGrammarExerciseAction`・`completeGrammarSectionAction` |
| `apps/web/src/app/(with-nav)/grammar/[chapterKey]/[sectionName]/loading.tsx` | 確認問題の箱の高さを、差し替えた後のカードに合わせる（C10） |
| `apps/web/src/components/features/grammar/GrammarExerciseArea.tsx`（新規） | 区画の全体。状態に応じて問題・帯・解き直し・完了の区画を切り替える |
| `apps/web/src/components/features/grammar/use-exercise-session.ts`（新規） | 区画の状態（記録・完了の状態・帯・送信中・送り直し・学習時間）と、答える・次へ・完了する |
| `apps/web/src/components/features/grammar/ExerciseView.tsx`（新規） | 1 問のカードの中身。`ExercisePrompt` と形式ごとの部品を並べ、「答える」・送れなかったときの行・カードの `onKeyDown`（`1`〜`4`・`Enter`・`Backspace`・`Esc`）を持つ |
| `apps/web/src/components/features/grammar/ExercisePrompt.tsx`（新規） | 問いの共通部分（出どころの札・場面の説明・問い・ヒント） |
| `apps/web/src/components/features/grammar/GrammarExerciseUnavailable.tsx`（新規） | 進みを読み込めなかったときの区画（「読み込み直す」） |
| `apps/web/src/components/features/grammar/ChoiceExercise.tsx`（新規） | 4 択。選択肢を `orderChoices` の順に出し、答えは元の番号で送る（D73） |
| `apps/web/src/components/features/grammar/ReorderExercise.tsx`（新規） | 並べ替え |
| `apps/web/src/components/features/grammar/FillBlankExercise.tsx`（新規） | 穴埋め |
| `apps/web/src/components/features/grammar/InlineCodeText.tsx`（新規） | 問いの文の `` `code` `` を等幅で出す |
| `apps/web/src/components/features/grammar/ExerciseFeedback.tsx`（新規） | 正誤の帯 |
| `apps/web/src/components/features/grammar/AnsweredExerciseList.tsx`（新規） | 答えた問題の一覧（たたむ。最後の答え・正誤・解説） |
| `apps/web/src/components/features/grammar/SectionCompletePanel.tsx`（新規） | 完了の区画（M2-7 の `CompletionHero` に、札 3 つ〈1 回目の正解・得た XP・時間〉・マスの進み・「次は」・主要ボタンを渡す） |
| `apps/web/src/components/features/grammar/GrammarToc.tsx` | 節の行に完了 ✓ と「途中」 |
| `apps/web/test/**` | 下の [テスト](#テスト) |
| `docs/screenshots/web-grammar-exercises/` | after（節の画面は M3-4 の after を before にする） |

## 使う API

### `GET /api/grammar-progress/sections/passive-voice.basics`

alice が 1 問目を間違え、2 問目に正解し、3 問目はまだのとき。

```json
{
  "completed_at": null,
  "completion": {
    "can_complete": false,
    "retry_exercise_keys": ["error-thrown"],
    "unanswered_exercise_keys": ["handler-called"]
  },
  "exercises": [
    {
      "answer_count": 1,
      "exercise_key": "error-thrown",
      "first_is_correct": false,
      "last_answer": { "choice_index": 0, "type": "choice" },
      "last_result": {
        "correct_answer": { "choice_index": 1, "type": "choice" },
        "explanation_ja": "エラーは何かを「投げる」側ではなく、プログラムに「投げられる」側なので…",
        "is_correct": false,
        "mistake_ja": "has thrown は能動態で、受動態なら has been thrown。…"
      }
    },
    {
      "answer_count": 1,
      "exercise_key": "setting-ignored",
      "first_is_correct": true,
      "last_answer": { "tokens": ["This", "setting", "is", "ignored", "in", "production."], "type": "reorder" },
      "last_result": {
        "correct_answer": { "tokens": ["This", "setting", "is", "ignored", "in", "production."], "type": "reorder" },
        "explanation_ja": "無視される側の This setting を主語にし、…",
        "is_correct": true,
        "mistake_ja": "…"
      }
    }
  ],
  "section_key": "passive-voice.basics"
}
```

- `exercises` は答えた問題だけ。並びは api の都合なので、画面は節の中身（`exercises` の順）で並べ直す
- `completion` は api の正本（README の [節の完了の判定](../README.md#節の完了の判定)）。画面は自分で完了の条件を判定せず、この値で「どれが残っているか」「完了できるか」を決める

### `POST /api/grammar-progress/sections/passive-voice.basics/answers`

```json
{
  "active_seconds": 214,
  "answer": { "text": "is called", "type": "fill_blank" },
  "client_activity_id": "4a8b1f8e-3c55-4d7b-9a0f-0c2a5f1d7e10",
  "exercise_key": "handler-called"
}
```

```json
{
  "completion": {
    "can_complete": false,
    "retry_exercise_keys": ["error-thrown"],
    "unanswered_exercise_keys": []
  },
  "result": {
    "correct_answer": { "text": "is called", "type": "fill_blank" },
    "explanation_ja": "handler（処理を書いた関数）は、入力が変わるたびに「呼ばれる」側。…",
    "is_correct": true,
    "mistake_ja": "…"
  }
}
```

| 状況 | api | action の返す値 | 画面 |
| --- | --- | --- | --- |
| 正常（初めて・送り直し） | 200（送り直しは 1 回目と同じ返事） | `{ completion, result, status: "answered" }` | 帯を出す |
| 答えの形が設問と合わない | 400 | `{ status: "failed" }` | 「送れませんでした」と「もう一度送る」 |
| 節が無い（下書きで隠れた）・設問のキーがその節に無い | 404 | `{ status: "failed" }` | 同上 |
| api に届かない | ― | `{ status: "failed" }` | 同上（同じ `client_activity_id` で送り直す） |

### `POST /api/grammar-progress/sections/passive-voice.basics/complete`

```json
{ "active_seconds": 48, "client_activity_id": "9f2e6c1a-7b3d-4e8f-a2c5-6d1b0e4f9a37" }
```

```json
{
  "is_first_completion": true,
  "rewards": {
    "path": { "completed_tiles": [] },
    "streak": { "current": 4, "is_first_of_day": false },
    "xp": {
      "breakdown": [
        { "amount": 5, "count": 1, "kind": "grammar_section_completed" },
        { "amount": 4, "count": 2, "kind": "grammar_section_correct_answers" }
      ],
      "earned": 9
    }
  }
}
```

| 状況 | api | action の返す値 | 画面 |
| --- | --- | --- | --- |
| 初めての完了 | 200、`is_first_completion: true` | `{ isFirstCompletion, rewards, status: "completed" }` | 完了の区画（XP あり） |
| 完了済みの節をもう一度完了 | 200、`is_first_completion: false`、XP 0 | 同上 | 完了の区画（「この節はもう完了しています」、XP なし） |
| 条件がそろっていない（別のタブで記録がずれた） | 409 | `{ status: "not_ready" }` | 「答えた記録が変わりました。ページを読み込み直してください」と「読み込み直す」 |
| 失敗 | ― | `{ status: "failed" }` | 「完了を記録できませんでした」と「もう一度送る」（同じ `client_activity_id`） |

M3-7b の後は、現在地のマスがこの節なら `rewards.path.completed_tiles`（埋まったマスの配列。D34 (3)）にマスが入り、主要ボタンが「ボードに戻る」になる。O16 でボードは文法の 1 本道になり（`relaunch/decisions.md` の D68）、ボードのマスを埋めて「ボードに戻る」を出すのは文法の完了の画面（この step と M3-6）だけになった。そのため、マスの進みの部品（`PathProgressNote`・`BOARD_HREF`・`ResultLink`）は M2-7 ではなくこの step で作る（D71 (3)）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M3-2 | 進み・答え・完了の API と `grammar-progress.ts` のスキーマ（`grammarAnswerSchema`・`grammarAnswerResultSchema`・`grammarSectionCompletionStateSchema`・`getGrammarSectionProgressResponseSchema`・`answerGrammarExerciseRequestSchema`・`answerGrammarExerciseResponseSchema`・`completeGrammarSectionRequestSchema`・`completeGrammarSectionResponseSchema`・`getGrammarProgressResponseSchema`） | 前提 |
| M3-4 | 節のページ・`GrammarExerciseSlot`・`GrammarToc`・`grammar-toc.ts`（`resolveAdjacentGrammarPages`・`buildGrammarSectionHref`・`buildGrammarTestHref`・`formatGrammarSectionNumber`）・`grammar-labels.ts`（出どころの名前）・`grammar-progress.api.ts`（`get`・`getSection`） | 前提 |
| M3-3 | 章の状態の判定（`grammar-toc.ts`）。節の状態の関数があれば使う | 前提 |
| M2-4 | `CompletionStats`・`CompletionStatCard`・`describeXpBreakdownSummary`・`xp-labels.ts` | 前提。文法の内訳の名前を足す |
| M2-7 | `CompletionHero`（ルミの反応・見出し・一言・連続日数・出る順・押して飛ばす・音）、`completion-reaction.ts` の `LumiReactionContent`・`resolveCompletionMotion`、`Lumi` の `celebrate`・`cheer`・`oops`・`encourage` | 前提。M2-7 の props の名前が違えばそれに合わせる。`PathProgressNote`・`BOARD_HREF`・`ResultLink` はこの step で作る（O16。D71 (3)） |
| M3-7b | 節の完了で現在地のマスが埋まり、`rewards.path.completed_tiles` に入る | 無くてもよい。先にこの step が入れば、M3-7b の後に D3 の「マスが埋まる」を確かめ直す |
| M1-3 | `Button`・`IconButton`・`ProgressBar`・`Keycap`・`SoundEffectToggle` | 前提 |
| M1-5 | `getUserStats`（`features/learning-record/get-user-stats.ts`）、節のページでナビをアイコンに畳む（M3-4 で済み） | 前提 |
| M3-10 | 内訳の `grammar_test_*` | 無くてもよい。まだなら `xp-labels.ts` の章末テストの 2 つは M3-6 で足す |

## 画面の構成

README の [節のページ](../README.md#節のページ) の「確認問題」「完了」の行を正にする。ここでは区画の中の並び・状態・キーボードを足す。

### 確認問題のカード

```mermaid
flowchart TB
  head["見出しの行：確認問題・進み（1 / 3 または 解き直し 1 / 1）・効果音のボタン<br/>始める前だけ：完了で XP がもらえます（藤色）"]
  bar["進み具合のバー（sm）"]
  prompt["出どころの札・場面の説明<br/>問い（prompt_ja）・ヒント（あるときだけ）"]
  body["答える部品<br/>4 択 / 並べ替え / 穴埋め"]
  action["答える（primary md、Enter）"]
  band["正誤の帯（答えた後）<br/>✓ 正解 / ✕ もう一度見てみましょう<br/>正しい答え・解説・よくある間違い<br/>次の問題へ（Enter）"]
  head --> bar --> prompt --> body --> action
  body --> band
```

| 部分 | 中身 |
| --- | --- |
| 見出しの行 | 「確認問題」（h2）、右に「1 / 3」（解き直しは「解き直し 1 / 1」）と `SoundEffectToggle`（アイコンだけ、44px）。まだ 1 問も答えていないときだけ、見出しの下に「全問に答えて完了すると XP がもらえます」を藤色の小さな文で出す（答えている間は出さない。B8） |
| 進み具合 | `ProgressBar`（sm）。1 回目は答えた数 / 全問、解き直しは解き直した数 / 解き直す数。読み上げの名前は「確認問題の進み」 |
| 問い | 出どころの札（`grammar-labels.ts` の名前。例「API リファレンス」）と場面の説明（`context_ja`）を 1 行に。問い（`prompt_ja`）は太字の段落。解き直しの問題は問いの上に「解き直し」の札 |
| ヒント | `hint_ja` があるときだけ、問いの右に ghost（sm）「ヒント」。押すと問いの下に「ヒント：…」を `marker` の地で出す（`aria-expanded`・`aria-controls`）。答えた後は閉じる |
| 4 択 | 文に空所 `____` があれば、文（Literata 18px）を出し、空所は下線の箱にして選んだ選択肢の文字を入れる（未選択は「空所」と読み上げ）。空所が無ければ文を引用の形（左に 2px の `line-strong` の線）で出す。選択肢は `ChoiceOption` を縦に 4 つ。和文の選択肢は UI の書体、英文は Literata と `lang="en"`（未決 7） |
| 並べ替え | 上に答えの欄（点線の枠、高さ 56px 以上、置いたチップが左から並ぶ）、下に残りのチップ。チップは `font-reading` の 44px 四方以上のボタン。句読点つきのチップ（`production.`）もそのまま出す。欄のチップを押すと残りへ戻る。「やり直す」（ghost sm）で全部戻す |
| 穴埋め | 文の空所の場所に入力欄（`font-reading`、幅は 12ch 以上で入力に合わせて広がる、`aria-label` は「空所に入る語」、`autocapitalize="off"`・`autocomplete="off"`・`spellcheck={false}`）。文の後ろの `(call)` などはそのまま出す |
| 答える | primary（md）「答える」と `Keycap`（`Enter`、lg 以上）。答えがそろうまで押せない（押せない理由を `aria-describedby` で 1 行：「選択肢を 1 つ選んでください」など）。送信中は `isBusy`（D28） |
| 正誤の帯 | カードの下端に出す（固定しない）。正解は `correct-wash` の地・左に 4px の `correct` の線・✓ と「正解」。不正解は `wrong-wash`・`wrong` の線・✕ と「もう一度見てみましょう」。続けて「正しい答え：」（4 択は記号と文、並べ替えは文、穴埋めは `accepted` の最初）、「解説」、不正解のときだけ「よくある間違い」。最後に primary（md）「次の問題へ」（次が解き直しなら「間違えた問題を解き直す」、残りが無ければ「次へ」）。帯の文は `role="status"`（`aria-live="polite"`）の中に入れ、帯が出たらフォーカスを「次の問題へ」に移す |
| 採点の後の答える部品 | 4 択は選んだ選択肢が正解（✓・「正解」「あなたの回答」）か不正解（✕・「あなたの回答」）、正解の選択肢に ✓「正解」、ほかは控えめ。並べ替えはチップを押せなくし、欄の枠を正誤の色に。穴埋めは入力欄を読み取りだけにし、枠を正誤の色に。どれも色に加えて ✓ / ✕ を出す（C6・D20） |
| 送れなかったとき | 帯の代わりに `wrong` の枠の行「送れませんでした。通信を確かめてもう一度送ってください」と secondary（sm）「もう一度送る」。答えは消さない |

### カードの外（完了まで）

| 状態 | 中身 |
| --- | --- |
| 答えた問題がある | カードの下に `AnsweredExerciseList`（`<details>`、「答えた問題 2」）。開くと問題ごとに番号・✓ / ✕（1 回目と最後）・最後の答え・正しい答え・解説 |
| 完了できない | primary（lg）「この節を完了する」を押せない見た目で出し、下に理由を 1 行（`describeCompletionBlocker`）。答えている間の primary は「答える」なので、押せる primary は画面に 1 つ（C1） |
| 完了できる | カードは「確認問題をすべて解き終えました」と答えた問題の一覧だけになり、primary（lg）「この節を完了する」が押せる |
| 送信中 | 「この節を完了する」を `isBusy`、文言は「記録しています」 |
| 完了した | `SectionCompletePanel` に置き換える（下） |
| 完了済みの節を開いた | カードの代わりに「この節は 12 月 3 日に完了しています」・答えた問題の一覧・secondary「もう一度解く」。primary（lg）は次の節（「次の節へ」/「章末テストへ」）。「もう一度解く」を押すと全問を 1 問目から順に出す（復習。帯は同じ。完了の区画は出さず、最後に「解き終えました」と次の節へのリンク） |
| 読み込めなかった（api の失敗） | カードの代わりに「確認問題を読み込めませんでした」と secondary「読み込み直す」（B4）。本文は読める |

### 完了の区画（`SectionCompletePanel`）

問題を解いた後の画面の完了の区画（[relaunch/design/completion-screen.md](../../../relaunch/design/completion-screen.md) の「文法の節の完了」。D80 (4)）。M2-7 の `CompletionHero` で作り、読解の結果・単語帳のふりかえりと同じ形にする。

| 順 | 中身 |
| --- | --- |
| 1 | ルミの反応（112px、640px 以上 128px。1 回目の正解の割合で `resolveCompletionMotion`。全問 `celebrate`、半分以上 `cheer`、半分未満は `oops` からうなずいて `encourage`） |
| 2 | 見出し「6-1 を完了しました」（`formatGrammarSectionNumber`）。完了済みの節をもう一度完了したときは「この節はもう完了しています」 |
| 3 | 一言（全問「1 回目で全問正解です」、半分以上「よく身に付いています」、半分未満「解説をもう一度読んでおきましょう」） |
| 4 | 札 3 つ：「1 回目の正解」4 / 4・「得た XP」+13・「時間」6:52（節を開いてから完了まで。補足「目安 8 分」）。札の下に内訳の 1 行（累計を括弧で）。もう一度完了したとき（XP なし）は「1 回目の正解」と「時間」の 2 つ |
| 5 | その日の最初の学習なら「連続 N 日目」（`CompletionHero`） |
| 6 | `PathProgressNote`（`rewards.path.completed_tiles`。マスの進みだけ。2 マス以上なら「マスを 2 つ進めました」） |
| 7 | 「次は **6-3 手順と条件**（約 8 分）」（13px、題は `fg` の 700。章の最後の節なら「次は 章末テスト（約 10 分）」）。主要ボタンの真上 |
| 8 | 主要ボタン 1 つ（`resolveSectionCompleteActions`）。マスが埋まったら「ボードに戻る」（`/`）、埋まらなければ次の節「次の節へ」、章の最後の節なら「章末テストへ」。補助のリンク（secondary）に、マスが埋まったときは「次の節へ」 |

- 1.5 秒以内に出終わり、押せば最後の状態まで飛ぶ（M2-7）。完了の API が返った直後だけ動かす（同じページの中で出すので、URL の印は要らない。D80 (7)）
- 1 回目で全問正解のときだけ短い 1 音（M2-7 の `playChime`。効果音の設定で止まる。D80 (6)）
- 区画は `role="region"`・`aria-labelledby` を見出しに。出したら見出しにフォーカスを移す
- 区画を出した後、`router.refresh()` で目次（Server Component）を描き直し、この節に ✓ を付ける

### 目次の印

| 状態 | 節の行 |
| --- | --- |
| 完了 | 右に ✓（`primary`、16px）と `sr-only` の「完了」 |
| 途中（答えたが完了していない） | 右に「途中」（12px、`fg-muted`）と `sr-only` の「途中」 |
| 未着手 | 印なし |

### 幅ごと

| 幅 | 違い |
| --- | --- |
| 1024px 以上 | カードは頁（紙）の下に、頁と同じ幅（最大 720px）で暗い地（`surface`）。内側 24px |
| 640〜1023px | 同じ。チップは 2 行以上に折り返す |
| 640px 未満 | カードは画面幅（左右 8px）、内側 16px。並べ替えのチップは折り返す。「答える」「次の問題へ」は幅いっぱい（`isBlock`）。下のタブ（M1-5）に帯が隠れないよう、帯を出したら `scrollIntoView({ block: "nearest" })` |

### キーボード

| キー | 働き | 効く場所 |
| --- | --- | --- |
| `Tab` / `Shift`+`Tab` | 選択肢・チップ・入力欄・ボタンの順に移る | どこでも |
| `1`〜`4` | 4 択の選択肢を選ぶ（答えない） | フォーカスが確認問題のカードの中で、入力欄の外 |
| `Enter` | 答える（答えがそろっていれば）/ 帯が出ていれば次の問題へ | カードの中。穴埋めは入力欄の中でも（変換中は除く） |
| `Enter` / `Space` | チップを欄に置く・欄から戻す | チップにフォーカス |
| `Backspace` | 欄の最後のチップを戻す | カードの中で入力欄の外 |
| `Esc` | ヒントを閉じる | ヒントを開いているとき |

- ショートカットはカードの `onKeyDown` で受け、ページ全体の `keydown` を奪わない（本文を読んでいるときに数字を押しても選ばない）
- 次の問題に移ったら、問いの見出し（`tabIndex={-1}`）にフォーカスを移す。`1`〜`4`・`Enter` がそのまま効く

## 処理フロー

### 区画の状態

```mermaid
stateDiagram-v2
  state "答えている（1 回目）" as First
  state "帯（1 回目）" as FirstFeedback
  state "答えている（解き直し）" as Retry
  state "帯（解き直し）" as RetryFeedback
  state "完了できる" as Ready
  state "完了の区画" as Done
  state "完了済み" as Completed
  state "復習" as Review
  [*] --> First: 未回答がある
  [*] --> Retry: 未回答が無く、解き直しがある
  [*] --> Ready: 両方無い（完了していない）
  [*] --> Completed: completed_at がある
  First --> FirstFeedback: 答える（200）
  FirstFeedback --> First: 次の問題へ（未回答が残る）
  FirstFeedback --> Retry: 次へ（解き直しがある）
  FirstFeedback --> Ready: 次へ（両方無い）
  Retry --> RetryFeedback: 答える（200）
  RetryFeedback --> Retry: 次へ（解き直しが残る）
  RetryFeedback --> Ready: 次へ（両方無い）
  Ready --> Done: この節を完了する（200）
  Completed --> Review: もう一度解く
  Review --> Completed: 最後の問題の後
```

### 答える

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant A as GrammarExerciseArea / useExerciseSession（Client）
    participant S as actions.ts（Server Action）
    participant P as grammarProgressApi
    participant API as Express API

    U->>A: 選ぶ・並べる・入力する → Enter
    A->>A: 前に送ってからの秒数を取る・client_activity_id を作る（送り直しは同じ値）
    A->>S: answerGrammarExerciseAction(sectionKey, body)
    S->>S: answerGrammarExerciseRequestSchema で検証
    S->>P: answer(sectionKey, body)
    P->>API: POST /api/grammar-progress/sections/:key/answers
    API-->>P: completion・result
    P-->>S: スキーマで検証した値
    S-->>A: { completion, result, status: "answered" }
    A->>A: applyAnswerToRecords・completion を置き換える・帯を出す
    A-->>U: ✓ / ✕・正しい答え・解説・効果音
```

### 完了する

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant A as useExerciseSession（Client）
    participant S as actions.ts
    participant API as Express API
    participant R as Next の router

    U->>A: この節を完了する
    A->>S: completeGrammarSectionAction(sectionKey, { active_seconds, client_activity_id })
    S->>API: POST .../complete
    alt 200
        API-->>S: is_first_completion・rewards
        S-->>A: status: completed
        A-->>U: 完了の区画（XP・ルミ・マス・連続日数・主要ボタン）
        A->>R: router.refresh()（目次の ✓）
    else 409
        S-->>A: status: not_ready
        A-->>U: 読み込み直しの案内
    else 失敗
        S-->>A: status: failed
        A-->>U: もう一度送る（同じ client_activity_id）
    end
```

### 処理の流れ

1. page.tsx は、M3-4 の中身（目次・節）と並べて `loadSectionLearnerState(sectionKey)` を呼ぶ。cookie の access token が無ければ `signed_out`（M3-8 まではナビの proxy が `/sign-in` に送るので出ない）。あれば全体の進み・節の進み・XP の累計を並べて取る。401 は `redirectIfSessionRejected`、それ以外の失敗は `unavailable`
2. 目次には `buildGrammarSectionStateMap(progress)` の印を渡す
3. `GrammarExerciseArea` は、中身の設問（`exercises`）・節の進み・次の節のリンク・XP の累計を受ける。`useExerciseSession` が記録（`exercises` を節の順に並べたもの）と `completion` を state に持つ
4. いまの問題は `resolveExerciseFlowState`：帯が出ていればその問題、無ければ `buildExerciseQueue` の先頭（1 回目の未回答を節の順に、無ければ解き直しを節の順に）。`n / N` も同じ関数が決める
5. 答えるとき、`useActiveSeconds` の値から前に送った値を引いた秒数と、新しい `client_activity_id`（`crypto.randomUUID()`）を「送る答え」として state に置き、Server Action を呼ぶ。失敗したら「送る答え」を残し、「もう一度送る」で同じ値を送る
6. 成功したら `applyAnswerToRecords` で記録を更新し、`completion` を返事の値に置き換え、帯を出す。正解・不正解の効果音を鳴らす（効果音の設定に従う）
7. 「次の問題へ」で帯を消し、4 に戻る。キューが空で `completion.can_complete` なら「完了できる」
8. 「この節を完了する」は、秒数と新しい `client_activity_id` で `completeGrammarSectionAction` を呼ぶ。`completed` なら結果を state に置いて完了の区画を出し、`router.refresh()` で目次を描き直す（state は残る）。`not_ready` なら読み込み直しの案内、`failed` なら同じ値で送り直せるようにする
9. 完了済みの節（`completed_at` がある）は「完了済み」から始め、「もう一度解く」で全問を節の順に出す（復習。答えは記録され、完了は呼ばない）

## 設計方針

- **完了の条件を画面で判定しない**。api の `completion` が正本で、画面は「どれが残っているか」をその値で決める（README の未決 4 の規則が変わっても web を変えずに済む）。出す順（節の順）と `n / N` だけを web の純関数で決める
- **XP の重みを web に書かない**（R5・F6）。始める前の文は「全問に答えて完了すると XP がもらえます」とし、数を出さない（screens.md の「+15 XP」は、api が見込みの XP を返すようになったら出す。README の [未決](../README.md#未決事項) に足す案として報告する）。完了の区画の XP は `rewards.xp` をそのまま描く
- **答えはその場で記録する**。1 問ごとに Server Action で送るので、途中で閉じても答えた分が残る（C-2「練習」）。開き直すと節の進みから続く
- **冪等**：`client_activity_id` は答えごと・完了ごとに 1 つ作り、送り直しでは同じ値を送る（api が 1 回目と同じ返事を返す。E4 は api の step で確かめる）。送信中は「答える」を `isBusy` にして二重に送らない（C2）
- **学習時間は前に送ってからの秒数**。`useActiveSeconds` はページを開いてからの秒数なので、最初の答えには本文を読んでいた時間が入る（README の資料の食い違い「読了の記録」）。上限（1,800 秒）は api が切り詰める
- **完了の後は `router.refresh()`**。`revalidatePath` は使わない。`revalidatePath` はそのページのキャッシュした取得（中身。token なし）も捨て、完了のたびに IP で数える公開の取得が 2 回走るため（リスク P1）。`router.refresh()` はデータキャッシュを使ったまま Server Component を描き直す
- **409 は読み込み直しを案内する**。別のタブで記録がずれたときにしか起きないので、state を合わせ直す仕組みは作らない
- **答えている間にルミ・XP の数・広告を出さない**（B8）。ルミは完了の区画だけ。始める前の XP の文は数を出さない案内で、答え始めたら消す
- **正誤は色と記号の両方**（C6・D20）。帯は ✓ / ✕ と文、4 択は「正解」「あなたの回答」の文字、並べ替えと穴埋めは枠の色に加えて ✓ / ✕
- **責める言葉を使わない**。不正解の帯は「もう一度見てみましょう」。読み上げには「正しい答えは〜です」を続ける
- **ショートカットはカードの中だけ**。本文を読んでいるときの数字のキーを奪わない。入力欄の中では `Enter` だけを答えるに使い、変換中（`isComposing`）は無視する
- **4 択の部品は `components/ui/ChoiceOption.tsx`**。design-system の「選択肢（4 択）」の 4 状態（既定・選択中・正解・不正解）に、採点の後のほかの選択肢（控えめ）を足す。M3-11 で読解の解答にも使う（D23 (1)）。`outline-none` を使わず `focus-visible:outline-*` で輪を出す（D26 (4)）。クラスの定数は `defineClassNames` で包む（D26 (1)）
- **和文の選択肢は UI の書体**（未決 7）。`isJapaneseText`（ひらがな・カタカナ・漢字を含むか）で決め、英文には `lang="en"` を付けて読み上げを英語にする
- **効果音**は今の `useSoundEffects` に `playCorrect`（短い 2 音の上がる音）・`playWrong`（低い 1 音）を足す。選択肢を選んだ・チップを置いたときは今の `playChoice`。設定は単語帳・解答と共通（C9）。カードに `SoundEffectToggle` を置く
- `GrammarExerciseArea` だけが Client Component で、目次・本文は Server Component のまま（README の web の作り）

## 対応内容

### `apps/web/src/features/grammar/exercise-text.ts`（新規）

```ts
const BLANK_MARK = "____"

const JAPANESE_PATTERN = /[぀-ヿ㐀-鿿]/

export type SentenceAroundBlank = {
  after: string
  before: string
}

export type InlineRun = {
  isCode: boolean
  text: string
}

export const splitSentenceAtBlank = (sentence: string): SentenceAroundBlank | null => {
  const index = sentence.indexOf(BLANK_MARK)
  if (index === -1) return null
  return { after: sentence.slice(index + BLANK_MARK.length), before: sentence.slice(0, index) }
}

export const splitInlineCode = (text: string): InlineRun[] => {
  const parts = text.split("`")
  if (parts.length % 2 === 0) return [{ isCode: false, text }]
  return parts
    .map((part, index) => ({ isCode: index % 2 === 1, text: part }))
    .filter(run => run.text !== "")
}

export const isJapaneseText = (text: string): boolean => JAPANESE_PATTERN.test(text)

export const joinReorderTokens = (tokens: readonly string[]): string => tokens.join(" ")

export const placeReorderToken = (placed: readonly number[], tokenIndex: number): number[] =>
  placed.includes(tokenIndex) ? [...placed] : [...placed, tokenIndex]

export const removeReorderToken = (placed: readonly number[], position: number): number[] =>
  placed.filter((_, index) => index !== position)

export const listRemainingReorderTokens = (tokenCount: number, placed: readonly number[]): number[] =>
  Array.from({ length: tokenCount }, (_, index) => index).filter(index => !placed.includes(index))
```

- `splitInlineCode` の上の `/** */` に「`` ` `` の数が奇数（閉じていない）なら、全体を地の文として返す」を書く
- 並べ替えは同じ語が 2 つあってもよいので、語ではなく `tokens` の添字で置いた順を持つ

### `apps/web/src/features/grammar/exercise-flow.ts`（新規）

```ts
import type {
  GetGrammarSectionProgressResponse,
  GrammarAnswer,
  GrammarAnswerResult,
  GrammarSectionCompletionState,
} from "@repo/api-schema"

export type ExerciseRecord = GetGrammarSectionProgressResponse["exercises"][number]

export type ExercisePhase = "first_pass" | "ready" | "retry"

export type ExerciseQueue = {
  keys: string[]
  phase: ExercisePhase
}

export type ExerciseFeedback = {
  answer: GrammarAnswer
  exerciseKey: string
  phase: "first_pass" | "retry" | "review"
  result: GrammarAnswerResult
}

export type ExercisePosition = {
  current: number
  label: string
  total: number
}

export type ExerciseFlowState =
  | { exerciseKey: string, kind: "answering", phase: "first_pass" | "retry" | "review", position: ExercisePosition }
  | { feedback: ExerciseFeedback, kind: "feedback", nextLabel: string, position: ExercisePosition }
  | { kind: "ready" }
  | { kind: "completed" }
  | { kind: "review_done" }

export const sortExerciseRecords = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): ExerciseRecord[] =>
  exerciseKeys.flatMap(key => records.filter(record => record.exercise_key === key))

export const buildExerciseQueue = ({
  completion,
  exerciseKeys,
}: {
  completion: GrammarSectionCompletionState
  exerciseKeys: readonly string[]
}): ExerciseQueue => {
  const unanswered = exerciseKeys.filter(key => completion.unanswered_exercise_keys.includes(key))
  if (unanswered.length > 0) return { keys: unanswered, phase: "first_pass" }
  const retry = exerciseKeys.filter(key => completion.retry_exercise_keys.includes(key))
  if (retry.length > 0) return { keys: retry, phase: "retry" }
  return { keys: [], phase: "ready" }
}

const countAnswered = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): number =>
  exerciseKeys.filter(key => records.some(record => record.exercise_key === key && record.answer_count > 0)).length

const countRetryTargets = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): { done: number, total: number } => {
  const targets = records.filter(record => exerciseKeys.includes(record.exercise_key) && !record.first_is_correct)
  return { done: targets.filter(record => record.answer_count >= 2).length, total: targets.length }
}

const buildFirstPassPosition = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[], isFeedback: boolean): ExercisePosition => {
  const answered = countAnswered(exerciseKeys, records)
  const current = isFeedback ? answered : answered + 1
  return { current, label: `${current} / ${exerciseKeys.length}`, total: exerciseKeys.length }
}

const buildRetryPosition = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[], isFeedback: boolean): ExercisePosition => {
  const { done, total } = countRetryTargets(exerciseKeys, records)
  const current = isFeedback ? done : done + 1
  return { current, label: `解き直し ${current} / ${total}`, total }
}

const describeNextStep = (queue: ExerciseQueue, feedbackPhase: ExerciseFeedback["phase"]): string => {
  if (queue.phase === "first_pass") return "次の問題へ"
  if (queue.phase === "retry") return feedbackPhase === "first_pass" ? "間違えた問題を解き直す" : "次の問題へ"
  return "次へ"
}

export const resolveExerciseFlowState = ({
  completedAt,
  completion,
  exerciseKeys,
  feedback,
  records,
  reviewIndex,
}: {
  completedAt: string | null
  completion: GrammarSectionCompletionState
  exerciseKeys: readonly string[]
  feedback: ExerciseFeedback | null
  records: readonly ExerciseRecord[]
  reviewIndex: number | null
}): ExerciseFlowState => {
  if (reviewIndex !== null) {
    const position = { current: reviewIndex + 1, label: `${reviewIndex + 1} / ${exerciseKeys.length}`, total: exerciseKeys.length }
    if (feedback) {
      const isLast = reviewIndex + 1 >= exerciseKeys.length
      return { feedback, kind: "feedback", nextLabel: isLast ? "解き終える" : "次の問題へ", position }
    }
    const exerciseKey = exerciseKeys[reviewIndex]
    return exerciseKey ? { exerciseKey, kind: "answering", phase: "review", position } : { kind: "review_done" }
  }
  if (completedAt !== null && feedback === null) return { kind: "completed" }
  const queue = buildExerciseQueue({ completion, exerciseKeys })
  if (feedback) {
    const position = feedback.phase === "retry"
      ? buildRetryPosition(exerciseKeys, records, true)
      : buildFirstPassPosition(exerciseKeys, records, true)
    return { feedback, kind: "feedback", nextLabel: describeNextStep(queue, feedback.phase), position }
  }
  const [exerciseKey] = queue.keys
  if (queue.phase === "ready" || !exerciseKey) return { kind: "ready" }
  const position = queue.phase === "retry"
    ? buildRetryPosition(exerciseKeys, records, false)
    : buildFirstPassPosition(exerciseKeys, records, false)
  return { exerciseKey, kind: "answering", phase: queue.phase, position }
}

export const describeCompletionBlocker = (completion: GrammarSectionCompletionState): string | null => {
  const unanswered = completion.unanswered_exercise_keys.length
  const retry = completion.retry_exercise_keys.length
  if (unanswered > 0 && retry > 0) return `あと ${unanswered} 問答え、間違えた ${retry} 問をもう一度解くと完了できます`
  if (unanswered > 0) return `あと ${unanswered} 問答えると完了できます`
  if (retry > 0) return `間違えた ${retry} 問をもう一度解くと完了できます`
  return null
}

export const applyAnswerToRecords = (
  records: readonly ExerciseRecord[],
  { answer, exerciseKey, result }: { answer: GrammarAnswer, exerciseKey: string, result: GrammarAnswerResult },
): ExerciseRecord[] => {
  const existing = records.find(record => record.exercise_key === exerciseKey)
  if (!existing) {
    return [
      ...records,
      { answer_count: 1, exercise_key: exerciseKey, first_is_correct: result.is_correct, last_answer: answer, last_result: result },
    ]
  }
  return records.map(record =>
    record.exercise_key === exerciseKey
      ? { ...record, answer_count: record.answer_count + 1, last_answer: answer, last_result: result }
      : record)
}

export const countFirstCorrect = (exerciseKeys: readonly string[], records: readonly ExerciseRecord[]): number =>
  records.filter(record => exerciseKeys.includes(record.exercise_key) && record.first_is_correct).length
```

- `resolveExerciseFlowState` の上の `/** */` に「完了の条件は api の `completion` で決め、ここでは出す順と `n / N` だけを決める。帯が出ている間は、返事で `completion` が変わっても帯の問題のままにする」を書く
- `ExerciseRecord` の並びは api の都合なので、state に入れる前に `sortExerciseRecords` で節の順に並べる

### `apps/web/src/features/grammar/section-complete.ts`（新規）

```ts
import { formatGrammarMinutes } from "@/features/grammar/grammar-toc"
import { type LumiReactionContent, resolveCompletionMotion } from "@/features/learning-reward/completion-reaction"
import { BOARD_HREF, type ResultLink } from "@/features/learning-reward/path-progress"

export type SectionCompleteActions = {
  primary: ResultLink
  secondary: ResultLink[]
}

export const resolveGrammarSectionReaction = ({
  exerciseCount,
  firstCorrectCount,
  isFirstCompletion,
  sectionLabel,
}: {
  exerciseCount: number
  firstCorrectCount: number
  isFirstCompletion: boolean
  sectionLabel: string
}): LumiReactionContent => {
  const heading = isFirstCompletion ? `${sectionLabel} を完了しました` : "この節はもう完了しています"
  const motion = resolveCompletionMotion({ correctCount: firstCorrectCount, totalCount: exerciseCount })
  switch (motion) {
  case "celebrate":
    return { alt: "1 回目で全問正解して跳ねて喜ぶルミ", heading, message: "1 回目で全問正解です", motion }
  case "cheer":
    return { alt: "よく身に付いて跳ねて喜ぶルミ", heading, message: "よく身に付いています", motion }
  case "encourage":
    return { alt: "うなずいて手を握り、励ますルミ", heading, message: "解説をもう一度読んでおきましょう", motion }
  }
}

/**
 * label は resolveAdjacentGrammarPages の次（「6-3 手順と条件」か「章末テスト」）
 */
export const describeNextUp = ({ label, minutes }: { label: string, minutes: number | null }): string =>
  minutes === null ? `次は ${label}` : `次は ${label}（${formatGrammarMinutes(minutes)}）`

export const resolveSectionCompleteActions = ({
  hasCompletedTile,
  next,
}: {
  hasCompletedTile: boolean
  next: ResultLink
}): SectionCompleteActions =>
  hasCompletedTile
    ? { primary: { href: BOARD_HREF, label: "ボードに戻る" }, secondary: [next] }
    : { primary: next, secondary: [] }
```

`next` は page.tsx が `resolveAdjacentGrammarPages`（M3-4）の次から作る（次の節なら `{ href: buildGrammarSectionHref(...), label: "次の節へ" }`、章の最後の節なら `{ href: buildGrammarTestHref(chapterKey), label: "章末テストへ" }`）。「次は」の文の `label` と `minutes` も page.tsx がカタログの次の節（章の最後なら章末テスト）から渡す。

### `apps/web/src/features/learning-reward/path-progress.ts`（新規）

O16 で、マスの進みを出すのは文法の完了の画面（この step と M3-6）だけになったので、M2-7 の設計にあった関数をここに置く。

```ts
import type { LearningActivityRewards } from "@repo/api-schema"

export type CompletedTile = LearningActivityRewards["path"]["completed_tiles"][number]

export type PathNoteContent = {
  detail: string
  heading: string
}

export type ResultLink = {
  href: string
  label: string
}

export const BOARD_HREF = "/"

/**
 * tiles はマスの順（api の completed_tiles の順）。どれかがユニットを終えたら、ユニットの完了を優先する（ホームのジャンプと数が食い違わないように）
 */
export const describeCompletedTiles = (tiles: readonly CompletedTile[]): PathNoteContent | null => {
  const unitCompletedTile = tiles.find(tile => tile.is_unit_completed)
  if (unitCompletedTile) {
    return {
      detail: `${unitCompletedTile.unit_title}のマスをすべて終えました。ボードに戻ると、お祝いが始まります`,
      heading: "ユニットを完了しました",
    }
  }
  const lastTile = tiles.at(-1)
  if (!lastTile) return null
  return {
    detail: tiles.length === 1
      ? `${lastTile.unit_title}の「${lastTile.title}」を終えました。ボードに戻ると、次のマスへ進みます`
      : `${lastTile.unit_title}の「${lastTile.title}」まで終えました。ボードに戻ると、次のマスへ進みます`,
    heading: `マスを ${tiles.length} つ進めました`,
  }
}
```

- 2 つ以上は、棚で先に終えていた節のマスを続けて埋めたとき（M3-7b）

### `apps/web/src/components/features/learning-reward/PathProgressNote.tsx`（新規）

```tsx
import { type CompletedTile, describeCompletedTiles } from "@/features/learning-reward/path-progress"

export function PathProgressNote({ completedTiles }: { completedTiles: readonly CompletedTile[] }) {
  const tileNote = describeCompletedTiles(completedTiles)
  if (tileNote === null) return null

  return (
    <div className="flex items-start gap-3 rounded-card border border-primary/35 bg-primary/8 px-4 py-3 text-left">
      <span aria-hidden className="mt-0.5 grid h-7 w-8 shrink-0 place-items-center rounded-[9px] bg-primary text-xs font-black text-on-primary shadow-[0_3px_0_var(--color-primary-deep)]">✓</span>
      <div>
        <h3 className="text-sm font-semibold text-fg">{tileNote.heading}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">{tileNote.detail}</p>
      </div>
    </div>
  )
}
```

- 連続日数は出さない（`CompletionHero` が札の下に出すので、2 か所に出さない）
- 地は `primary` の 8%、枠は 35%（completion-screen.md の「マスの進み」）
- 見出しは完了の区画の `h2` の下なので `h3`
- 完了したマスの小さな印（黄緑のキーキャップ + ✓）は `learning-path-motion.md` の「マスの形」

### `apps/web/src/features/grammar/grammar-toc.ts`（使うだけ）

M3-3 の `buildGrammarSectionStateMap(progress)`（`GrammarSectionState` は `completed` / `in_progress` / `not_started`。行が無い節は `get(key) ?? "not_started"`）を、目次（`GrammarToc` の `sectionStates`）に渡す。この step では足さない。

### `apps/web/src/features/grammar/grammar-progress.api.ts`（足す）

```ts
import {
  type AnswerGrammarExerciseRequest,
  type AnswerGrammarExerciseResponse,
  answerGrammarExerciseResponseSchema,
  type CompleteGrammarSectionRequest,
  type CompleteGrammarSectionResponse,
  completeGrammarSectionResponseSchema,
} from "@repo/api-schema"

export const grammarProgressApi = {
  answer: async (sectionKey: string, input: AnswerGrammarExerciseRequest): Promise<AnswerGrammarExerciseResponse> => {
    const raw = await apiClient.post<unknown>(`/api/grammar-progress/sections/${encodeURIComponent(sectionKey)}/answers`, input)
    return answerGrammarExerciseResponseSchema.parse(raw)
  },
  complete: async (sectionKey: string, input: CompleteGrammarSectionRequest): Promise<CompleteGrammarSectionResponse> => {
    const raw = await apiClient.post<unknown>(`/api/grammar-progress/sections/${encodeURIComponent(sectionKey)}/complete`, input)
    return completeGrammarSectionResponseSchema.parse(raw)
  },
}
```

M3-4 の `get`・`getSection` と同じオブジェクトに、キーの順で足す。`answer` の上の `/** */` に「`client_activity_id` で冪等なので、失敗したら同じ値で送り直してよい」を書く（`vocabularyApi.review` と同じ）。

### `apps/web/src/features/grammar/load-section-learner.ts`（新規）

```ts
import "server-only"

import type { GetGrammarProgressResponse, GetGrammarSectionProgressResponse } from "@repo/api-schema"

import { getUserStats } from "@/features/learning-record/get-user-stats"
import { ApiClientError } from "@/libs/api-client"
import { getAccessToken } from "@/libs/auth"
import { redirectIfSessionRejected } from "@/libs/session"

import { grammarProgressApi } from "./grammar-progress.api"

export type SectionLearnerState =
  | { progress: GetGrammarProgressResponse, sectionProgress: GetGrammarSectionProgressResponse, status: "signed_in", xpTotal: number | null }
  | { status: "signed_out" }
  | { status: "unavailable" }

export const loadSectionLearnerState = async (sectionKey: string): Promise<SectionLearnerState> => {
  if ((await getAccessToken()) === null) return { status: "signed_out" }
  try {
    const [progress, sectionProgress, stats] = await Promise.all([
      grammarProgressApi.get(),
      grammarProgressApi.getSection(sectionKey),
      getUserStats().catch(() => null),
    ])
    return { progress, sectionProgress, status: "signed_in", xpTotal: stats?.xp.total ?? null }
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 401) return redirectIfSessionRejected(error)
    return { status: "unavailable" }
  }
}
```

`signed_out` は M3-8 で使う（M3-5 の間は proxy が `/sign-in` へ送るので来ない）。

### `apps/web/src/app/(with-nav)/grammar/[chapterKey]/[sectionName]/actions.ts`（新規）

```ts
"use server"

import {
  type AnswerGrammarExerciseRequest,
  answerGrammarExerciseRequestSchema,
  type CompleteGrammarSectionRequest,
  completeGrammarSectionRequestSchema,
  type GrammarAnswerResult,
  type GrammarSectionCompletionState,
  type LearningActivityRewards,
} from "@repo/api-schema"

import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { ApiClientError } from "@/libs/api-client"

export type AnswerGrammarExerciseActionResult =
  | { completion: GrammarSectionCompletionState, result: GrammarAnswerResult, status: "answered" }
  | { status: "failed" }

export type CompleteGrammarSectionActionResult =
  | { isFirstCompletion: boolean, rewards: LearningActivityRewards, status: "completed" }
  | { status: "failed" }
  | { status: "not_ready" }

export const answerGrammarExerciseAction = async (
  sectionKey: string,
  input: AnswerGrammarExerciseRequest,
): Promise<AnswerGrammarExerciseActionResult> => {
  const parsed = answerGrammarExerciseRequestSchema.safeParse(input)
  if (!parsed.success) return { status: "failed" }
  try {
    const response = await grammarProgressApi.answer(sectionKey, parsed.data)
    return { completion: response.completion, result: response.result, status: "answered" }
  } catch {
    return { status: "failed" }
  }
}

export const completeGrammarSectionAction = async (
  sectionKey: string,
  input: CompleteGrammarSectionRequest,
): Promise<CompleteGrammarSectionActionResult> => {
  const parsed = completeGrammarSectionRequestSchema.safeParse(input)
  if (!parsed.success) return { status: "failed" }
  try {
    const response = await grammarProgressApi.complete(sectionKey, parsed.data)
    return { isFirstCompletion: response.is_first_completion, rewards: response.rewards, status: "completed" }
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 409) return { status: "not_ready" }
    return { status: "failed" }
  }
}
```

- `revalidatePath` は呼ばない（[設計方針](#設計方針)）。完了の後の描き直しは Client の `router.refresh()`。この理由はファイルの先頭の `/** */` に 1 か所だけ書く
- 節のキーの形は api が 400 で止める（web でキーの正規表現を持たない。F6）

### `apps/web/src/components/ui/ChoiceOption.tsx`（新規）

```tsx
import type { ReactNode } from "react"

import { defineClassNames } from "@/libs/class-names"

export type ChoiceOptionState = "correct" | "default" | "muted" | "selected" | "wrong"

const CHOICE_LETTERS = ["A", "B", "C", "D", "E", "F"]

const BASE_CLASS = defineClassNames("relative mb-[3px] flex min-h-14 w-full items-start gap-3 rounded-control border-2 px-3.5 py-3 text-left shadow-[0_3px_0_var(--lip-color)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus motion-reduce:transition-none")

const STATE_CLASS: Record<ChoiceOptionState, string> = defineClassNames({
  correct: "border-correct bg-correct-wash [--lip-color:var(--color-correct-deep)]",
  default: "border-line-strong bg-raised [--lip-color:var(--color-line-strong)]",
  muted: "border-line bg-raised [--lip-color:var(--color-line)]",
  selected: "border-select bg-select-wash [--lip-color:var(--color-select-deep)]",
  wrong: "border-wrong bg-wrong-wash [--lip-color:var(--color-wrong-deep)]",
})

const INTERACTIVE_CLASS = defineClassNames("cursor-pointer hover:bg-overlay active:translate-y-[3px] active:shadow-none motion-reduce:active:translate-y-0")

const LETTER_CLASS: Record<ChoiceOptionState, string> = defineClassNames({
  correct: "bg-correct text-on-correct",
  default: "border border-line-strong text-fg-muted",
  muted: "border border-line text-fg-faint",
  selected: "bg-select text-on-select",
  wrong: "bg-wrong text-on-wrong",
})

const TEXT_CLASS = defineClassNames({
  en: "font-reading text-[16px] leading-snug",
  ja: "font-ui text-[15px] leading-relaxed",
})

function CheckIcon() {
  return (
    <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" viewBox="0 0 16 16">
      <path d="m3 8.5 3.2 3L13 4.5" />
    </svg>
  )
}

function CrossIcon() {
  return (
    <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" viewBox="0 0 16 16">
      <path d="m4 4 8 8M12 4l-8 8" />
    </svg>
  )
}

function ChoiceMarks({ isUserChoice, state }: { isUserChoice: boolean, state: ChoiceOptionState }) {
  if (state !== "correct" && !(state === "wrong" && isUserChoice)) return null
  return (
    <span className="flex shrink-0 flex-col items-end gap-0.5 pt-0.5 text-[12px] font-bold">
      {state === "correct" && (
        <span className="inline-flex items-center gap-1 text-correct">
          <CheckIcon />
          正解
        </span>
      )}
      {isUserChoice && (
        <span className={`inline-flex items-center gap-1 ${state === "correct" ? "text-correct" : "text-wrong"}`}>
          {state === "wrong" && <CrossIcon />}
          あなたの回答
        </span>
      )}
    </span>
  )
}

export function ChoiceOption({
  children,
  index,
  isUserChoice = false,
  lang,
  state,
  translation = null,
  onSelect,
}: {
  children: ReactNode
  index: number
  isUserChoice?: boolean
  lang: "en" | "ja"
  state: ChoiceOptionState
  translation?: string | null
  onSelect?: () => void
}) {
  const content = (
    <>
      <span className={`grid size-7 shrink-0 place-items-center rounded-md font-code text-xs font-bold ${LETTER_CLASS[state]}`}>
        {CHOICE_LETTERS[index]}
      </span>
      <span className="flex flex-1 flex-col pt-0.5">
        <span className={`${TEXT_CLASS[lang]} ${state === "muted" ? "text-fg-muted" : "text-fg"}`} lang={lang}>{children}</span>
        {translation !== null && <span className="mt-1 font-ui text-[13px] leading-snug text-fg-muted">{translation}</span>}
      </span>
      <ChoiceMarks isUserChoice={isUserChoice} state={state} />
    </>
  )
  if (!onSelect) return <div className={`${BASE_CLASS} ${STATE_CLASS[state]}`}>{content}</div>
  return (
    <button
      aria-pressed={state === "selected"}
      className={`${BASE_CLASS} ${STATE_CLASS[state]} ${INTERACTIVE_CLASS}`}
      onClick={onSelect}
      type="button"
    >
      {content}
    </button>
  )
}
```

- 部品の上の `/** */` に「`onSelect` を渡さないと押せない表示（採点の後・結果）になる。`muted` は採点の後の、正解でも自分の答えでもない選択肢」を書く
- 記号の配列が 6 つあるのは、読解の選択肢の数を部品が決めないため（今の読解と文法はどちらも 4 つ）
- 押せる状態の `hover:bg-overlay` は既定と選択中のときだけ効かせる（正解・不正解・控えめは `onSelect` を渡さないので押せない）
- design-system の選択肢の高さ 56px 以上（`min-h-14`）、枠 2px、厚み 3px

### `apps/web/src/libs/sound-effects.ts`（足す）

`playChoicePop` の隣に `playCorrectChime`（2 つの正弦波を 80ms ずらして上がる音、合わせて 0.25 秒、音量の山 0.10）と `playWrongTone`（低めの三角波 1 音、0.2 秒、音量の山 0.08）を足し、`useSoundEffects` の戻り値に `playCorrect`・`playWrong` を足す（キーの順）。

```ts
const playCorrect = useCallback(() => playWith(playCorrectChime), [playWith])

const playWrong = useCallback(() => playWith(playWrongTone), [playWith])

return { isEnabled, playChoice, playCorrect, playFlip, playWrong, toggle }
```

音の長さと高さの定数には、ほかの定数と同じく `/** */` で「なぜその値か」（短くて答え合わせの邪魔をしない・責める音にしない）を書く。

### `apps/web/src/features/xp/xp-labels.ts`（足す）

```ts
case "grammar_section_completed":
  return "節を完了"
case "grammar_section_correct_answers":
  return `1 回目で正解 ${item.count} 問`
case "grammar_test_completed":
  return "章末テストを初めて採点"
case "grammar_test_correct_answers":
  return `最高点の更新 ${item.count} 問`
```

`switch` の `case` は今と同じくアルファベット順に並べる。M2-4（#198）が先にマージされていれば、節の 2 つ（`grammar_section_completed`・`grammar_section_correct_answers`）は M3-2 が足す（スキーマに `kind` を足すと網羅の `switch` で web の型チェックが落ちるため。D82 (2) (b)）。この step は残りを足す。M3-10 がまだマージされていない（スキーマの `kind` に `grammar_test_*` が無い）なら、章末テストの 2 つは M3-6 で足す（網羅の `switch` で型が通らないため）。

### `apps/web/src/components/features/grammar/use-exercise-session.ts`（新規）

```ts
"use client"

import { useRouter } from "next/navigation"
import { useRef, useState } from "react"

import type { GrammarAnswer, GrammarSectionCompletionState } from "@repo/api-schema"

import {
  answerGrammarExerciseAction,
  completeGrammarSectionAction,
  type CompleteGrammarSectionActionResult,
} from "@/app/(with-nav)/grammar/[chapterKey]/[sectionName]/actions"
import {
  applyAnswerToRecords,
  type ExerciseFeedback,
  type ExerciseRecord,
  resolveExerciseFlowState,
} from "@/features/grammar/exercise-flow"
import { useSoundEffects } from "@/libs/sound-effects"
import { useActiveSeconds } from "@/libs/use-active-seconds"

type PendingSend = {
  activeSeconds: number
  answer: GrammarAnswer
  clientActivityId: string
  exerciseKey: string
  phase: ExerciseFeedback["phase"]
}

type PendingComplete = {
  activeSeconds: number
  clientActivityId: string
}

export type SendStatus = "failed" | "idle" | "sending"

/**
 * activeSeconds は節を開いてから完了までに数えた秒数（完了の区画の「時間」の札）
 */
export type CompletedResult = Extract<CompleteGrammarSectionActionResult, { status: "completed" }> & { activeSeconds: number }

export function useExerciseSession({
  completedAt,
  exerciseKeys,
  initialCompletion,
  initialRecords,
  sectionKey,
}: {
  completedAt: string | null
  exerciseKeys: readonly string[]
  initialCompletion: GrammarSectionCompletionState
  initialRecords: ExerciseRecord[]
  sectionKey: string
}) {
  const router = useRouter()
  const sound = useSoundEffects()
  const activeSeconds = useActiveSeconds({ initialSeconds: 0, isRunning: true })
  const sentSecondsRef = useRef(0)
  const [records, setRecords] = useState(initialRecords)
  const [completion, setCompletion] = useState(initialCompletion)
  const [feedback, setFeedback] = useState<ExerciseFeedback | null>(null)
  const [pendingSend, setPendingSend] = useState<PendingSend | null>(null)
  const [sendStatus, setSendStatus] = useState<SendStatus>("idle")
  const [reviewIndex, setReviewIndex] = useState<number | null>(null)
  const [pendingComplete, setPendingComplete] = useState<PendingComplete | null>(null)
  const [completeStatus, setCompleteStatus] = useState<"failed" | "idle" | "not_ready" | "sending">("idle")
  const [completedResult, setCompletedResult] = useState<CompletedResult | null>(null)

  const flow = resolveExerciseFlowState({ completedAt, completion, exerciseKeys, feedback, records, reviewIndex })

  const takeActiveSeconds = (): number => {
    const seconds = Math.max(0, activeSeconds - sentSecondsRef.current)
    sentSecondsRef.current = activeSeconds
    return seconds
  }

  const send = async (target: PendingSend) => {
    setSendStatus("sending")
    const response = await answerGrammarExerciseAction(sectionKey, {
      active_seconds: target.activeSeconds,
      answer: target.answer,
      client_activity_id: target.clientActivityId,
      exercise_key: target.exerciseKey,
    })
    if (response.status === "failed") {
      setSendStatus("failed")
      return
    }
    setRecords(previous => applyAnswerToRecords(previous, { answer: target.answer, exerciseKey: target.exerciseKey, result: response.result }))
    setCompletion(response.completion)
    setFeedback({ answer: target.answer, exerciseKey: target.exerciseKey, phase: target.phase, result: response.result })
    setPendingSend(null)
    setSendStatus("idle")
    if (response.result.is_correct) sound.playCorrect()
    else sound.playWrong()
  }

  const submitAnswer = (answer: GrammarAnswer) => {
    if (flow.kind !== "answering" || sendStatus === "sending") return
    const target = {
      activeSeconds: takeActiveSeconds(),
      answer,
      clientActivityId: crypto.randomUUID(),
      exerciseKey: flow.exerciseKey,
      phase: flow.phase,
    }
    setPendingSend(target)
    void send(target)
  }

  const resend = () => {
    if (pendingSend && sendStatus === "failed") void send(pendingSend)
  }

  const goNext = () => {
    if (flow.kind !== "feedback") return
    setFeedback(null)
    if (reviewIndex !== null) setReviewIndex(reviewIndex + 1)
  }

  const startReview = () => {
    setFeedback(null)
    setReviewIndex(0)
  }

  const complete = async () => {
    if (completeStatus === "sending") return
    const target = pendingComplete ?? { activeSeconds: takeActiveSeconds(), clientActivityId: crypto.randomUUID() }
    setPendingComplete(target)
    setCompleteStatus("sending")
    const response = await completeGrammarSectionAction(sectionKey, {
      active_seconds: target.activeSeconds,
      client_activity_id: target.clientActivityId,
    })
    if (response.status === "completed") {
      setCompletedResult({ ...response, activeSeconds: sentSecondsRef.current })
      setPendingComplete(null)
      setCompleteStatus("idle")
      router.refresh()
      return
    }
    setCompleteStatus(response.status)
  }

  return {
    complete,
    completedResult,
    completeStatus,
    completion,
    flow,
    goNext,
    records,
    resend,
    sendStatus,
    startReview,
    submitAnswer,
  }
}
```

- `takeActiveSeconds` の上の `/** */` に「内部の ref（前に送った秒数）を進める。答え・完了のたびに 1 回だけ呼ぶ」を書く（外側の値を書き換える内部関数の決まり）
- 送れなかった答え・完了は state に残し、送り直しでは同じ `clientActivityId` と秒数を送る
- `useActiveSeconds` は 1 秒ごとに描き直すが、区画だけの描き直しで済む（本文は Server Component）

### `apps/web/src/components/features/grammar/GrammarExerciseArea.tsx`（新規）

```tsx
"use client"

import type { GetGrammarSectionProgressResponse, GrammarPublicExercise } from "@repo/api-schema"

import { Button, ButtonLink } from "@/components/ui/Button"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { describeCompletionBlocker, sortExerciseRecords } from "@/features/grammar/exercise-flow"
import type { ResultLink } from "@/features/learning-reward/path-progress"
import { useSoundEffects } from "@/libs/sound-effects"

import { AnsweredExerciseList } from "./AnsweredExerciseList"
import { ExerciseFeedback } from "./ExerciseFeedback"
import { ExerciseView } from "./ExerciseView"
import { SectionCompletePanel } from "./SectionCompletePanel"
import { useExerciseSession } from "./use-exercise-session"

const COMPLETE_BLOCKER_ID = "grammar-complete-blocker"

export function GrammarExerciseArea({
  exercises,
  next,
  nextUp,
  progress,
  sectionLabel,
  sectionMinutes,
  xpTotal,
}: {
  exercises: GrammarPublicExercise[]
  next: ResultLink
  nextUp: { label: string, minutes: number | null }
  progress: GetGrammarSectionProgressResponse
  sectionLabel: string
  sectionMinutes: number
  xpTotal: number | null
}) {
  const exerciseKeys = exercises.map(exercise => exercise.key)
  const session = useExerciseSession({
    completedAt: progress.completed_at,
    exerciseKeys,
    initialCompletion: progress.completion,
    initialRecords: sortExerciseRecords(exerciseKeys, progress.exercises),
    sectionKey: progress.section_key,
  })
  const sound = useSoundEffects()
  const { flow } = session

  if (session.completedResult) {
    return (
      <SectionCompletePanel
        exerciseCount={exercises.length}
        next={next}
        nextUp={nextUp}
        records={session.records}
        result={session.completedResult}
        sectionLabel={sectionLabel}
        sectionMinutes={sectionMinutes}
        xpTotal={xpTotal}
      />
    )
  }

  const blocker = describeCompletionBlocker(session.completion)
  const currentExercise = flow.kind === "answering"
    ? exercises.find(exercise => exercise.key === flow.exerciseKey)
    : flow.kind === "feedback"
      ? exercises.find(exercise => exercise.key === flow.feedback.exerciseKey)
      : undefined

  return (
    <section aria-labelledby="grammar-exercises-heading" className="mt-10 space-y-6" id="exercises">
      <div className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-fg" id="grammar-exercises-heading">確認問題</h2>
          <div className="flex items-center gap-2">
            {(flow.kind === "answering" || flow.kind === "feedback") && (
              <span className="font-display text-sm font-extrabold text-fg-muted tabular-nums">{flow.position.label}</span>
            )}
            <SoundEffectToggle isEnabled={sound.isEnabled} showsLabel={false} onToggle={sound.toggle} />
          </div>
        </div>
        {session.records.length === 0 && flow.kind === "answering" && (
          <p className="mt-1 text-[13px] text-select">全問に答えて完了すると XP がもらえます</p>
        )}
        {(flow.kind === "answering" || flow.kind === "feedback") && (
          <ProgressBar className="mt-3" label="確認問題の進み" size="sm" value={flow.position.current / Math.max(flow.position.total, 1)} />
        )}
        {currentExercise && (flow.kind === "answering" || flow.kind === "feedback") && (
          <ExerciseView
            key={`${currentExercise.key}-${flow.kind === "answering" ? flow.phase : flow.feedback.phase}`}
            exercise={currentExercise}
            feedback={flow.kind === "feedback" ? flow.feedback : null}
            isRetry={flow.kind === "answering" ? flow.phase === "retry" : flow.feedback.phase === "retry"}
            sendStatus={session.sendStatus}
            onResend={session.resend}
            onSubmit={session.submitAnswer}
          />
        )}
        {flow.kind === "feedback" && currentExercise && (
          <ExerciseFeedback exercise={currentExercise} feedback={flow.feedback} nextLabel={flow.nextLabel} onNext={session.goNext} />
        )}
        {flow.kind === "ready" && <p className="mt-4 text-sm text-fg">確認問題をすべて解き終えました</p>}
        {flow.kind === "completed" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="text-sm text-fg">この節は完了しています</p>
            <Button size="sm" variant="secondary" onClick={session.startReview}>もう一度解く</Button>
          </div>
        )}
        {flow.kind === "review_done" && <p className="mt-4 text-sm text-fg">解き終えました</p>}
      </div>

      <AnsweredExerciseList exercises={exercises} records={session.records} />

      {flow.kind === "completed" || flow.kind === "review_done" ? (
        <ButtonLink href={next.href} size="lg" variant="primary">{next.label}</ButtonLink>
      ) : (
        <div>
          <Button
            aria-describedby={blocker ? COMPLETE_BLOCKER_ID : undefined}
            disabled={!session.completion.can_complete || flow.kind === "feedback"}
            isBusy={session.completeStatus === "sending"}
            size="lg"
            variant="primary"
            onClick={() => void session.complete()}
          >
            {session.completeStatus === "sending" ? "記録しています" : "この節を完了する"}
          </Button>
          {blocker && <p className="mt-2 text-[13px] text-fg-muted" id={COMPLETE_BLOCKER_ID}>{blocker}</p>}
          {session.completeStatus === "failed" && (
            <p className="mt-2 text-[13px] text-wrong" role="alert">完了を記録できませんでした。もう一度押してください</p>
          )}
          {session.completeStatus === "not_ready" && (
            <div className="mt-2 flex items-center gap-3" role="alert">
              <p className="text-[13px] text-wrong">答えた記録が変わりました。ページを読み込み直してください</p>
              <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>読み込み直す</Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
```

- `ExerciseView` は `type` で `ChoiceExercise`・`ReorderExercise`・`FillBlankExercise` を選ぶ薄い部品（同じフォルダ。`ExercisePrompt` を上に置く）
- `key` に問題と段階を入れ、次の問題・解き直しに移ったら答えの途中の state（選んだ選択肢・並べた語・入力）を捨てる
- 答えている間の押せる primary は「答える」（`ExerciseView` の中）だけで、「この節を完了する」は押せない見た目（C1）
- 帯が出ている間は「この節を完了する」を押せない（最後の帯の「次へ」を押してから完了する。押し忘れて完了の区画で帯が消えるのを防ぐ）

### `apps/web/src/features/grammar/choice-order.ts`（新規）

下書きの 4 択は正解の多くが 1 番目にある（D73）。web が選択肢を並べ替えて出し、学ぶ人が位置で当てられないようにする。並びは表示のたびに変えず、利用者と設問で決まる（再読み込みでも解き直しでも同じ）。api の採点・記録は元の番号のまま。

```ts
const FNV_OFFSET = 2166136261

const FNV_PRIME = 16777619

const hashText = (text: string): number => {
  let hash = FNV_OFFSET
  for (const char of text) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, FNV_PRIME) >>> 0
  }
  return hash
}

const advanceSeed = (seed: number): number => (Math.imul(seed, 1664525) + 1013904223) >>> 0

/**
 * 利用者と設問で決まる種で選択肢の順を混ぜ、表示の位置ごとの元の番号を返す。同じ利用者と設問ではいつも同じ順。
 * 種の下位のビットは周期が短いので、位置は上位のビットから決める
 */
export const orderChoices = ({
  choiceCount,
  exerciseKey,
  learnerId,
}: {
  choiceCount: number
  exerciseKey: string
  learnerId: number
}): number[] => {
  const order = Array.from({ length: choiceCount }, (_, index) => index)
  let seed = hashText(`${learnerId}:${exerciseKey}`)
  for (let position = order.length - 1; position > 0; position--) {
    seed = advanceSeed(seed)
    const swapWith = Math.floor((seed / 2 ** 32) * (position + 1))
    ;[order[position], order[swapWith]] = [order[swapWith], order[position]]
  }
  return order
}

/**
 * ログインしていない人の見本（M3-8）は利用者の id が無いので、この値を種にする
 */
export const GUEST_LEARNER_ID = 0
```

- `learnerId` は page.tsx が `getUser()` の `id` を `GrammarExerciseArea` → `ExerciseView` に渡す。`ExerciseView` が `orderChoices({ choiceCount: exercise.choices.length, exerciseKey: exercise.key, learnerId })` を求めて `ChoiceExercise` の `order` に渡す
- 表示の番号（`ChoiceOption` の番号と `1`〜`4` のキー）は並べた後の位置。`selectByKey(position)` は `order[position]`（元の番号）を選ぶ

### `apps/web/src/components/features/grammar/ChoiceExercise.tsx`（新規）

```tsx
"use client"

import { useState } from "react"

import type { GrammarAnswer, GrammarPublicExercise } from "@repo/api-schema"

import { ChoiceOption, type ChoiceOptionState } from "@/components/ui/ChoiceOption"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import { isJapaneseText, splitSentenceAtBlank } from "@/features/grammar/exercise-text"
import { useSoundEffects } from "@/libs/sound-effects"

import { InlineCodeText } from "./InlineCodeText"

type ChoiceExerciseData = Extract<GrammarPublicExercise, { type: "choice" }>

const resolveChoiceState = ({
  choiceIndex,
  feedback,
  selectedIndex,
}: {
  choiceIndex: number
  feedback: ExerciseFeedback | null
  selectedIndex: number | null
}): ChoiceOptionState => {
  if (!feedback) return choiceIndex === selectedIndex ? "selected" : "default"
  const correctIndex = feedback.result.correct_answer.type === "choice" ? feedback.result.correct_answer.choice_index : null
  const answeredIndex = feedback.answer.type === "choice" ? feedback.answer.choice_index : null
  if (choiceIndex === correctIndex) return "correct"
  if (choiceIndex === answeredIndex) return "wrong"
  return "muted"
}

export function ChoiceExercise({
  exercise,
  feedback,
  onAnswerChange,
  order,
}: {
  exercise: ChoiceExerciseData
  feedback: ExerciseFeedback | null
  onAnswerChange: (answer: GrammarAnswer | null) => void
  /**
   * 表示の位置ごとの元の番号（orderChoices）
   */
  order: readonly number[]
}) {
  const sound = useSoundEffects()
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const sentence = splitSentenceAtBlank(exercise.sentence)
  const shownIndex = feedback?.answer.type === "choice" ? feedback.answer.choice_index : selectedIndex

  const select = (choiceIndex: number) => {
    setSelectedIndex(choiceIndex)
    onAnswerChange({ choice_index: choiceIndex, type: "choice" })
    sound.playChoice()
  }

  return (
    <div className="mt-4">
      {sentence ? (
        <p className="font-reading text-[18px] leading-relaxed text-fg" lang="en">
          <InlineCodeText text={sentence.before} />
          <span className="mx-1 inline-block min-w-[5ch] border-b-2 border-select px-1 text-center text-select">
            {shownIndex === null ? <span className="sr-only">空所</span> : exercise.choices[shownIndex]}
          </span>
          <InlineCodeText text={sentence.after} />
        </p>
      ) : (
        <blockquote className="border-l-2 border-line-strong pl-4 font-reading text-[18px] leading-relaxed text-fg" lang="en">
          <InlineCodeText text={exercise.sentence} />
        </blockquote>
      )}
      <ul className="mt-5 space-y-2.5">
        {order.map((choiceIndex, position) => (
          <li key={choiceIndex}>
            <ChoiceOption
              index={position}
              isUserChoice={feedback !== null && shownIndex === choiceIndex}
              lang={isJapaneseText(exercise.choices[choiceIndex]) ? "ja" : "en"}
              state={resolveChoiceState({ choiceIndex, feedback, selectedIndex })}
              onSelect={feedback ? undefined : () => select(choiceIndex)}
            >
              <InlineCodeText text={exercise.choices[choiceIndex]} />
            </ChoiceOption>
          </li>
        ))}
      </ul>
    </div>
  )
}
```

`1`〜`4` のキーは `ExerciseView` のカードの `onKeyDown` が受け、`ChoiceExercise` に渡した `selectByKey`（表示の位置を受け、`order[position]` の元の番号で `select` を呼ぶ）を呼ぶ。正誤・答えた印・空所に入れる語は元の番号で照らす（`resolveChoiceState`・`shownIndex` は元の番号のまま）。`resolveChoiceState` は純関数なので `exercise-flow.ts` に移してテストしてもよい（テストを書くなら移す）。

### `apps/web/src/components/features/grammar/ReorderExercise.tsx`（新規）

```tsx
"use client"

import { useState } from "react"

import type { GrammarAnswer, GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import { listRemainingReorderTokens, placeReorderToken, removeReorderToken } from "@/features/grammar/exercise-text"
import { defineClassNames } from "@/libs/class-names"
import { useSoundEffects } from "@/libs/sound-effects"

type ReorderExerciseData = Extract<GrammarPublicExercise, { type: "reorder" }>

const CHIP_CLASS = defineClassNames("inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border-2 border-line-strong bg-raised px-3 font-reading text-[16px] text-fg shadow-[0_3px_0_var(--color-line-strong)] hover:bg-overlay focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus disabled:cursor-default disabled:hover:bg-raised")

const SLOT_CLASS = defineClassNames({
  correct: "border-correct bg-correct-wash",
  open: "border-dashed border-line-strong",
  wrong: "border-wrong bg-wrong-wash",
})

export function ReorderExercise({
  exercise,
  feedback,
  onAnswerChange,
}: {
  exercise: ReorderExerciseData
  feedback: ExerciseFeedback | null
  onAnswerChange: (answer: GrammarAnswer | null) => void
}) {
  const sound = useSoundEffects()
  const [placed, setPlaced] = useState<number[]>([])
  const remaining = listRemainingReorderTokens(exercise.tokens.length, placed)

  const update = (next: number[]) => {
    setPlaced(next)
    onAnswerChange(next.length === exercise.tokens.length ? { tokens: next.map(index => exercise.tokens[index] ?? ""), type: "reorder" } : null)
  }

  const slotTone = feedback ? (feedback.result.is_correct ? "correct" : "wrong") : "open"
  const shownTokens = feedback?.answer.type === "reorder" ? feedback.answer.tokens : placed.map(index => exercise.tokens[index] ?? "")

  return (
    <div className="mt-4" lang="en">
      <div aria-label="並べた語" className={`flex min-h-14 flex-wrap items-center gap-2 rounded-control border-2 p-2 ${SLOT_CLASS[slotTone]}`} role="group">
        {shownTokens.map((token, position) => (
          <button
            key={`${token}-${position}`}
            aria-label={`${token}（押すと戻す）`}
            className={CHIP_CLASS}
            disabled={feedback !== null}
            onClick={() => update(removeReorderToken(placed, position))}
            type="button"
          >
            {token}
          </button>
        ))}
      </div>
      {!feedback && (
        <div aria-label="残りの語" className="mt-4 flex flex-wrap gap-2" role="group">
          {remaining.map(tokenIndex => (
            <button
              key={tokenIndex}
              className={CHIP_CLASS}
              onClick={() => {
                update(placeReorderToken(placed, tokenIndex))
                sound.playChoice()
              }}
              type="button"
            >
              {exercise.tokens[tokenIndex]}
            </button>
          ))}
        </div>
      )}
      {!feedback && placed.length > 0 && (
        <Button className="mt-3" size="sm" variant="ghost" onClick={() => update([])}>やり直す</Button>
      )}
    </div>
  )
}
```

- `Backspace` で最後のチップを戻すのは、カードの `onKeyDown` から渡す `removeLast`（`update(removeReorderToken(placed, placed.length - 1))`）
- チップを置いた・戻したら、フォーカスを残りの次のチップ（無ければ欄の最後のチップ）に移し、`Tab` を押し直さずに続けられるようにする
- 欄と残りのチップは `role="group"` と名前で区別し、置いた数を `aria-live="polite"` の `sr-only` で「3 語を並べました」と伝える

### `apps/web/src/components/features/grammar/FillBlankExercise.tsx`（新規）

```tsx
"use client"

import { useState } from "react"

import type { GrammarAnswer, GrammarPublicExercise } from "@repo/api-schema"

import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import { splitSentenceAtBlank } from "@/features/grammar/exercise-text"
import { defineClassNames } from "@/libs/class-names"

import { InlineCodeText } from "./InlineCodeText"

type FillBlankExerciseData = Extract<GrammarPublicExercise, { type: "fill_blank" }>

const INPUT_CLASS = defineClassNames({
  correct: "border-correct bg-correct-wash",
  open: "border-line-control bg-canvas focus:border-focus focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-focus)_15%,transparent)]",
  wrong: "border-wrong bg-wrong-wash",
})

export function FillBlankExercise({
  exercise,
  feedback,
  onAnswerChange,
  onSubmitRequest,
}: {
  exercise: FillBlankExerciseData
  feedback: ExerciseFeedback | null
  onAnswerChange: (answer: GrammarAnswer | null) => void
  onSubmitRequest: () => void
}) {
  const [text, setText] = useState("")
  const sentence = splitSentenceAtBlank(exercise.sentence)
  const tone = feedback ? (feedback.result.is_correct ? "correct" : "wrong") : "open"
  const shownText = feedback?.answer.type === "fill_blank" ? feedback.answer.text : text

  return (
    <p className="mt-4 font-reading text-[18px] leading-[2.2] text-fg" lang="en">
      <InlineCodeText text={sentence?.before ?? ""} />
      <input
        aria-label="空所に入る語"
        autoCapitalize="off"
        autoComplete="off"
        className={`mx-1 h-11 rounded-control border-2 px-2 font-reading text-[17px] text-fg ${INPUT_CLASS[tone]}`}
        readOnly={feedback !== null}
        size={Math.max(12, shownText.length + 2)}
        spellCheck={false}
        value={shownText}
        onChange={event => {
          setText(event.target.value)
          onAnswerChange(event.target.value.trim() === "" ? null : { text: event.target.value, type: "fill_blank" })
        }}
        onKeyDown={event => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return
          event.preventDefault()
          onSubmitRequest()
        }}
      />
      <InlineCodeText text={sentence?.after ?? ""} />
    </p>
  )
}
```

- 入力欄の枠は design-system の「入力」（2px `line-control`、フォーカスで `focus` と外に 4px の 15%）。`color-mix` が lint の任意値の規則に合わなければ、M1-3 の入力の部品のクラスを使う
- 送るのは入力のまま（ならしは api の `normalizeGrammarAnswerText`）。前後の空白だけの入力は答えにしない

### `apps/web/src/components/features/grammar/ExerciseFeedback.tsx`（新規）

```tsx
"use client"

import { useEffect, useRef } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { Keycap } from "@/components/ui/Keycap"
import type { ExerciseFeedback as Feedback } from "@/features/grammar/exercise-flow"
import { describeCorrectAnswer } from "@/features/grammar/exercise-text"

export function ExerciseFeedback({
  exercise,
  feedback,
  nextLabel,
  onNext,
}: {
  exercise: GrammarPublicExercise
  feedback: Feedback
  nextLabel: string
  onNext: () => void
}) {
  const nextRef = useRef<HTMLButtonElement>(null)
  const { result } = feedback

  useEffect(() => {
    nextRef.current?.focus()
    nextRef.current?.scrollIntoView({ block: "nearest" })
  }, [])

  return (
    <div className={`mt-5 rounded-control border-l-4 p-4 ${result.is_correct ? "border-correct bg-correct-wash" : "border-wrong bg-wrong-wash"}`}>
      <div role="status">
        <p className={`flex items-center gap-2 text-base font-bold ${result.is_correct ? "text-correct" : "text-wrong"}`}>
          <span aria-hidden>{result.is_correct ? "✓" : "✕"}</span>
          {result.is_correct ? "正解" : "もう一度見てみましょう"}
        </p>
        <p className="mt-2 text-sm text-fg">
          <span className="font-bold">正しい答え：</span>
          <span className="font-reading" lang="en">{describeCorrectAnswer(exercise, result.correct_answer)}</span>
        </p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-fg"><span className="font-bold">解説：</span>{result.explanation_ja}</p>
      {!result.is_correct && (
        <p className="mt-2 text-sm leading-relaxed text-fg-muted"><span className="font-bold text-fg">よくある間違い：</span>{result.mistake_ja}</p>
      )}
      <Button ref={nextRef} className="mt-4" size="md" variant="primary" onClick={onNext}>
        {nextLabel}
        <span className="hidden lg:inline"><Keycap isInButton>Enter</Keycap></span>
      </Button>
    </div>
  )
}
```

- `describeCorrectAnswer(exercise, correctAnswer)` を `exercise-text.ts` に足す（4 択は「B is thrown」、並べ替えは `joinReorderTokens`、穴埋めは `text`）。純関数でテストする
- `Button` が `ref` を受けない作りなら、`useEffect` で `document.getElementById` を使わずに、`Button` に `ref` を通す（React 19 は `ref` を props で受けられる）
- 帯の出入りの動き（下から 120ms で出る）は `motion-safe:` だけに付ける（C8）

### `apps/web/src/components/features/grammar/SectionCompletePanel.tsx`（新規）

```tsx
"use client"

import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { PathProgressNote } from "@/components/features/learning-reward/PathProgressNote"
import { ButtonLink } from "@/components/ui/Button"
import { countFirstCorrect, type ExerciseRecord } from "@/features/grammar/exercise-flow"
import { describeNextUp, resolveGrammarSectionReaction, resolveSectionCompleteActions } from "@/features/grammar/section-complete"
import type { ResultLink } from "@/features/learning-reward/path-progress"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"

import type { CompletedResult } from "./use-exercise-session"

export function SectionCompletePanel({
  exerciseCount,
  next,
  nextUp,
  records,
  result,
  sectionLabel,
  sectionMinutes,
  xpTotal,
}: {
  exerciseCount: number
  next: ResultLink
  nextUp: { label: string, minutes: number | null }
  records: readonly ExerciseRecord[]
  result: CompletedResult
  sectionLabel: string
  sectionMinutes: number
  xpTotal: number | null
}) {
  const { rewards } = result
  const exerciseKeys = records.map(record => record.exercise_key)
  const firstCorrectCount = countFirstCorrect(exerciseKeys, records)
  const reaction = resolveGrammarSectionReaction({ exerciseCount, firstCorrectCount, isFirstCompletion: result.isFirstCompletion, sectionLabel })
  const actions = resolveSectionCompleteActions({ hasCompletedTile: rewards.path.completed_tiles.length > 0, next })

  return (
    <div className="mt-10 rounded-card border border-line bg-surface p-6 shadow-card">
      <CompletionHero
        extra={(
          <div className="mt-5 space-y-4 text-left">
            <PathProgressNote completedTiles={rewards.path.completed_tiles} />
            <p className="text-center text-[13px] text-fg-muted">{describeNextUp(nextUp)}</p>
          </div>
        )}
        hasChime={reaction.motion === "celebrate"}
        isAnimated
        reaction={reaction}
        streakDays={rewards.streak.is_first_of_day ? rewards.streak.current : null}
        wrongAnswers={null}
      >
        <CompletionStats
          footnote={result.isFirstCompletion
            ? describeXpBreakdownSummary({ breakdown: rewards.xp.breakdown, total: xpTotal === null ? null : xpTotal + rewards.xp.earned })
            : null}
        >
          <CompletionStatCard
            format="count"
            label="1 回目の正解"
            order={0}
            suffix={` / ${exerciseCount}`}
            tone="correct"
            value={firstCorrectCount}
          />
          {result.isFirstCompletion && <CompletionStatCard format="xp" label="得た XP" order={1} tone="xp" value={rewards.xp.earned} />}
          <CompletionStatCard
            format="duration"
            label="時間"
            note={`目安 ${sectionMinutes} 分`}
            order={2}
            tone="muted"
            value={result.activeSeconds}
          />
        </CompletionStats>
      </CompletionHero>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <ButtonLink href={actions.primary.href} size="lg" variant="primary">{actions.primary.label}</ButtonLink>
        {actions.secondary.map(link => (
          <ButtonLink key={link.href} href={link.href} size="md" variant="secondary">{link.label}</ButtonLink>
        ))}
      </div>
    </div>
  )
}
```

- XP の累計は、ページを開いたときの累計（`getUserStats`）にこの完了で得た XP を足したもの（M2-4 の単語帳のふりかえりと同じ考え方）
- 札が 2 つのとき（もう一度完了した）は、M2-4 の `CompletionStats` の並び（`grid-flow-col auto-cols-fr`）で 2 つが等しい幅になる
- 見出しへのフォーカスと 1.5 秒の出る順は `CompletionHero` が持つ。区画を出したら、区画の上端が画面に入るようにスクロールする（確認問題のカードの場所に出るので、ページの下の方にある）

### `apps/web/src/components/features/grammar/AnsweredExerciseList.tsx`（新規）

答えた問題（`records` を節の順に）を `<details>` にまとめる。見出し `<summary>` は「答えた問題 2」。問題ごとに番号（「問 1」）、1 回目の ✓ / ✕ と（2 回以上答えたら）最後の ✓ / ✕、問い、最後の答え（`describeAnswer`）、正しい答え、解説。記録が 0 件なら何も描かない。中身は Server から来た `last_result` を描くだけで、新しく取得しない。

### `apps/web/src/components/features/grammar/GrammarToc.tsx`（足す）

```tsx
{state === "completed" && (
  <span className="ml-auto inline-flex items-center text-primary">
    <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" viewBox="0 0 16 16">
      <path d="m3 8.5 3.2 3L13 4.5" />
    </svg>
    <span className="sr-only">完了</span>
  </span>
)}
{state === "in_progress" && <span className="ml-auto text-[12px] text-fg-muted">途中</span>}
```

`GrammarToc` に `sectionStates?: ReadonlyMap<string, GrammarSectionState>` を足し、節の行で `sectionStates?.get(section.key) ?? "not_started"` を読む。渡されないとき（ログインしていない。M3-8）は印を出さない。

### `apps/web/src/app/(with-nav)/grammar/[chapterKey]/[sectionName]/page.tsx`（足す）

M3-4 の取得に `loadSectionLearnerState` を並べ、確認問題の枠を差し替える。

```tsx
const [catalog, section, learner] = await Promise.all([
  grammarContentApi.getCatalog(),
  grammarContentApi.getSection(sectionKey),
  loadSectionLearnerState(sectionKey),
])
```

```tsx
<GrammarToc
  chapter={chapter}
  currentSectionKey={section.key}
  sectionStates={learner.status === "signed_in" ? buildGrammarSectionStateMap(learner.progress) : undefined}
/>
```

```tsx
{learner.status === "signed_in" ? (
  <GrammarExerciseArea
    exercises={section.exercises}
    next={nextLink}
    nextUp={nextUp}
    progress={learner.sectionProgress}
    sectionLabel={formatGrammarSectionNumber(chapter.number, section.number)}
    sectionMinutes={section.minutes}
    xpTotal={learner.xpTotal}
  />
) : learner.status === "unavailable" ? (
  <GrammarExerciseUnavailable />
) : (
  <GrammarExerciseSlot exercises={section.exercises} />
)}
```

- `nextUp` は `resolveAdjacentGrammarPages`（M3-4）の次の `label` と、カタログの次の節（章の最後なら章末テスト）の `minutes`。カタログに分が無ければ `null`
- `nextLink` は `resolveAdjacentGrammarPages`（M3-4）の次から作る（[`section-complete.ts`](#appswebsrcfeaturesgrammarsection-completets新規) の説明）
- `GrammarExerciseUnavailable` は「確認問題を読み込めませんでした」と、`router.refresh()` を呼ぶ secondary「読み込み直す」の小さな Client Component（B4）
- `GrammarToc` と `GrammarExerciseSlot` の props の名前は M3-4 の実装に合わせる

### `loading.tsx`（変える）

M3-4 の骨組みの確認問題の箱を、`GrammarExerciseArea` の最初の状態（見出し・進み具合・問い・選択肢 4 つ・答える）と同じ高さにする（読み込み後にずれない。C10）。

## 動作確認

### テスト

#### `apps/web/test/features/grammar/exercise-flow.test.ts`（新規）

```ts
import { describe, expect, it } from "vitest"

import {
  applyAnswerToRecords,
  buildExerciseQueue,
  countFirstCorrect,
  describeCompletionBlocker,
  type ExerciseRecord,
  resolveExerciseFlowState,
} from "@/features/grammar/exercise-flow"

const KEYS = ["a", "b", "c"]

const correctResult = {
  correct_answer: { choice_index: 1, type: "choice" as const },
  explanation_ja: "解説",
  is_correct: true,
  mistake_ja: "よくある間違い",
}

const wrongResult = { ...correctResult, is_correct: false }

const buildRecord = (overrides: Partial<ExerciseRecord> & { exercise_key: string }): ExerciseRecord => ({
  answer_count: 1,
  first_is_correct: true,
  last_answer: { choice_index: 1, type: "choice" },
  last_result: correctResult,
  ...overrides,
})

describe("buildExerciseQueue", () => {
  describe("正常系", () => {
    it("未回答があれば 1 回目を節の順に出す", () => {
      expect(buildExerciseQueue({
        completion: { can_complete: false, retry_exercise_keys: ["a"], unanswered_exercise_keys: ["c", "b"] },
        exerciseKeys: KEYS,
      })).toEqual({ keys: ["b", "c"], phase: "first_pass" })
    })

    it("未回答が無く解き直しがあれば解き直しを出す", () => {
      expect(buildExerciseQueue({
        completion: { can_complete: false, retry_exercise_keys: ["c", "a"], unanswered_exercise_keys: [] },
        exerciseKeys: KEYS,
      })).toEqual({ keys: ["a", "c"], phase: "retry" })
    })

    it("両方無ければ ready", () => {
      expect(buildExerciseQueue({
        completion: { can_complete: true, retry_exercise_keys: [], unanswered_exercise_keys: [] },
        exerciseKeys: KEYS,
      })).toEqual({ keys: [], phase: "ready" })
    })
  })

  describe("異常系", () => {
    it("中身に無いキーは出さない", () => {
      expect(buildExerciseQueue({
        completion: { can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: ["removed"] },
        exerciseKeys: KEYS,
      })).toEqual({ keys: [], phase: "ready" })
    })
  })
})
```

ほかに書くテスト（同じファイル）：

| 関数 | ケース |
| --- | --- |
| `resolveExerciseFlowState` | まだ 1 問も答えていない（`answering`・「1 / 3」）、2 問答えた後（「3 / 3」）、帯が出ている間は返事で `completion` が変わっても帯の問題のまま（「2 / 3」）、1 回目の最後の帯で解き直しがある（`nextLabel` が「間違えた問題を解き直す」）、解き直し（「解き直し 1 / 2」）、解き直しの最後の帯（「次へ」）、全部そろった（`ready`）、`completed_at` がある（`completed`）、復習（「1 / 3」→ 最後の帯は「解き終える」→ `review_done`） |
| `describeCompletionBlocker` | 未回答だけ・解き直しだけ・両方・どちらも無い（null） |
| `applyAnswerToRecords` | 初めての答えで行が増え `first_is_correct` が返事の正誤、2 回目は `answer_count` が増え `first_is_correct` は変わらない、ほかの行は変わらない |
| `countFirstCorrect` | 中身に無いキーを数えない |
| `sortExerciseRecords` | 節の順に並ぶ、中身に無いキーは落ちる |

#### `apps/web/test/features/grammar/exercise-text.test.ts`（新規）

| 関数 | ケース |
| --- | --- |
| `splitSentenceAtBlank` | 空所が真ん中・先頭・末尾、空所が無い（null） |
| `splitInlineCode` | `` The `onChange` handler `` が 3 つに分かれる、`` ` `` が奇数なら 1 つの地の文、`` ` `` が無い |
| `isJapaneseText` | 英文（false）、和文（true）、`` `orders` テーブル `` の混ざった文（true） |
| `placeReorderToken` / `removeReorderToken` / `listRemainingReorderTokens` | 同じ語が 2 つある並べ替えで添字で区別、置いた添字をもう一度置かない、真ん中を戻す |
| `describeCorrectAnswer` | 4 択（「B is thrown」）、並べ替え（句読点つきのチップを空白でつなぐ）、穴埋め |

#### `apps/web/test/features/grammar/section-complete.test.ts`（新規）

`resolveGrammarSectionReaction`（全問・半分ちょうど・半分未満・0 問、初めての完了ともう一度の完了で見出しが替わる）、`describeNextUp`（分がある・無い）と `resolveSectionCompleteActions`（マスが埋まった → 主要が「ボードに戻る」で補助が次、埋まらない → 主要が次）。

#### `apps/web/test/features/grammar/choice-order.test.ts`（新規）

```ts
import { orderChoices } from "@/features/grammar/choice-order"

describe("orderChoices", () => {
  describe("正常系", () => {
    it("同じ利用者と設問ではいつも同じ順", () => {
      const input = { choiceCount: 4, exerciseKey: "passive-voice.basics.q1", learnerId: 40 }
      expect(orderChoices(input)).toEqual(orderChoices(input))
    })

    it("どの並びも 4 つの選択肢の並べ替え", () => {
      for (let learnerId = 1; learnerId <= 50; learnerId++) {
        expect([...orderChoices({ choiceCount: 4, exerciseKey: "passive-voice.basics.q1", learnerId })].sort()).toEqual([0, 1, 2, 3])
      }
    })

    it("多くの設問で、元の 1 番目（下書きで正解が多い位置）の表示の位置が 4 つにほぼ均等に散る", () => {
      const counts = [0, 0, 0, 0]
      for (let question = 0; question < 400; question++) {
        const order = orderChoices({ choiceCount: 4, exerciseKey: `chapter.section.q${question}`, learnerId: 40 })
        counts[order.indexOf(0)] += 1
      }
      for (const count of counts) {
        expect(count).toBeGreaterThan(60)
        expect(count).toBeLessThan(140)
      }
    })
  })

  describe("異常系", () => {
    it("選択肢が 1 つなら並べ替えない", () => {
      expect(orderChoices({ choiceCount: 1, exerciseKey: "k", learnerId: 0 })).toEqual([0])
    })
  })
})
```

#### `apps/web/test/features/learning-reward/path-progress.test.ts`（新規）

```ts
import { describeCompletedTiles } from "@/features/learning-reward/path-progress"

const TILE = { is_unit_completed: false, key: "passive-voice.basics", title: "受動態の基本", unit_title: "受動態" }

describe("describeCompletedTiles", () => {
  describe("正常系", () => {
    it("ユニットの途中のマス 1 つはマスの名前を出す", () => {
      expect(describeCompletedTiles([TILE])).toEqual({
        detail: "受動態の「受動態の基本」を終えました。ボードに戻ると、次のマスへ進みます",
        heading: "マスを 1 つ進めました",
      })
    })

    it("2 つ進んだら数と最後のマスの名前を出す（棚で先に終えていた節を続けて埋めたとき）", () => {
      expect(describeCompletedTiles([TILE, { ...TILE, key: "passive-voice.tenses-and-modals", title: "時制と助動詞の受動態" }])).toEqual({
        detail: "受動態の「時制と助動詞の受動態」まで終えました。ボードに戻ると、次のマスへ進みます",
        heading: "マスを 2 つ進めました",
      })
    })

    it("どれかがユニットを終えたらユニットの完了", () => {
      expect(describeCompletedTiles([{ ...TILE, is_unit_completed: true, key: "passive-voice.test", title: "章末テスト" }])?.heading).toBe("ユニットを完了しました")
    })
  })

  describe("異常系", () => {
    it("埋まったマスが無ければ null", () => {
      expect(describeCompletedTiles([])).toBeNull()
    })
  })
})
```

#### `apps/web/test/features/grammar/grammar-toc.test.ts`（足す）

`buildGrammarSectionStateMap`（完了・途中・行が無い節は `get` で undefined）。

#### `apps/web/test/features/xp/xp-labels.test.ts`（足す）

文法の 4 つの名前（`1 回目で正解 2 問` など、文字列そのもの）。

#### `apps/web/test/components/ui/ChoiceOption.test.tsx`（新規）

- `onSelect` を渡すと `button` で、名前に記号と選択肢の文が入り、`selected` で `aria-pressed` が true
- `onSelect` を渡さないと `button` が無い
- `correct` は「正解」、`wrong` と `isUserChoice` は「あなたの回答」の文字が出る（色だけに頼らない）
- `lang` が `en` の選択肢の文に `lang="en"`

#### `apps/web/test/components/features/grammar/ReorderExercise.test.tsx`（新規）

- 残りのチップを押すと欄に移り、欄のチップを押すと戻る
- 全部置くまで `onAnswerChange` に null、全部置くと `tokens` を置いた順で渡す（同じ語が 2 つでも順のとおり）
- `Enter` でチップを置ける（`user.keyboard`）

#### `apps/web/test/components/features/grammar/FillBlankExercise.test.tsx`（新規）

- `Enter` で `onSubmitRequest`、変換中（`isComposing`）は呼ばない
- 空白だけの入力は `onAnswerChange(null)`

### コマンド

```bash
pnpm --filter "web^..." build
pnpm --filter web test test/features/grammar test/features/xp test/components/ui/ChoiceOption test/components/features/grammar
pnpm --filter web typecheck
pnpm lint:fix
```

### D3 のシナリオ

前提：M3-2 までの api を起動し、ローカルは下書きが見える（`GRAMMAR_SHOW_DRAFTS` 無し・`NODE_ENV` が production でない）。`/api/dev/login?as=alice` でログイン。受動態の章（M3-1 の見本の章）を使う。

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（全問正解） | alice、受動態の記録なし | `/grammar/passive-voice/basics` を開き、3 問とも正解して「この節を完了する」 | 1 問目の前に「全問に答えて完了すると XP がもらえます」、答えた後は消える。帯は ✓「正解」と解説。完了の区画に「6-1 を完了しました」・ルミ `celebrate`・+XP（節の完了と 1 回目の正解 3 問）・主要ボタン「次の節へ」。目次の 6-1 に ✓ |
| 正常（間違えて解き直す） | alice、`tenses-and-modals` の記録なし | 1 問目をわざと間違え、残りを正解、「間違えた問題を解き直す」、解き直しで正解して完了 | 不正解の帯に ✕「もう一度見てみましょう」・正しい答え・解説・よくある間違い。全問の後に「解き直し 1 / 1」。完了の区画のルミ `cheer`、XP の正解の行は 1 回目の正解の数だけ |
| 正常（3 形式） | alice | 4 択（空所あり・空所なしで和文の選択肢）・並べ替え（`production.` の句読点つきのチップ）・穴埋め（`gets called`・`Is  Called.` のように大文字と空白とピリオド） | 4 択の空所に選んだ語が入る。空所なしは文が引用の形、和文の選択肢は UI の書体。並べ替えは句読点つきのまま採点される。穴埋めはならされて正解 |
| 境界（2 回目も間違える） | alice | 1 問目を 2 回とも間違えて完了 | 2 回目も解説が出て、完了できる |
| 境界（途中で閉じる） | alice | 2 問答えてタブを閉じ、開き直す | 「3 / 3」から続く。「答えた問題 2」に 2 問の結果。目次の節は「途中」 |
| 境界（完了済み） | alice、6-1 完了 | `/grammar/passive-voice/basics` を開き「もう一度解く」 | 「この節は完了しています」。もう一度解くと「1 / 3」から。最後に「解き終えました」と主要ボタン「次の節へ」。XP は増えない（ナビの累計が変わらない） |
| 境界（章の最後の節） | alice | `practice` を完了 | 主要ボタン「章末テストへ」（`/grammar/passive-voice/test`） |
| 境界（409） | alice、`practice` を全部答えた状態 | 完了を押す前に、dev の DB で `practice` の答えの行を 1 つ消す（下の SQL）→「この節を完了する」 | 「答えた記録が変わりました。ページを読み込み直してください」と「読み込み直す」。読み込み直すと未回答が 1 つ |
| エラー（送れない） | alice | 答える前に api を止め、答える → api を起動して「もう一度送る」 | 「送れませんでした」と「もう一度送る」。送り直すと帯が出る。DB の `grammar_activities` の答えの行は 1 つだけ（同じ `client_activity_id`） |
| エラー（読み込めない） | alice | api を止めて節を開く | 本文は出る（キャッシュ）。確認問題の区画は「確認問題を読み込めませんでした」と「読み込み直す」 |
| 4 択の並び（D73） | alice と bob | 同じ節を alice と bob で開き、4 択の選択肢の順を比べる。alice で再読み込みし、間違えて解き直しに進む | 2 人で順が違う（設問によっては同じこともある）。alice の順は再読み込みでも解き直しでも変わらない。`1`〜`4` で表示どおりの選択肢が選ばれ、送った答えの `choice_index` は元の番号（開発ツールの通信で確かめる）。正誤の印が正しい選択肢に付く |
| キーボードだけ | alice | マウスを使わずに 3 形式の節を最後まで（`Tab`・`1`〜`4`・`Enter`・`Backspace`） | 完了の区画まで行ける。フォーカスの輪が常に見える。帯が出るとフォーカスが「次の問題へ」、次の問題で問いに移る |
| 効果音 | alice | カードの効果音のボタンでオフにして答える | 選ぶ・置く・正誤の音が鳴らない。単語帳・解答の設定も同じくオフ |
| マスが埋まる（M3-7b の後） | alice、現在地が `passive-voice.basics` のマス | 6-1 を完了 | 「マスを 1 つ進めました」、主要ボタン「ボードに戻る」、補助「次の節へ」 |
| 375px | alice | 375×667 で 3 形式を解く | 横にはみ出さない。チップが折り返す。帯が下のタブに隠れない。押せるものは 44px 以上 |

記録を戻す SQL（dev の DB）：

```sql
DELETE FROM grammar_activities
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');

DELETE FROM grammar_section_progress
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');
```

409 を起こす SQL（`practice` の最後の答えを 1 つ消す）：

```sql
DELETE FROM grammar_activities
WHERE id = (
  SELECT id FROM grammar_activities
  WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')
    AND section_key = 'passive-voice.practice' AND kind = 'answer'
  ORDER BY created_at DESC, id DESC
  LIMIT 1
);
```

スクリーンショット（`docs/screenshots/web-grammar-exercises/`、1280px と 375px）：答えている（4 択・並べ替え・穴埋め）、正解の帯、不正解の帯、解き直し、完了できない（理由の行）、完了の区画、完了済み、読み込めない、目次の完了と途中の印。動き：帯の出方（通常と reduced motion）の GIF（D4）。Lighthouse：節のページ（C11。main と PR の中央値）。

### 参考のサービスとの比較

品質ゲートの C-2「練習」「結果・完了」と、「解説」の目次の行。PR では Duolingo のレッスンの答え合わせ（分析チームの資料の画面）と並べて判定を埋める。

| 観点 | 参考 | tech-english | 判定の見込み |
| --- | --- | --- | --- |
| ★ 答えた直後に正誤と解説が出る | Duolingo の下の帯（正誤と正しい答え） | 帯に正誤・正しい答え・解説・よくある間違い | 上回る |
| ★ 今が何問目か（n / N）と残り | Duolingo の上の進み具合のバー（数は無い） | 「2 / 3」とバー、「解き直し 1 / 1」 | 上回る |
| ★ キーボードだけで最後まで終えられる | Duolingo の web（`Enter` で答え合わせ・次へ、数字で選ぶ） | `1`〜`4`・`Enter`・チップの `Enter` と `Backspace` | 同等 |
| 正誤は色と印の両方 | 緑 / 赤の帯と記号 | ✓ / ✕ と文字、選択肢の「正解」「あなたの回答」 | 同等 |
| 途中でやめても答えた分が残る | レッスンの途中でやめると最初から | 1 問ごとに記録し、開き直すと続きから | 上回る |
| 間違えた問題の扱い | 最後に間違えた問題をもう一度 | 全問の後に間違えた問題だけを 1 回ずつ（止めない） | 同等 |
| ★ 得たものが最初に分かる（結果・完了） | レッスンの完了の XP と時間 | 完了の区画の見出しの次に XP と内訳 | 同等 |
| ★ 次の行動が 1 つに決まっている | 「続ける」 | 主要ボタン 1 つ（ボードに戻る / 次の節へ / 章末テストへ） | 同等 |
| キャラクターの反応が結果に合っている | 結果に応じたキャラクター | 1 回目の正答でルミの 3 つのポーズと文 | 同等 |
| ★ 目次で現在地と完了が分かる（解説） | HTB Academy の右のパネルの緑の ✓ | 左の目次にいまの節の印と ✓・「途中」 | 上回る（M3-4 の比較表の完了の行をここで埋め直す。README の未決 2） |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 3 形式すべてで、正解・不正解の表示と解説が出る。正誤は色と印の両方（ロードマップ） | D3 の「3 形式」・スクリーンショット・`ChoiceOption.test.tsx` |
| マウスを使わずに節を最後まで終えられる（ロードマップ） | D3 の「キーボードだけ」 |
| Duolingo のレッスンの答え合わせとの比較表（ロードマップ） | 上の表を PR に |
| ★ 間違えた問題を 1 回解き直してから完了でき、2 回目も間違えても完了できる（README の未決 4） | D3 の「間違えて解き直す」「2 回目も間違える」・`exercise-flow.test.ts` |
| ★ 途中で閉じても答えた分が残り、続きから解ける（C-2「練習」） | D3 の「途中で閉じる」 |
| ★ 目次に完了と途中の印（C-2「解説」の ★。M3-4 から移した完了条件） | D3・スクリーンショット |
| ★ 完了の区画が読解の結果と同じ形（ルミ → 見出し → 一言 → 札 3 つ → 内訳 → 連続日数 → マスの進み → 「次は」→ 主要ボタン 1 つ。D80 (4)）で、1.5 秒以内に出終わり押せば飛ぶ。答えている間はルミ・XP の数を出さない（B8・C1・C8） | D3・スクリーンショット・録画（D4） |
| ★ マスの進みの文（1 つ・2 つ以上・ユニットの完了・無し）の純関数にテストがある（E6。O16 で M2-7 から移した `describeCompletedTiles`） | `path-progress.test.ts` |
| ★ 4 択の選択肢を利用者と設問で決まる順に並べて出し、再読み込みと解き直しで順が変わらない。答えは元の番号で送り、正誤の印が正しい選択肢に付く。正解の表示の位置が散る（D73。利用者の視点の H2） | `choice-order.test.ts`、D3 の「4 択の並び」、スクリーンショット |
| ★ 送り直しで記録が 2 つにならない（同じ `client_activity_id`） | D3 の「送れない」と DB の行の数 |
| ★ `ChoiceOption` が design-system の 4 状態と D20 の記号を持つ（D23 (1) の部品） | `ChoiceOption.test.tsx`・スクリーンショット |
| ★ 節のページの Lighthouse が main より下がっていない（C11） | PR に main と PR の値 |
| ★ mobile の型チェックが通る（web だけの変更だが、`pnpm typecheck` を全部流す） | `pnpm typecheck` |

## 次の step での利用

- **M3-11**：`ChoiceOption` を読解の `QuestionPanel` の選択肢に使う
- **M3-6**：`ChoiceExercise`・`ReorderExercise`・`FillBlankExercise` を章末テストでも使う（`feedback` に null を渡すと正誤を出さない）。`InlineCodeText`・`exercise-text.ts` も使う。`xp-labels.ts` の章末テストの 2 つ（この step で足していなければ）
- **M3-8**：`loadSectionLearnerState` の `signed_out` で、確認問題の区画を見本の 1 問と「ログインして確認問題を解く」に差し替える
- **M3-7b**：完了の区画が `rewards.path.completed_tiles` で「ボードに戻る」になる（この step で作り済み。M3-7b の後に D3 の「マスが埋まる」を確かめ直す）
- **M3-6（章末テスト）**：`PathProgressNote`・`BOARD_HREF`・`ResultLink` を使う
- **公開の後**：ヒントで本文の段落を光らせる（README の M3 で作らないもの）。api が見込みの XP を返すようになったら、始める前の文に数を出す
