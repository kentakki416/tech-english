import { defineClassNames } from "@/libs/class-names"

/**
 * 輪は `ring`（box-shadow）ではなく outline で出す。box-shadow は Windows のハイコントラスト（`forced-colors: active`）で消えるため。
 * 同じ要素に `outline-none` を付けない。Tailwind v4 の `outline-none` は `--tw-outline-style` を none にし、この輪まで消すため
 */
export const FOCUS_RING_CLASS = defineClassNames("focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus")

/**
 * 見えない入力（`sr-only` のラジオボタン・チェックボックス）を包む要素に、中の入力のフォーカスで FOCUS_RING_CLASS と同じ輪を出す
 */
export const HAS_FOCUS_RING_CLASS = defineClassNames("has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus")

/**
 * 直下の子（Tab で移れる枠など）のフォーカスで、包む要素に FOCUS_RING_CLASS と同じ輪を出す。子の中の要素のフォーカスでは出さない
 */
export const CHILD_FOCUS_RING_CLASS = defineClassNames("has-[>:focus-visible]:outline-2 has-[>:focus-visible]:outline-offset-2 has-[>:focus-visible]:outline-focus")

/**
 * HAS_FOCUS_RING_CLASS の、`group/weekday` の中の別の要素（曜日の丸）に輪を出す版
 */
export const WEEKDAY_GROUP_HAS_FOCUS_RING_CLASS = defineClassNames("group-has-focus-visible/weekday:outline-2 group-has-focus-visible/weekday:outline-offset-2 group-has-focus-visible/weekday:outline-focus")
