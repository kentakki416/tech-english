"use client"

import { type Ref, useEffect, useImperativeHandle, useRef } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { FACE_LIGHT_CLASS, PRESSABLE_CLASS, PRESSABLE_RESTING_CLASS } from "@/components/ui/pressable-class-name"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import { listRemainingReorderTokens, placeReorderToken, removeReorderToken } from "@/features/grammar/exercise-text"
import { defineClassNames } from "@/libs/class-names"

import { ResultMark } from "./ResultMark"

type ReorderExerciseData = Extract<GrammarPublicExercise, { type: "reorder" }>

/**
 * 置いたチップを押すと残りへ戻るので、置いた後のチップも押せる大きさ（44px 四方以上）にする
 */
const CHIP_BASE_CLASS = defineClassNames(`relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border-2 border-line-strong bg-raised px-3 font-reading text-[16px] text-fg [--depth:4px] [--wall:var(--color-line-strong)] ${FACE_LIGHT_CLASS.dark} ${FOCUS_RING_CLASS}`)

/**
 * 押せない間（送信中・採点の後）は、立体のまま押す動きを付けない
 */
const CHIP_STATE_CLASS = defineClassNames({
  locked: `${PRESSABLE_RESTING_CLASS} cursor-default`,
  pressable: `${PRESSABLE_CLASS} hover:bg-overlay`,
})

const SLOT_CLASS = defineClassNames({
  correct: "border-correct bg-correct-wash",
  open: "border-dashed border-line-strong",
  wrong: "border-wrong bg-wrong-wash",
})

/**
 * 置いた・戻した後にフォーカスを移す先。area は欄（placed）か残り（remaining）、position はその中の何番目か
 */
type FocusTarget = {
  area: "placed" | "remaining"
  position: number
}

export type ReorderExerciseHandle = {
  removeLast: () => void
}

/**
 * 並べ替えの問題で、並べた語の欄（placed は置いた語の tokens の添字の並び）と残りの語のチップを出し、採点の後は欄を正誤の色にして ✓ / ✕ を添える。
 * 残りのチップを押すと欄の末尾に置き、欄のチップを押すと残りへ戻し、「やり直す」で全部戻して、そのたびに onPlacedChange に新しい並びを渡す。
 * 置いた・戻したらフォーカスを近くのチップへ移し、onPlacedChange を渡さないとチップを押せない
 */
export function ReorderExercise({
  exercise,
  feedback,
  placed,
  ref,
  onPlacedChange,
}: {
  exercise: ReorderExerciseData
  feedback: ExerciseFeedback | null
  placed: readonly number[]
  /**
   * removeLast は欄の最後の語を戻す。フォーカスがチップの外にあっても、戻した後は欄か残りのチップへ移す
   */
  ref?: Ref<ReorderExerciseHandle>
  onPlacedChange?: (placed: number[]) => void
}) {
  const placedRefs = useRef<(HTMLButtonElement | null)[]>([])
  const remainingRefs = useRef<(HTMLButtonElement | null)[]>([])
  const focusTargetRef = useRef<FocusTarget | null>(null)
  const remaining = listRemainingReorderTokens(exercise.tokens.length, placed)
  const isLocked = !onPlacedChange
  const slotTone = feedback ? (feedback.result.is_correct ? "correct" : "wrong") : "open"

  /**
   * 置いた・戻したら、Tab を押し直さずに続けられるよう、フォーカスを近くのチップへ移す
   */
  useEffect(() => {
    const target = focusTargetRef.current
    if (!target) return
    focusTargetRef.current = null
    const refs = target.area === "placed" ? placedRefs.current : remainingRefs.current
    const count = target.area === "placed" ? placed.length : remaining.length
    if (count > 0) refs[Math.min(target.position, count - 1)]?.focus()
    else if (target.area === "placed") remainingRefs.current[0]?.focus()
  })

  /**
   * 残りの語（tokenIndex）を欄の末尾に置き、置いた後は残りの同じ位置（無ければ最後）のチップへフォーカスを移す。最後の 1 語を置いたときは移さない
   */
  const placeToken = (tokenIndex: number, remainingPosition: number) => {
    focusTargetRef.current = remaining.length > 1 ? { area: "remaining", position: remainingPosition } : null
    onPlacedChange?.(placeReorderToken(placed, tokenIndex))
  }

  /**
   * 欄の position 番目の語を残りへ戻し、戻した後は欄の同じ位置（無ければ最後）のチップへ、欄が空になったら残りの先頭のチップへフォーカスを移す
   */
  const removeToken = (position: number) => {
    focusTargetRef.current = { area: "placed", position }
    onPlacedChange?.(removeReorderToken(placed, position))
  }

  /**
   * 欄の語を全部残りへ戻し、残りの先頭のチップへフォーカスを移す
   */
  const removeAllTokens = () => {
    focusTargetRef.current = { area: "remaining", position: 0 }
    onPlacedChange?.([])
  }

  useImperativeHandle(ref, () => ({
    removeLast: () => {
      if (placed.length > 0) removeToken(placed.length - 1)
    },
  }))

  return (
    <div className="mt-4">
      <div aria-label="並べた語" className={`flex min-h-14 flex-wrap items-center gap-2 rounded-control border-2 p-2 ${SLOT_CLASS[slotTone]}`} lang="en" role="group">
        {placed.map((tokenIndex, position) => (
          <button
            key={tokenIndex}
            ref={element => {
              placedRefs.current[position] = element
            }}
            aria-label={isLocked ? exercise.tokens[tokenIndex] : `${exercise.tokens[tokenIndex]}（押すと戻す）`}
            className={`${CHIP_BASE_CLASS} ${CHIP_STATE_CLASS[isLocked ? "locked" : "pressable"]}`}
            disabled={isLocked}
            onClick={() => removeToken(position)}
            type="button"
          >
            {exercise.tokens[tokenIndex]}
          </button>
        ))}
        {feedback && <ResultMark className="ml-auto px-1" isCorrect={feedback.result.is_correct} />}
      </div>
      <p aria-live="polite" className="sr-only">{feedback ? "" : `${placed.length} / ${exercise.tokens.length} 語を並べました`}</p>
      {!feedback && (
        <div aria-label="残りの語" className="mt-4 flex flex-wrap gap-2" lang="en" role="group">
          {remaining.map((tokenIndex, position) => (
            <button
              key={tokenIndex}
              ref={element => {
                remainingRefs.current[position] = element
              }}
              className={`${CHIP_BASE_CLASS} ${CHIP_STATE_CLASS[isLocked ? "locked" : "pressable"]}`}
              disabled={isLocked}
              onClick={() => placeToken(tokenIndex, position)}
              type="button"
            >
              {exercise.tokens[tokenIndex]}
            </button>
          ))}
        </div>
      )}
      {!feedback && placed.length > 0 && (
        <Button className="mt-3" disabled={isLocked} size="sm" variant="ghost" onClick={removeAllTokens}>やり直す</Button>
      )}
    </div>
  )
}
