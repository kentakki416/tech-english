import { type RefObject, useId } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { GRAMMAR_SOURCE_LABELS } from "@/features/grammar/grammar-labels"

import { GrammarInlineText } from "./GrammarInlineText"

/**
 * 問題の種類によらない問いの部分（解き直しの札・出どころの札・場面・問いの見出し）を出す。答える前でヒントがあれば「ヒント」のボタンを出し、
 * 押すと onHintToggle を呼んでヒントを開閉する。答えた後はヒントもボタンも出さない
 */
export function ExercisePrompt({
  exercise,
  headingRef,
  isAnswered,
  isHintOpen,
  isRetry,
  onHintToggle,
}: {
  exercise: GrammarPublicExercise
  headingRef: RefObject<HTMLHeadingElement | null>
  isAnswered: boolean
  isHintOpen: boolean
  isRetry: boolean
  onHintToggle: () => void
}) {
  const hintId = useId()
  const canShowHint = exercise.hint_ja !== null && !isAnswered

  return (
    <div className="mt-5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
        {isRetry && <span className="rounded-full bg-select-wash px-2 py-0.5 font-bold text-select">解き直し</span>}
        <span className="rounded-md border border-line px-1.5 py-0.5">{GRAMMAR_SOURCE_LABELS[exercise.source]}</span>
        {exercise.context_ja !== null && <span><GrammarInlineText text={exercise.context_ja} /></span>}
      </p>
      <div className="mt-2 flex items-start justify-between gap-3">
        <h3 ref={headingRef} className="text-[15px] leading-relaxed font-bold text-fg outline-none" tabIndex={-1}>
          <GrammarInlineText text={exercise.prompt_ja} />
        </h3>
        {canShowHint && (
          <Button aria-controls={isHintOpen ? hintId : undefined} aria-expanded={isHintOpen} className="shrink-0" size="sm" variant="ghost" onClick={onHintToggle}>
            ヒント
          </Button>
        )}
      </div>
      {canShowHint && isHintOpen && (
        <p className="mt-2 rounded-control bg-marker px-3 py-2 text-sm text-fg" id={hintId}>
          ヒント：<GrammarInlineText text={exercise.hint_ja ?? ""} />
        </p>
      )}
    </div>
  )
}
