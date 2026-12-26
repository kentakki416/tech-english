import { SignInHeaderLink } from "@/components/features/auth/SignInHeaderLink"
import { LEGAL_FOOTER_HEIGHT_CLASS, LegalFooter } from "@/components/features/legal/LegalFooter"
import { ButtonLink } from "@/components/ui/Button"
import { Wordmark } from "@/components/ui/Wordmark"

/**
 * ログインせずに開ける頁の枠として、ロゴと右上のボタンのヘッダー、本文（children）、法務のフッターを出す。
 * ログインしていなければ、ロゴはランディングへ、ボタンは「ログイン」で行き先は signInHref（渡さなければ、ログインの後に今の頁へ戻るログイン画面）。
 * ログインしている人（isSignedIn）には、ロゴとボタンの「ホームへ」をホームへのリンクにする
 */
export function GuestShell({ children, isSignedIn = false, signInHref }: { children: React.ReactNode, isSignedIn?: boolean, signInHref?: string }) {
  /**
   * ヘッダーは張り付かせないので、ナビのバーの高さ（`--nav-bar-h`）を 0 にし、頁の張り付く区画を画面の上端に止める。ヘッダーの高さは `--guest-header-h` の 1 か所で決める。
   * 640px 未満は、Tab で移った要素が上に張り付いた区画（`--top-sticky-bar-h`）の裏に隠れないよう scroll-margin を足す
   */
  return (
    <div className={`flex min-h-dvh flex-col [--guest-header-h:3.5rem] [--nav-bar-h:0px] sm:[--guest-header-h:4rem] ${LEGAL_FOOTER_HEIGHT_CLASS} max-sm:**:scroll-mt-[calc(var(--top-sticky-bar-h,0px)+4px)]`}>
      <header className="flex h-(--guest-header-h) items-center justify-between px-4 sm:px-6">
        <Wordmark href={isSignedIn ? "/" : "/sign-in"} />
        {isSignedIn
          ? <ButtonLink href="/" size="sm" variant="secondary">ホームへ</ButtonLink>
          : <SignInHeaderLink href={signInHref} />}
      </header>
      <div className="flex-1">{children}</div>
      <LegalFooter />
    </div>
  )
}
