import { GuestShell } from "@/components/features/navigation/GuestShell"

/**
 * ログインしていない人に見せる法務の頁の枠。ロゴと「ログイン」のヘッダーと、本文と、法務のフッターを出す
 */
export default function LegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  /**
   * 文書を読んだ後のログインでこの頁へ戻す必要は無いので、「ログイン」はランディングへ移す
   */
  return <GuestShell signInHref="/sign-in">{children}</GuestShell>
}
