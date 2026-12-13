"use client"

import { useRef, useState } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { GUEST_LEARNER_ID, orderChoices } from "@/features/grammar/choice-order"
import { GRAMMAR_EXERCISES_ID } from "@/features/grammar/grammar-toc"

import { ChoiceExercise } from "./ChoiceExercise"
import { ExercisePrompt } from "./ExercisePrompt"

/**
 * ログインしていないときの確認問題の区画。見出しと位置（「1 / n」）、見本の 1 問目の 4 択（sampleExercise。選べるが答えは送らない）と、
 * 「答える」の代わりに「ログインして答える」（signInHref）を出す。見本が null なら、位置の代わりに問題の数を出し、見本を出さない
 */
export function GrammarExerciseSlot({
  exerciseCount,
  sampleExercise,
  signInHref,
}: {
  exerciseCount: number
  sampleExercise: Extract<GrammarPublicExercise, { type: "choice" }> | null
  signInHref: string
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [isHintOpen, setIsHintOpen] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  return (
    <Panel aria-labelledby="exercises-heading" className="mt-8 scroll-mt-24" id={GRAMMAR_EXERCISES_ID}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-fg" id="exercises-heading">確認問題</h2>
        {sampleExercise
          ? <span className="font-display text-sm font-extrabold text-fg-muted tabular-nums">1 / {exerciseCount}</span>
          : <span className="text-sm text-fg-muted tabular-nums">{exerciseCount} 問</span>}
      </div>
      {sampleExercise && (
        <>
          <p className="mt-1 text-[13px] text-select">全問に答えて完了すると XP がもらえます</p>
          <ExercisePrompt
            exercise={sampleExercise}
            headingRef={headingRef}
            isAnswered={false}
            isHintOpen={isHintOpen}
            isRetry={false}
            onHintToggle={() => setIsHintOpen(isOpen => !isOpen)}
          />
          <ChoiceExercise
            exercise={sampleExercise}
            feedback={null}
            order={orderChoices({ choiceCount: sampleExercise.choices.length, exerciseKey: sampleExercise.key, learnerId: GUEST_LEARNER_ID })}
            selectedIndex={selectedIndex}
            onSelect={setSelectedIndex}
          />
        </>
      )}
      <div className="mt-5">
        <ButtonLink className="w-full sm:w-auto" href={signInHref} size="md" variant="primary">ログインして答える</ButtonLink>
      </div>
    </Panel>
  )
}
