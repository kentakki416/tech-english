"use client"

import type { ComponentProps, ReactNode } from "react"
import { useFormStatus } from "react-dom"

import { Button } from "./Button"

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "isBusy" | "type"> & {
  pendingLabel?: ReactNode
}

/**
 * <form> の子孫として描画する。form の外に置くと、useFormStatus の pending が常に false になる
 */
export function SubmitButton({ children, pendingLabel = "送信中...", ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus()
  return (
    <Button {...props} isBusy={pending} type="submit">
      {pending ? pendingLabel : children}
    </Button>
  )
}
