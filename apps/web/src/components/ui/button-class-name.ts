import { defineClassNames } from "@/libs/class-names"

import { FACE_LIGHT_CLASS, PRESSABLE_CLASS, PRESSABLE_DISABLED_TRANSITION_CLASS, PRESSABLE_RESTING_CLASS } from "./pressable-class-name"

export type ButtonSize = "lg" | "md" | "sm"

export type ButtonVariant = "danger" | "ghost" | "primary" | "secondary"

export type ButtonStyle = {
  isBlock?: boolean
  isBusy?: boolean
  isDisabled?: boolean
  size?: ButtonSize
  variant?: ButtonVariant
}

/**
 * `outline-none` は付けない。Tailwind v4 の `outline-none` は `--tw-outline-style` を none にし、`focus-visible:outline-2` の輪まで消すため
 */
const BASE_CLASS = defineClassNames("relative inline-flex items-center justify-center gap-2 font-bold tracking-[0.02em] whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus")

/**
 * sm は見た目が 34px なので、透明な広がり（before）で押せる範囲を上下 5px ずつ足して 44px にする
 */
const SIZE_CLASS: Record<ButtonSize, string> = defineClassNames({
  lg: "h-[54px] rounded-control px-7 text-[17px] [--depth:6px]",
  md: "h-11 rounded-control px-5 text-[15px] [--depth:5px]",
  sm: "h-[34px] rounded-[10px] px-3.5 text-[13px] [--depth:4px] before:absolute before:inset-x-0 before:inset-y-[-5px]",
})

/**
 * 強制カラー（Windows のハイコントラスト）では厚みと床の影（box-shadow）が消えるので、輪郭を枠で残す
 */
const FORCED_COLORS_BORDER_CLASS = defineClassNames("forced-colors:border-2")

/**
 * 厚みのある種類の、面と厚みの色と強制カラーの輪郭。押す動き（PRESSABLE_CLASS）は含めない
 */
const FACE_CLASS: Record<Exclude<ButtonVariant, "ghost">, string> = defineClassNames({
  danger: `${FACE_LIGHT_CLASS.bright} bg-wrong text-on-wrong [--wall:var(--color-wrong-deep)] ${FORCED_COLORS_BORDER_CLASS}`,
  primary: `${FACE_LIGHT_CLASS.bright} bg-primary text-on-primary [--wall:var(--color-primary-deep)] ${FORCED_COLORS_BORDER_CLASS}`,
  secondary: `${FACE_LIGHT_CLASS.dark} bg-raised text-fg inset-ring-2 inset-ring-line-strong [--wall:var(--color-line-strong)] ${FORCED_COLORS_BORDER_CLASS}`,
})

const VARIANT_CLASS: Record<ButtonVariant, string> = defineClassNames({
  danger: `${PRESSABLE_CLASS} ${FACE_CLASS.danger} hover:brightness-110`,
  ghost: "cursor-pointer bg-transparent text-fg-muted transition-colors duration-[80ms] ease-out hover:bg-raised hover:text-fg",
  primary: `${PRESSABLE_CLASS} ${FACE_CLASS.primary} hover:bg-primary-bright`,
  secondary: `${PRESSABLE_CLASS} ${FACE_CLASS.secondary} hover:bg-overlay`,
})

/**
 * 送信中は「使えない」ではなく「待っている」なので、種類の色と立体のまま出し、押す動きだけを付けない。送信中の文言を読めるように薄くしない。
 * 薄くすると文字が後ろの地と混ざり、危険の朱は opacity 0.7 で 3.3:1 と、4.5:1 を切るため。
 * 立体（PRESSABLE_RESTING_CLASS）には通常と同じ戻りの動きが入っている。押して離した直後に送信中へ替わると、行き先に transition が無ければ戻りが打ち切られるため
 */
const BUSY_VARIANT_CLASS: Record<ButtonVariant, string> = defineClassNames({
  danger: `${PRESSABLE_RESTING_CLASS} cursor-wait ${FACE_CLASS.danger}`,
  ghost: "cursor-wait bg-transparent text-fg-muted",
  primary: `${PRESSABLE_RESTING_CLASS} cursor-wait ${FACE_CLASS.primary}`,
  secondary: `${PRESSABLE_RESTING_CLASS} cursor-wait ${FACE_CLASS.secondary}`,
})

/**
 * 押せないことを形で示すため、面の光と床の影を付けず、厚みを 2px にする。厚みの分の下の余白（--depth）は通常と同じだけ取り、
 * 面を下げて厚みの下端を通常と同じ床にそろえる。押せるようになったときに周りを動かさず、並んだボタンの床がずれないようにするため。
 * 移る動きを付けるのは、送信中と同じく、押した直後に無効へ替わっても戻りを打ち切らないため。無効へは沈む向きなので、行き過ぎると無効の深さを越えて沈み、厚みの色もパレットに無い色を通るため、行き過ぎない曲線にする
 */
const DISABLED_PRESSABLE_CLASS = defineClassNames(`mb-(--depth) translate-y-[calc(var(--depth)-2px)] shadow-pressable-disabled cursor-not-allowed bg-raised text-fg-faint [--wall:var(--color-line)] ${PRESSABLE_DISABLED_TRANSITION_CLASS} ${FORCED_COLORS_BORDER_CLASS}`)

const DISABLED_GHOST_CLASS = defineClassNames("cursor-not-allowed bg-transparent text-fg-faint")

/**
 * ボタンの色と押したときの動きのクラスを、種類と状態から選ぶ。送信中は種類の色と立体のまま待ちのカーソルにし、
 * 無効なら種類によらず無効の形（ghost は地なし、ほかは薄い厚みの無効の色）を返す
 */
const resolveStateClass = (variant: ButtonVariant, isBusy: boolean, isDisabled: boolean): string => {
  if (isBusy) return BUSY_VARIANT_CLASS[variant]
  if (!isDisabled) return VARIANT_CLASS[variant]
  /**
   * 無効は `disabled:` の変種で書かず、ここで種類の色と入れ替える。`bg-raised` と `bg-primary` のように同じ性質のクラスを
   * 2 つ付けると、勝つのは CSS の中の順で決まり、書いた順にならないため
   */
  return variant === "ghost" ? DISABLED_GHOST_CLASS : DISABLED_PRESSABLE_CLASS
}

/**
 * ボタンの見た目のクラスを、大きさ・種類と送信中・無効の状態から組み立てて返す。isBlock なら幅いっぱいにする
 */
export const buildButtonClassName = ({
  isBlock = false,
  isBusy = false,
  isDisabled = false,
  size = "md",
  variant = "primary",
}: ButtonStyle = {}): string =>
  [BASE_CLASS, SIZE_CLASS[size], resolveStateClass(variant, isBusy, isDisabled), isBlock ? "w-full" : ""].filter(Boolean).join(" ")
