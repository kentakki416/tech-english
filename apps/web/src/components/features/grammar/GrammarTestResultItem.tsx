import type { GrammarPublicExercise, GrammarTestResultItemResponse } from "@repo/api-schema"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import { describeGrammarAnswer, isAnswerForExercise, restoreReorderPlacement } from "@/features/grammar/exercise-text"
import { GRAMMAR_SOURCE_LABELS } from "@/features/grammar/grammar-labels"

import { ChoiceExercise } from "./ChoiceExercise"
import { ExerciseResultDetails } from "./ExerciseResultDetails"
import { FillBlankExercise } from "./FillBlankExercise"
import { GrammarInlineText } from "./GrammarInlineText"
import { ReorderExercise } from "./ReorderExercise"
import { ResultMark } from "./ResultMark"

/**
 * 何も変えずに undefined を返す
 */
const doNothing = () => undefined

/**
 * 答えた 1 問を、選択・並べ替え・穴埋めの部品のまま押せない形で出し、答えた選択肢・語・入力に正誤を付ける。
 * 答えが今の問題の形に合わない（教材が直って語や選択肢が変わった）ときは、送った答えを文で出す
 */
function AnsweredExercise({ choiceOrder, exercise, feedback }: { choiceOrder: readonly number[], exercise: GrammarPublicExercise, feedback: ExerciseFeedback }) {
  const { answer } = feedback
  // 今の問題の形に合わない答えは、部品に戻すと一部が消える
  if (!isAnswerForExercise(exercise, answer)) {
    return (
      <p className="mt-4 text-sm text-fg">
        <span className="text-fg-muted">あなたの答え：</span>
        <GrammarInlineText text={describeGrammarAnswer({ answer, choiceOrder, exercise })} />
      </p>
    )
  }
  if (exercise.type === "choice" && answer.type === "choice") {
    return <ChoiceExercise exercise={exercise} feedback={feedback} order={choiceOrder} selectedIndex={null} />
  }
  if (exercise.type === "reorder" && answer.type === "reorder") {
    return <ReorderExercise exercise={exercise} feedback={feedback} placed={restoreReorderPlacement(exercise.tokens, answer.tokens)} />
  }
  if (exercise.type === "fill_blank" && answer.type === "fill_blank") {
    return <FillBlankExercise exercise={exercise} feedback={feedback} text={answer.text} onSubmitRequest={doNothing} />
  }
  return null
}

/**
 * 章末テストの結果の 1 問を、問の番号・正誤の印・問題文の見出しで開閉できる形で出す。開くと出典・問題文・自分の答え・採点の結果を出す。
 * 間違えた問題は開いた状態、正解した問題はたたんだ状態で始める
 */
export function GrammarTestResultItem({
  choiceOrder,
  exercise,
  item,
  number,
}: {
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  item: GrammarTestResultItemResponse
  number: number
}) {
  const feedback: ExerciseFeedback = { answer: item.answer, exerciseKey: item.exercise_key, phase: "review", result: item.result }

  return (
    <li className="scroll-mt-4" id={`test-result-${item.exercise_key}`}>
      <details className="rounded-card border border-line bg-surface" open={!item.result.is_correct}>
        <summary className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-card px-4 py-2 sm:px-5 ${FOCUS_RING_CLASS}`}>
          <span className="shrink-0 text-sm font-bold text-fg">問 {number}</span>
          <ResultMark className="shrink-0" isCorrect={item.result.is_correct} />
          <span className="line-clamp-1 min-w-0 flex-1 text-sm text-fg-muted"><GrammarInlineText text={exercise.prompt_ja} /></span>
        </summary>
        <div className="border-t border-line px-4 pt-4 pb-5 sm:px-5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
            <span className="rounded-md border border-line px-1.5 py-0.5">{GRAMMAR_SOURCE_LABELS[exercise.source]}</span>
            {exercise.context_ja !== null && <span><GrammarInlineText text={exercise.context_ja} /></span>}
          </p>
          <p className="mt-2 text-[15px] leading-relaxed font-bold text-fg"><GrammarInlineText text={exercise.prompt_ja} /></p>
          <AnsweredExercise choiceOrder={choiceOrder} exercise={exercise} feedback={feedback} />
          <div className="mt-5">
            <ExerciseResultDetails choiceOrder={choiceOrder} exercise={exercise} result={item.result} />
          </div>
        </div>
      </details>
    </li>
  )
}
