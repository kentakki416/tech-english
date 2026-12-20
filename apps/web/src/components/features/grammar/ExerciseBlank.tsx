import type { ChoiceBlankTone } from "@/features/grammar/exercise-text"
import { defineClassNames } from "@/libs/class-names"

import { GrammarInlineText } from "./GrammarInlineText"

/**
 * 採点の後は、空所に入れた語を正誤の色にする
 */
const BLANK_TONE_CLASS: Record<ChoiceBlankTone, string> = defineClassNames({
  correct: "border-correct text-correct",
  open: "border-select text-select",
  wrong: "border-wrong text-wrong",
})

/**
 * 問題の文の空所を下線で描き、word を空所に入れる。word が無ければ空所を空のまま「空所」と読み上げさせる。
 * tone で下線と語の色を決め、isCompact なら空所に最小の幅（5 字分）を付けない
 */
export function ExerciseBlank({ isCompact = false, tone, word }: { isCompact?: boolean, tone: ChoiceBlankTone, word: string | undefined }) {
  return (
    <span className={`mx-1 inline-block border-b-2 px-1 text-center ${isCompact ? "" : "min-w-[5ch]"} ${BLANK_TONE_CLASS[tone]}`}>
      {word === undefined ? <span className="sr-only">空所</span> : <GrammarInlineText text={word} />}
    </span>
  )
}
