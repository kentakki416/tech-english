import { SignInHeaderLink } from "@/components/features/auth/SignInHeaderLink"
import { LEGAL_FOOTER_HEIGHT_CLASS, LegalFooter } from "@/components/features/legal/LegalFooter"
import { Wordmark } from "@/components/ui/Wordmark"

/**
 * ログインしていないときの枠として、ロゴ（ランディングへのリンク）と「ログイン」のボタンのヘッダー、本文（children）、法務のフッターを出す。
 * 「ログイン」の行き先は signInHref。渡さなければ、ログインの後に今の頁へ戻るログイン画面にする
 */
export function GuestShell({ children, signInHref }: { children: React.ReactNode, signInHref?: string }) {
  /**
   * ヘッダーは張り付かせないので、ナビのバーの高さ（`--nav-bar-h`）を 0 にし、頁の張り付く区画を画面の上端に止める。ヘッダーの高さは `--guest-header-h` の 1 か所で決める。
   * 640px 未満は、Tab で移った要素が上に張り付いた区画（`--top-sticky-bar-h`）の裏に隠れないよう scroll-margin を足す
   */
  return (
    <div className={`flex min-h-dvh flex-col [--guest-header-h:3.5rem] [--nav-bar-h:0px] sm:[--guest-header-h:4rem] ${LEGAL_FOOTER_HEIGHT_CLASS} max-sm:**:scroll-mt-[calc(var(--top-sticky-bar-h,0px)+4px)]`}>
      <header className="flex h-(--guest-header-h) items-center justify-between px-4 sm:px-6">
        <Wordmark href="/sign-in" />
        <SignInHeaderLink href={signInHref} />
      </header>
      <div className="flex-1">{children}</div>
      <LegalFooter />
    </div>
  )
}
