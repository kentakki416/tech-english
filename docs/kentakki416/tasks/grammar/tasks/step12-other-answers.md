# step12: 別解で正解したときは、その答えを正しい答えとして出し、ほかの答え方を添える（M9-G12a）

文法の確認問題と章末テストで、並べ替えの `answers`・穴埋めの `accepted` の 2 つめ以降（別解）で正解しても、画面に「正解。正しい答えは（1 つめの候補）です」と出る。api の `correct_answer` が、答えに依らずいつも 1 つめの候補を返すため。正解した人に別の文を「正しい答え」と見せると、自分の答えが本当は違うのかと迷わせる。公開中の教材では 27 問（並べ替え 12・穴埋め 15）に別解がある。

範囲は domain・api・web。DB は変えず、答えの記録から毎回求める。mobile は文法の画面を持たないので、型チェックが通ることだけを確かめる。

## 目次

- [変えるファイル](#変えるファイル)
- [処理フロー](#処理フロー)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
- [完了条件](#完了条件)

## 変えるファイル

| 場所 | 内容 |
| --- | --- |
| `domain/core` の `rules/grammar.ts`・`types/grammar.ts` | 採点（`gradeGrammarAnswer`）が、正解のときに合った候補の位置（`matchedCandidateIndex`）も返す。`findGrammarCorrectAnswer` を、答えと記録した正誤から正しい答えとほかの答え方を返す `resolveGrammarCorrectAnswers` に替える |
| `domain/api-schema` の `grammar-progress.ts` | `grammarAnswerResultSchema` に `other_answers`（答えの配列、`.default([])`）を足す。`correct_answer` の意味を、下の「正しい答え」に替える |
| `apps/api` の `controller/grammar-progress/mapper.ts` | 答えの結果を、設問・答え・記録した正誤から作る。節の答え・節の進み・章末テストの採点と成績の 4 か所がこれを通る |
| `apps/api` の `service/grammar-progress-service.ts` | 節の答えの view（`GrammarAnswerView`）に答えを足す。再送は記録した答えを返す |
| `apps/web` の `ExerciseResultDetails`・`AnsweredExerciseList`・`ExerciseView`・`features/grammar/exercise-text.ts` | 正しい答えの下に「ほかの答え方：…」を 1 行出し、読み上げにも続ける |

## 処理フロー

```mermaid
sequenceDiagram
    participant W as web
    participant A as api（mapper）
    participant D as domain
    W->>A: 答え（節の答え・章末テストの提出）／開き直し（節の進み・章末テストの成績）
    A->>D: resolveGrammarCorrectAnswers（設問・答え・記録した正誤）
    D->>D: 正解なら gradeGrammarAnswer で合った候補の位置を求める
    D-->>A: 正しい答え・ほかの答え方
    A-->>W: correct_answer・other_answers
    W->>W: 正しい答えの下に「ほかの答え方：…」、読み上げにも続ける
```

## 設計方針

- **正しい答え**：記録した正誤が正解で、答えが今の候補のどれかに合えば、その候補。そうでなければ 1 つめの候補（教材の手引きで一番自然な形を最初に書く決まり）。選択は正解の番号
- **ほかの答え方**：正しい答えにしなかった候補を、教材の順に並べたもの。選択は空
- **記録した正誤で分ける**：開き直したときは今の教材で答えを照らし直すので、教材が後から候補を足し外ししても、画面の正誤（`is_correct`）と正しい答えが食い違わないようにする（不正解と出ているのに正しい答えが自分の答え、を起こさない）
- **推奨で決めたこと**（D270）：(a) 不正解のときも、ほかの答え方を出す (b) 正しい答えには、学習者が打った文字ではなく合った候補の文字を出す (c) 既存の `correct_answer` の意味を変える（古い web が新しい api を読んでも、正解した人に自分の合わせた答えが出る）。`other_answers` は `.default([])` で、古い api の返事は空として読む
- **web で出す所**：正誤の帯（`ExerciseResultDetails`。確認問題と章末テストの結果の両方が使う）、読み上げ（`ExerciseView` の `role="status"`）、開き直した節の「答えた問題」の一覧（`AnsweredExerciseList`）。ほかの答え方が 2 つ以上なら、画面では前後に空白を入れた「 ／ 」で区切り（穴埋めも並べ替えも同じ。並べ替えの文を「・」でつなぐと文の切れ目が読めないため。#409 の相互レビューの imo-1 で統括が決めた）、読み上げは「・」でつなぐ。正誤の色・記号と文言の形は変えない

## 対応内容

1. domain：`GrammarGradeResult` の `graded` に `matchedCandidateIndex: number | null` を足し、`resolveGrammarCorrectAnswers` と型 `GrammarCorrectAnswers` を足す。`findGrammarCorrectAnswer` は使う所が無くなるので消す
2. api-schema：`other_answers` を足す
3. api：mapper の `convertGrammarAnswerResultToResponse` を `{ answer, exercise, isCorrect }` を受ける形にし、4 か所から呼ぶ。節の答えの view に答えを足す
4. web：`describeOtherGrammarAnswers`（ほかの答え方を「 ／ 」で区切った文、無ければ null）と `describeAnswerResultAnnouncement`（読み上げの文）を `exercise-text.ts` に置き、3 つの部品から使う

## 動作確認

- domain のテスト：選択・1 つめで正解・別解で正解（穴埋め・並べ替え）・不正解・候補が 1 つ、記録した正誤と今の候補が食い違うとき
- api のテスト：節の答えで別解に正解した答えの `correct_answer` がその別解で `other_answers` に 1 つめの候補（節の進みでも同じ）、間違えたとき、章末テストの採点の結果と成績（mapper）、再送は記録した答えを返す。テストの教材の `alpha-fill` に別解 `gets called` を足す
- web のテスト：正誤の帯の「ほかの答え方：」の行と読み上げの文、ほかの答え方が無いとき
- 画面：alice で第 5 章の `cannot-recover` に `can't` と答えた 375px・1280px（正しい答えが can't、ほかの答え方が cannot・can not）、1 つめ（cannot）で正解、わざと間違えたとき。章末テストの結果の画面でも同じ

## 完了条件

- 上のテストが CI で通り、mobile の型チェックが通る
- 動作確認のコメントに 3 つの場合の 375px・1280px のスクリーンショットと読み上げの文がある
