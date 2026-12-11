import type { GrammarAnswerResultResponse, GrammarPublicExercise } from "@repo/api-schema"

import { describeGrammarAnswer, isJapaneseText } from "@/features/grammar/exercise-text"

import { GrammarInlineText } from "./GrammarInlineText"

/**
 * 1 問の採点の結果（正誤・正しい答え・解説）を出し、不正解ならよくある間違いも出す。正しい答えは、日本語でなければ英文の書体で出す
 */
export function ExerciseResultDetails({
  choiceOrder,
  exercise,
  result,
}: {
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  result: GrammarAnswerResultResponse
}) {
  const correctAnswer = describeGrammarAnswer({ answer: result.correct_answer, choiceOrder, exercise })

  return (
    <>
      <div>
        <p className={`flex items-center gap-2 text-base font-bold ${result.is_correct ? "text-correct" : "text-wrong"}`}>
          <span aria-hidden>{result.is_correct ? "✓" : "✕"}</span>
          {/**
            * 不正解は責める言葉にせず、正しい答えと理由で学べるようにする
            */}
          {result.is_correct ? "正解" : "もう一度見てみましょう"}
        </p>
        <p className="mt-2 text-sm text-fg">
          <span className="font-bold">正しい答え：</span>
          {isJapaneseText(correctAnswer) ? <GrammarInlineText text={correctAnswer} /> : (
            <span className="font-reading text-[15px]" lang="en"><GrammarInlineText text={correctAnswer} /></span>
          )}
        </p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-fg">
        <span className="font-bold">解説：</span>
        <GrammarInlineText text={result.explanation_ja} />
      </p>
      {!result.is_correct && (
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          <span className="font-bold text-fg">よくある間違い：</span>
          <GrammarInlineText text={result.mistake_ja} />
        </p>
      )}
    </>
  )
}
