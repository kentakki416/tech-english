"use client"

import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"

import { buildButtonClassName, type ButtonSize, type ButtonVariant } from "./button-class-name"

type SubmitButtonProps = {
  children: ReactNode
  /**
   * Button の className と同じ（余白・幅・並びだけ）
   */
  className?: string
  isBlock?: boolean
  isDisabled?: boolean
  pendingLabel?: ReactNode
  size?: ButtonSize
  variant?: ButtonVariant
}

/**
 * <form> の子孫として描画する。form の外に置くと、useFormStatus の pending が常に false になる
 */
export function SubmitButton({ children, className = "", isBlock, isDisabled = false, pendingLabel = "送信中...", size, variant }: SubmitButtonProps) {
  const { pending } = useFormStatus()
  return (
    <button
      aria-busy={pending || undefined}
      className={`${buildButtonClassName({ isBlock, isBusy: pending, isDisabled, size, variant })} ${className}`}
      disabled={pending || isDisabled}
      type="submit"
    >
      {pending ? pendingLabel : children}
    </button>
  )
}
