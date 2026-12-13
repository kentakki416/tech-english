import { SignInHeaderLink } from "@/components/features/auth/SignInHeaderLink"
import { LegalFooter } from "@/components/features/legal/LegalFooter"
import { Wordmark } from "@/components/ui/Wordmark"

/**
 * ログインしていないときの枠として、ロゴ（ランディングへのリンク）と「ログイン」のボタンのヘッダー、本文（children）、法務のフッターを出す
 */
export function GuestShell({ children }: { children: React.ReactNode }) {
  /**
   * ヘッダーは張り付かせないので、ナビのバーの高さ（`--nav-bar-h`）を 0 にし、頁の張り付く区画を画面の上端に止める。
   * 640px 未満は、Tab で移った要素が上に張り付いた区画（`--top-sticky-bar-h`）の裏に隠れないよう scroll-margin を足す
   */
  return (
    <div className="flex min-h-dvh flex-col [--nav-bar-h:0px] max-sm:**:scroll-mt-[calc(var(--top-sticky-bar-h,0px)+4px)]">
      <header className="flex h-14 items-center justify-between px-4 sm:h-16 sm:px-6">
        <Wordmark href="/sign-in" />
        <SignInHeaderLink />
      </header>
      <div className="flex-1">{children}</div>
      <LegalFooter />
    </div>
  )
}
