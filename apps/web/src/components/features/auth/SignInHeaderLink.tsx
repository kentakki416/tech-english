"use client"

import { usePathname } from "next/navigation"

import { ButtonLink } from "@/components/ui/Button"
import { buildSignInHref } from "@/libs/sign-in-redirect"

/**
 * ログインしていないときのヘッダーの「ログイン」のボタン。href へのリンクを出し、href が無ければログインの後に今の画面へ戻るログイン画面へのリンクにする
 */
export function SignInHeaderLink({ href }: { href?: string }) {
  const pathname = usePathname()
  return <ButtonLink href={href ?? buildSignInHref(pathname)} size="sm" variant="secondary">ログイン</ButtonLink>
}
