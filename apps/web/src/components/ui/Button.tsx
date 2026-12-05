import Link from "next/link"
import type { ComponentProps } from "react"

import { buildButtonClassName, type ButtonStyle } from "./button-class-name"
import { LightDots } from "./LightDots"

type ButtonProps = Omit<ComponentProps<"button">, "className" | "disabled"> & Omit<ButtonStyle, "isDisabled"> & {
  /**
   * 余白・幅・並びのクラスだけを渡す。表示・色・高さは buildButtonClassName のクラスと同じ性質になり、どちらが勝つか読めない
   */
  className?: string
  disabled?: boolean
}

/**
 * type の既定は button（form の中に置いても、押しただけで送信しない）。
 * 送信中は、1 秒を超えたら文字の左に明かりの点を灯し、押した場所で止まっていないことを伝える
 */
export function Button({ children, className = "", disabled = false, isBlock, isBusy = false, size, type = "button", variant, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      aria-busy={isBusy || undefined}
      className={`${buildButtonClassName({ isBlock, isBusy, isDisabled: disabled, size, variant })} ${className}`}
      disabled={disabled || isBusy}
      type={type}
    >
      {isBusy && <LightDots className="loading-wait-inline" />}
      {children}
    </button>
  )
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> & Pick<ButtonStyle, "isBlock" | "size" | "variant"> & {
  /**
   * Button の className と同じ（余白・幅・並びだけ）
   */
  className?: string
}

/**
 * `<a>` には `:disabled` が効かないので無効の状態を持たない。押せないときは `<Button disabled>` を描く
 */
export function ButtonLink({ className = "", isBlock, size, variant, ...props }: ButtonLinkProps) {
  return <Link {...props} className={`${buildButtonClassName({ isBlock, size, variant })} ${className}`} />
}
