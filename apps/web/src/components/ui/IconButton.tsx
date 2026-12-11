import type { ComponentProps, ReactNode } from "react"

import { defineClassNames } from "@/libs/class-names"

import { FOCUS_RING_CLASS } from "./focus-ring-class-name"

type IconButtonSize = "md" | "sm"

type IconButtonVariant = "ghost" | "primary"

/**
 * sm は見た目が 32px なので、透明な広がり（before）で押せる範囲を 44px にする
 */
const SIZE_CLASS: Record<IconButtonSize, string> = defineClassNames({
  md: "size-11",
  sm: "size-8 before:absolute before:-inset-1.5",
})

/**
 * 丸いので厚みを付けず、押している間は地の色を変える（沈む動きが無いので、視差効果を減らす設定でもそのまま）
 */
const VARIANT_CLASS: Record<IconButtonVariant, string> = defineClassNames({
  ghost: "text-fg-muted hover:bg-raised hover:text-fg active:bg-overlay",
  primary: "bg-primary text-on-primary hover:bg-primary-bright active:bg-primary-deep",
})

type IconButtonProps = Omit<ComponentProps<"button">, "aria-label" | "children" | "className" | "title"> & {
  children: ReactNode
  /**
   * Button の className と同じ（余白・並びだけ）
   */
  className?: string
  /**
   * 読み上げの名前とツールチップ。アイコンだけでは何のボタンか読み上げられないので必須
   */
  label: string
  size?: IconButtonSize
  variant?: IconButtonVariant
}

/**
 * アイコンだけの丸いボタン。label を読み上げの名前とツールチップにし、size と variant の大きさ・色で描く。type を渡さなければ button になる
 */
export function IconButton({ children, className = "", label, size = "md", type = "button", variant = "ghost", ...props }: IconButtonProps) {
  return (
    <button
      {...props}
      aria-label={label}
      className={`relative grid shrink-0 cursor-pointer place-items-center rounded-full transition-[color,background-color] duration-[160ms] ${FOCUS_RING_CLASS} disabled:pointer-events-none disabled:opacity-50 ${SIZE_CLASS[size]} ${VARIANT_CLASS[variant]} ${className}`}
      title={label}
      type={type}
    >
      {children}
    </button>
  )
}
