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
 * variant・size の見た目のボタン。type を渡さなければ button になり、form の中に置いても押しただけでは送信しない。
 * isBusy の間は押せなくし、1 秒を超えたら文字の左に明かりの点を灯す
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
      {/**
        * 押した場所で止まっていないことを伝える
        */}
      {isBusy && <LightDots className="loading-wait-inline" />}
      {children}
    </button>
  )
}

/**
 * `<a>` には `:disabled` が効かないので、無効の状態を受けない。押せないときは `<Button disabled>` を描く
 */
type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> & Pick<ButtonStyle, "isBlock" | "size" | "variant"> & {
  /**
   * Button の className と同じ（余白・幅・並びだけ）
   */
  className?: string
}

/**
 * ボタンと同じ見た目（variant・size）で、href へ移るリンクを描く
 */
export function ButtonLink({ className = "", isBlock, size, variant, ...props }: ButtonLinkProps) {
  return <Link {...props} className={`${buildButtonClassName({ isBlock, size, variant })} ${className}`} />
}
