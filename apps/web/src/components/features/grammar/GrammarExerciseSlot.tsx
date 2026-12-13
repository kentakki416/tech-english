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
 * ログインしていないときの確認問題の区画。見出しと問題の数、見本の 4 択の 1 問（sampleExercise。選べるが答えは送らない）と、
 * 「答える」の代わりに「ログインして答える」（signInHref）を出す。見本が null なら見本を出さない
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
        <p className="text-sm text-fg-muted tabular-nums">{exerciseCount} 問</p>
      </div>
      {sampleExercise && (
        <>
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
        <p className="mt-2 text-[13px] text-fg-muted">確認問題に答えて節を完了すると、XP と連続学習日数に数えます</p>
      </div>
    </Panel>
  )
}
