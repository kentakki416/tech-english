import Link from "next/link"

import { GitHubSignInButton } from "@/components/features/auth/GitHubSignInButton"
import { SignInDemo } from "@/components/features/auth/SignInDemo"
import { LegalFooter } from "@/components/features/legal/LegalFooter"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { Wordmark } from "@/components/ui/Wordmark"
import { LEGAL_DOCUMENT_BY_SLUG } from "@/features/legal/legal-documents"
import { defineClassNames } from "@/libs/class-names"

import { startGitHubOAuthAction } from "./actions"

const isProduction = process.env.NODE_ENV === "production"

/**
 * apps/web/src/app/api/dev/login/route.ts の DEV_USERS のキーと一致させる
 */
const DEV_LOGIN_USERS = ["alice", "bob"] as const

const CONSENT_LINK_CLASS = `${TAP_TARGET_CLASS} ${defineClassNames("rounded-sm text-fg underline underline-offset-2 hover:text-primary-bright")} ${FOCUS_RING_CLASS}`

const ERROR_MESSAGES: Record<string, string> = {
  auth_failed: "認証に失敗しました。もう一度お試しください。",
  invalid_request: "リクエストが不正です。",
  oauth_denied: "GitHub アカウントへのアクセスが拒否されました。",
  state_mismatch: "セッションが切れました。もう一度お試しください。",
}

type Props = {
  searchParams: Promise<{ error?: string }>
}

/**
 * ログインの頁。アプリの説明、ログインの失敗の理由（error クエリがあれば）、GitHub でログインするボタン（startGitHubOAuthAction を呼ぶ）と規約への同意の文、
 * 動きの見本、法務のフッターを表示する。本番でなければ開発用のログインのリンクも出す
 */
export default async function SignInPage({ searchParams }: Props) {
  const { error } = await searchParams
  const errorMessage = error
    ? Object.hasOwn(ERROR_MESSAGES, error) ? ERROR_MESSAGES[error] : "エラーが発生しました。"
    : null

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <Wordmark href="/sign-in" />
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-4 pt-6 pb-16 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div>
          <h1 className="text-[32px] leading-[1.4] font-semibold tracking-tight text-fg sm:text-[38px]">
            <span className="inline-block">公式ドキュメントの</span>
            <span className="inline-block">英語で、</span>
            <span className="inline-block">毎日 1 問。</span>
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-[1.9] text-fg-muted">
            GitHub の README や公式ドキュメントの実際の英文を読んで、4 択の設問に答える長文読解です。わからない単語はその場で意味を確かめられます。
          </p>
          {errorMessage && (
            <p className="mt-6 text-sm text-wrong" role="alert">
              {errorMessage}
            </p>
          )}
          <GitHubSignInButton action={startGitHubOAuthAction} />
          {/**
            * 規約を定型約款として扱うため、ログインの前に規約を示す。チェックボックスにはせず、ログインの手間を増やさない
            */}
          <p className="mt-4 text-xs leading-[1.8] text-fg-muted">
            ログインすると
            <Link className={CONSENT_LINK_CLASS} href={LEGAL_DOCUMENT_BY_SLUG.terms.href}>{LEGAL_DOCUMENT_BY_SLUG.terms.title}</Link>
            と
            <Link className={CONSENT_LINK_CLASS} href={LEGAL_DOCUMENT_BY_SLUG.privacy.href}>{LEGAL_DOCUMENT_BY_SLUG.privacy.title}</Link>
            に同意したものとみなします。
          </p>
          <p className="mt-2 text-xs text-fg-faint">初回はアカウントが自動で作られます。GitHub のリポジトリにはアクセスしません。</p>
          {!isProduction && (
            <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-faint">
              <span>Dev Login (NODE_ENV !== &quot;production&quot;)</span>
              {DEV_LOGIN_USERS.map(user => (
                <a
                  className="underline underline-offset-2 hover:text-fg-muted"
                  href={`/api/dev/login?as=${user}`}
                  key={user}
                >
                  Login as {user}
                </a>
              ))}
            </p>
          )}
        </div>
        <SignInDemo />
      </main>
      <LegalFooter />
    </div>
  )
}
