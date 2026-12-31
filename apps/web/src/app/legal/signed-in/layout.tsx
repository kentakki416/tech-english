import { GuestShell } from "@/components/features/navigation/GuestShell"

/**
 * ログインしている人に見せる法務の画面の枠。ロゴと「ホームへ」のヘッダーと、本文と、法務のフッターを出す
 */
export default function SignedInLegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <GuestShell isSignedIn>{children}</GuestShell>
}
