import type { ReactNode } from "react"

import type { GrammarAnswerResultResponse, GrammarPublicExercise } from "@repo/api-schema"

import { describeGrammarAnswer, describeOtherGrammarAnswers, isJapaneseText } from "@/features/grammar/exercise-text"

import { GrammarInlineText } from "./GrammarInlineText"

/**
 * 答えの文を、日本語でなければ英文の書体で出す
 */
function AnswerText({ text }: { text: string }) {
  return isJapaneseText(text) ? <GrammarInlineText text={text} /> : (
    <span className="font-reading text-[15px]" lang="en"><GrammarInlineText text={text} /></span>
  )
}

/**
 * 1 問の採点の結果（正誤・正しい答え・ほかの答え方があればその答え方・解説）を出し、不正解ならよくある間違いも出す。resultBadge があれば正誤の行の右端に添える
 */
export function ExerciseResultDetails({
  choiceOrder,
  exercise,
  result,
  resultBadge,
}: {
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  result: GrammarAnswerResultResponse
  resultBadge?: ReactNode
}) {
  const correctAnswer = describeGrammarAnswer({ answer: result.correct_answer, choiceOrder, exercise })
  const otherAnswersText = describeOtherGrammarAnswers({ choiceOrder, exercise, otherAnswers: result.other_answers })

  return (
    <>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className={`flex items-center gap-2 text-base font-bold ${result.is_correct ? "text-correct" : "text-wrong"}`}>
            <span aria-hidden>{result.is_correct ? "✓" : "✕"}</span>
            {/* 不正解は責める言葉にせず、正しい答えと理由で学べるようにする */}
            {result.is_correct ? "正解" : "もう一度見てみましょう"}
          </p>
          {resultBadge}
        </div>
        <p className="mt-2 text-sm text-fg">
          <span className="font-bold">正しい答え：</span>
          <AnswerText text={correctAnswer} />
        </p>
        {otherAnswersText !== null && (
          <p className="mt-1 text-sm text-fg">
            <span className="font-bold">ほかの答え方：</span>
            <AnswerText text={otherAnswersText} />
          </p>
        )}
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
