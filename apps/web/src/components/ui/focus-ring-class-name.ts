import { defineClassNames } from "@/libs/class-names"

/**
 * 輪は `ring`（box-shadow）ではなく outline で出す。box-shadow は Windows のハイコントラスト（`forced-colors: active`）で消えるため。
 * 同じ要素に `outline-none` を付けない。Tailwind v4 の `outline-none` は `--tw-outline-style` を none にし、この輪まで消すため
 */
export const FOCUS_RING_CLASS = defineClassNames("focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus")
