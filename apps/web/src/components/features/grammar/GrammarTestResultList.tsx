import { useId } from "react"

import type { GrammarPublicExercise, GrammarTestResultItemResponse } from "@repo/api-schema"

import { GrammarTestResultItem } from "./GrammarTestResultItem"

/**
 * 問題ごとの結果の一覧。今の問題に無い結果（教材が直った）は出さない
 */
export function GrammarTestResultList({
  choiceOrders,
  className = "",
  exercises,
  heading,
  results,
}: {
  choiceOrders: ReadonlyMap<string, readonly number[]>
  className?: string
  exercises: readonly GrammarPublicExercise[]
  heading: string
  results: readonly GrammarTestResultItemResponse[]
}) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={className}>
      <h2 className="text-lg font-bold text-fg" id={headingId}>{heading}</h2>
      <ol className="mt-3 space-y-3">
        {results.map(item => {
          const index = exercises.findIndex(exercise => exercise.key === item.exercise_key)
          const exercise = exercises[index]
          if (!exercise) return null
          return (
            <GrammarTestResultItem
              key={item.exercise_key}
              choiceOrder={choiceOrders.get(item.exercise_key) ?? []}
              exercise={exercise}
              item={item}
              number={index + 1}
            />
          )
        })}
      </ol>
    </section>
  )
}
