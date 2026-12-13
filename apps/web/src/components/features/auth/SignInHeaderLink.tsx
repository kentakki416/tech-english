"use client"

import { usePathname } from "next/navigation"

import { ButtonLink } from "@/components/ui/Button"
import { buildSignInHref } from "@/libs/sign-in-redirect"

/**
 * ログインしていないときのヘッダーの「ログイン」のボタン。ログインの後に今の頁へ戻るログイン画面へのリンクを出す
 */
export function SignInHeaderLink() {
  const pathname = usePathname()
  return <ButtonLink href={buildSignInHref(pathname)} size="sm" variant="secondary">ログイン</ButtonLink>
}
