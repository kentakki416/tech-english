import { GuestShell } from "@/components/features/navigation/GuestShell"

/**
 * 法務の頁の共通の枠。ログインしていない頁と同じヘッダー（ロゴと「ログイン」）と、本文と、法務のフッターを出す
 */
export default function LegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  /**
   * 文書の頁は静的に作るのでログインの状態を読めず、ログインしている人にも同じ枠を出す。ロゴと「ログイン」の /sign-in は、ログインしている人なら proxy がアプリへ戻す。
   * 文書を読んだ後のログインでこの頁へ戻す必要は無いので、「ログイン」はランディングへ移す
   */
  return <GuestShell signInHref="/sign-in">{children}</GuestShell>
}
