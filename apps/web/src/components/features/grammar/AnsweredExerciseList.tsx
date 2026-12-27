import { Fragment } from "react"

import type { GrammarAnswerResponse, GrammarPublicExercise } from "@repo/api-schema"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import type { ExerciseRecord } from "@/features/grammar/exercise-flow"
import { describeGrammarAnswer, describeOtherGrammarAnswers, fillBlanksWithCorrectAnswer, type SentenceExercise } from "@/features/grammar/exercise-text"

import { ExerciseBlank } from "./ExerciseBlank"
import { GrammarInlineText } from "./GrammarInlineText"
import { ResultMark } from "./ResultMark"

/**
 * 問題の文を、正しい答えの語を正解の色の空所に入れて描く。正しい答えを空所ごとに分けられなければ、文をそのまま（空所は ____ のまま）描く
 */
function CorrectAnswerSentence({
  correctAnswer,
  exercise,
}: {
  correctAnswer: GrammarAnswerResponse
  exercise: SentenceExercise
}) {
  const { blanks, firstSegment } = fillBlanksWithCorrectAnswer({ correctAnswer, exercise })
  return (
    <p className="font-reading text-[15px]" lang="en">
      <GrammarInlineText text={firstSegment} />
      {blanks.map(({ segmentAfter, word }, blankIndex) => (
        <Fragment key={blankIndex}>
          <ExerciseBlank isCompact tone="correct" word={word} />
          <GrammarInlineText text={segmentAfter} />
        </Fragment>
      ))}
    </p>
  )
}

/**
 * 答えた問題の一覧を、開閉（「答えた問題 n」）の中に records の順（節の順）で出す。問題ごとに 1 回目の正誤（2 回以上答えたら最後の正誤も）・問い・
 * 正しい答えを空所に入れた文・自分の答え・正しい答え（ほかの答え方があればその答え方も）・解説を、答えたときに受けた結果から描き、新しく取得しない。records が空なら何も出さない
 */
export function AnsweredExerciseList({
  choiceOrders,
  exercises,
  records,
}: {
  choiceOrders: ReadonlyMap<string, readonly number[]>
  exercises: readonly GrammarPublicExercise[]
  records: readonly ExerciseRecord[]
}) {
  if (records.length === 0) return null

  return (
    <details className="group mt-4 rounded-card border border-line bg-surface px-4 sm:px-6">
      <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between rounded-md text-sm font-bold text-fg ${FOCUS_RING_CLASS} [&::-webkit-details-marker]:hidden`}>
        答えた問題 {records.length}
        <svg aria-hidden className="size-4 shrink-0 text-fg-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <ol className="divide-y divide-line pb-2">
        {records.map(record => {
          const exerciseIndex = exercises.findIndex(exercise => exercise.key === record.exercise_key)
          const exercise = exercises[exerciseIndex]
          if (!exercise) return null
          const choiceOrder = choiceOrders.get(exercise.key) ?? []
          const otherAnswersText = describeOtherGrammarAnswers({ choiceOrder, exercise, otherAnswers: record.last_result.other_answers })
          return (
            <li key={record.exercise_key} className="space-y-1.5 py-4 text-sm leading-relaxed text-fg">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
                <span className="font-bold text-fg">問 {exerciseIndex + 1}</span>
                <span className="inline-flex items-center gap-1">1 回目<ResultMark isCorrect={record.first_is_correct} /></span>
                {record.answer_count >= 2 && (
                  <span className="inline-flex items-center gap-1">最後<ResultMark isCorrect={record.last_result.is_correct} /></span>
                )}
              </p>
              <p className="font-bold"><GrammarInlineText text={exercise.prompt_ja} /></p>
              {exercise.type !== "reorder" && <CorrectAnswerSentence correctAnswer={record.last_result.correct_answer} exercise={exercise} />}
              <p>
                <span className="text-fg-muted">あなたの答え：</span>
                <GrammarInlineText text={describeGrammarAnswer({ answer: record.last_answer, choiceOrder, exercise })} />
              </p>
              <p>
                <span className="text-fg-muted">正しい答え：</span>
                <GrammarInlineText text={describeGrammarAnswer({ answer: record.last_result.correct_answer, choiceOrder, exercise })} />
              </p>
              {otherAnswersText !== null && (
                <p>
                  <span className="text-fg-muted">ほかの答え方：</span>
                  <GrammarInlineText text={otherAnswersText} />
                </p>
              )}
              <p className="text-fg-muted">
                <span className="font-bold text-fg">解説：</span>
                <GrammarInlineText text={record.last_result.explanation_ja} />
              </p>
            </li>
          )
        })}
      </ol>
    </details>
  )
}
