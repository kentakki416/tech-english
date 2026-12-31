import { defineClassNames } from "@/libs/class-names"

/**
 * 下に置く区画の上端に重ね、区画の裏へ続く中身の切れ目を淡くする地。区画（`relative` か `sticky`）の中に置き、
 * 色は区画の地に合わせて `from-<地>/0 to-<地>` を足す。24px は本文の 1 行（22.75px）が丸ごと淡くなる高さ。
 * 位置は区画の線（`border-t`）の内側から測るので、区画に線を引くと淡い地が線に重なる。線を見せるときは、区画の内側の要素に引く
 */
export const FADE_ABOVE_BAR_CLASS = defineClassNames("pointer-events-none absolute inset-x-0 bottom-full h-6 bg-linear-to-b")

/**
 * 淡い地を重ねる区画の上でスクロールする箱の、下の余白とスクロールの余白。淡い地の高さ（`h-6`）と同じにし、
 * 一番下まで送った最後の中身と Tab で移った要素を淡い地の裏に入れない
 */
export const FADE_ABOVE_BAR_CLEARANCE_CLASS = defineClassNames("pb-6 scroll-pb-6")
