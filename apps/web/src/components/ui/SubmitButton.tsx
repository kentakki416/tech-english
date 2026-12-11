"use client"

import type { ComponentProps, ReactNode } from "react"
import { useFormStatus } from "react-dom"

import { Button } from "./Button"

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "isBusy" | "type"> & {
  pendingLabel?: ReactNode
}

/**
 * 囲んでいる form を送信するボタン。送信中は pendingLabel（既定は「送信中...」）を出し、待っている状態にして押せなくする
 */
export function SubmitButton({ children, pendingLabel = "送信中...", ...props }: SubmitButtonProps) {
  /**
   * pending は、このボタンを子孫に持つ form の送信中だけ true になる。form の外に置くと常に false
   */
  const { pending } = useFormStatus()
  return (
    <Button {...props} isBusy={pending} type="submit">
      {pending ? pendingLabel : children}
    </Button>
  )
}
