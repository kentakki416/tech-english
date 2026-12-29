import { defineClassNames } from "@/libs/class-names"

/**
 * 下に置く区画の上端に重ね、区画の裏へ続く中身の切れ目を淡くする地。区画（`relative` か `sticky`）の中に置き、
 * 色は区画の地に合わせて `from-<地>/0 to-<地>` を足す。24px は本文の 1 行（22.75px）が丸ごと淡くなる高さ
 */
export const FADE_ABOVE_BAR_CLASS = defineClassNames("pointer-events-none absolute inset-x-0 bottom-full h-6 bg-linear-to-b")
