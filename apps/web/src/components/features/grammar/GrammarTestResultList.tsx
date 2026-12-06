import { useId } from "react"

import type { GrammarPublicExercise, GrammarTestResultItemResponse } from "@repo/api-schema"

import { listTestResultRows } from "@/features/grammar/test-flow"

import { GrammarTestResultItem } from "./GrammarTestResultItem"

/**
 * 問題ごとの結果の一覧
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
        {listTestResultRows(exercises, results).map(({ exercise, item, number }) => (
          <GrammarTestResultItem key={item.exercise_key} choiceOrder={choiceOrders.get(item.exercise_key) ?? []} exercise={exercise} item={item} number={number} />
        ))}
      </ol>
    </section>
  )
}
