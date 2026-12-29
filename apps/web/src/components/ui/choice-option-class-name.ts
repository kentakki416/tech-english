import { defineClassNames } from "@/libs/class-names"

import type { ChoiceOptionState } from "./choice-option-state"
import { FOCUS_RING_CLASS } from "./focus-ring-class-name"
import { FACE_LIGHT_CLASS, PRESSABLE_CLASS, PRESSABLE_RESTING_CLASS, PRESSED_CLASS, SELECTED_PRESSABLE_CLASS } from "./pressable-class-name"

export type ChoiceOptionStyle = {
  isInteractive: boolean
  isJustGraded: boolean
  isUserChoice: boolean
  state: ChoiceOptionState
}

/**
 * 高さ 500px 以下（スマートフォンの横向きなど）では上下の余白を詰め、1 画面に入る選択肢を増やす。押せる高さは 48px 残す
 */
const BASE_CLASS = defineClassNames(`relative flex min-h-14 w-full items-start gap-3 rounded-control border-2 px-3.5 py-3 text-left [--depth:4px] [@media(max-height:500px)]:min-h-12 [@media(max-height:500px)]:py-2 ${FACE_LIGHT_CLASS.dark} ${FOCUS_RING_CLASS}`)

const FACE_CLASS: Record<ChoiceOptionState, string> = defineClassNames({
  correct: "border-correct bg-correct-wash [--wall:var(--color-correct-deep)]",
  default: "border-line-strong bg-raised [--wall:var(--color-line-strong)]",
  muted: "border-line bg-raised [--wall:var(--color-line)]",
  /**
   * 沈めて厚みが見えないので、厚みの色を既定と同じにする。選び直して戻るときに厚みの色まで移すと、戻りの ease-spring で色も行き過ぎるため
   */
  selected: "border-select bg-select-wash [--wall:var(--color-line-strong)]",
  wrong: "border-wrong bg-wrong-wash [--wall:var(--color-wrong-deep)]",
})

const INTERACTIVE_CLASS = defineClassNames(`${PRESSABLE_CLASS} hover:bg-overlay`)

/**
 * 出た瞬間は押していた形で描き、PRESSABLE_RESTING_CLASS の戻りの動きで立体へはねて戻す。動きを減らす設定では戻りの動きが無いので、立体で出る
 */
const BOUNCE_ON_REVEAL_CLASS = defineClassNames(`${PRESSABLE_RESTING_CLASS} starting:translate-y-(--depth) starting:shadow-pressable-pressed`)

/**
 * 選択肢の立体と押す動きのクラスを選ぶ。押せる選択肢は、選んだものを沈めたままにし、ほかは押すと沈む立体にする。
 * 押せない選択肢（採点の後・結果）は、選んだものと答えた不正解を沈めたまま、ほかを立体のまま出し、採点の直後は自分の答えた正解を沈んだ形からはねて戻す
 */
const resolveShapeClass = ({ isInteractive, isJustGraded, isUserChoice, state }: ChoiceOptionStyle): string => {
  if (isInteractive) return state === "selected" ? SELECTED_PRESSABLE_CLASS : INTERACTIVE_CLASS
  if (state === "selected" || state === "wrong") return PRESSED_CLASS
  if (state === "correct" && isUserChoice && isJustGraded) return BOUNCE_ON_REVEAL_CLASS
  return PRESSABLE_RESTING_CLASS
}

/**
 * 4 択の選択肢 1 つの見た目のクラスを、状態（state）・押せるか・採点の直後か・自分の答えかから組み立てて返す
 */
export const buildChoiceOptionClassName = (style: ChoiceOptionStyle): string =>
  [BASE_CLASS, FACE_CLASS[style.state], resolveShapeClass(style)].join(" ")
