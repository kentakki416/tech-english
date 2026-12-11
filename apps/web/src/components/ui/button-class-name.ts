import { defineClassNames } from "@/libs/class-names"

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
 * `outline-none` は付けない。Tailwind v4 の `outline-none` は `--tw-outline-style` を none にし、`focus-visible:outline-2` の輪まで消すため。
 * 視差効果を減らす設定では、沈むのを動き（transition）にせず、押した瞬間に切り替える
 */
const BASE_CLASS = defineClassNames("relative inline-flex items-center justify-center gap-2 font-bold tracking-[0.02em] whitespace-nowrap select-none transition-[translate,box-shadow,background-color] duration-[80ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus motion-reduce:transition-[color,background-color]")

/**
 * sm は見た目が 34px なので、透明な広がり（before）で押せる範囲を上下 5px ずつ足して 44px にする
 */
const SIZE_CLASS: Record<ButtonSize, string> = defineClassNames({
  lg: "h-[54px] rounded-control px-7 text-[17px] [--lip:5px]",
  md: "h-11 rounded-control px-5 text-[15px] [--lip:4px]",
  sm: "h-[34px] rounded-[10px] px-3.5 text-[13px] [--lip:3px] before:absolute before:inset-x-0 before:inset-y-[-5px]",
})

/**
 * 厚みの分だけ下に余白を取り、押して沈んでも周りの要素を動かさない
 */
const LIP_CLASS = defineClassNames("mb-(--lip) shadow-[0_var(--lip)_0_var(--lip-color)]")

const PRESS_CLASS = defineClassNames("cursor-pointer active:translate-y-(--lip) active:shadow-none")

const VARIANT_CLASS: Record<ButtonVariant, string> = defineClassNames({
  danger: `${LIP_CLASS} ${PRESS_CLASS} bg-wrong text-on-wrong [--lip-color:var(--color-wrong-deep)] hover:brightness-110`,
  ghost: "cursor-pointer bg-transparent text-fg-muted hover:bg-raised hover:text-fg",
  primary: `${LIP_CLASS} ${PRESS_CLASS} bg-primary text-on-primary [--lip-color:var(--color-primary-deep)] hover:bg-primary-bright`,
  secondary: `${LIP_CLASS} ${PRESS_CLASS} bg-raised text-fg inset-ring-2 inset-ring-line-strong [--lip-color:var(--color-line-strong)] hover:bg-overlay`,
})

/**
 * 送信中は「使えない」ではなく「待っている」なので、種類の色のまま出す。送信中の文言を読めるように薄くしない。
 * 薄くすると文字が後ろの地と混ざり、危険の朱は opacity 0.7 で 3.3:1 と、4.5:1 を切るため
 */
const BUSY_VARIANT_CLASS: Record<ButtonVariant, string> = defineClassNames({
  danger: `${LIP_CLASS} cursor-wait bg-wrong text-on-wrong [--lip-color:var(--color-wrong-deep)]`,
  ghost: "cursor-wait bg-transparent text-fg-muted",
  primary: `${LIP_CLASS} cursor-wait bg-primary text-on-primary [--lip-color:var(--color-primary-deep)]`,
  secondary: `${LIP_CLASS} cursor-wait bg-raised text-fg inset-ring-2 inset-ring-line-strong [--lip-color:var(--color-line-strong)]`,
})

const DISABLED_LIPPED_CLASS = defineClassNames(`${LIP_CLASS} cursor-not-allowed bg-raised text-fg-faint [--lip-color:var(--color-line)]`)

const DISABLED_GHOST_CLASS = defineClassNames("cursor-not-allowed bg-transparent text-fg-faint")

/**
 * ボタンの色と押したときの動きのクラスを、種類と状態から選ぶ。送信中は種類の色のまま待ちのカーソルにし、
 * 無効なら種類によらず無効の色（ghost は地なし、ほかは厚みのある無効の色）を返す
 */
const resolveStateClass = (variant: ButtonVariant, isBusy: boolean, isDisabled: boolean): string => {
  if (isBusy) return BUSY_VARIANT_CLASS[variant]
  if (!isDisabled) return VARIANT_CLASS[variant]
  /**
   * 無効は `disabled:` の変種で書かず、ここで種類の色と入れ替える。`bg-raised` と `bg-primary` のように同じ性質のクラスを
   * 2 つ付けると、勝つのは CSS の中の順で決まり、書いた順にならないため
   */
  return variant === "ghost" ? DISABLED_GHOST_CLASS : DISABLED_LIPPED_CLASS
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
