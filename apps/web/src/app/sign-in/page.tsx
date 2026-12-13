import type { Metadata } from "next"
import Link from "next/link"

import { GitHubSignInButton } from "@/components/features/auth/GitHubSignInButton"
import { LandingBoardSample } from "@/components/features/landing/LandingBoardSample"
import { LandingFeatureList } from "@/components/features/landing/LandingFeatureList"
import { LandingReadingDemo } from "@/components/features/landing/LandingReadingDemo"
import { LegalFooter } from "@/components/features/legal/LegalFooter"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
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

const LANDING_TITLE = "tech-english｜公式ドキュメントで英語を読む"

const LANDING_DESCRIPTION = "エンジニアのための英語の学習アプリ。文法のボードを 1 マスずつ進め、公式ドキュメントや README の英文を読み、出会った単語をカードで復習します。"

/**
 * OGP の画像は同じディレクトリの opengraph-image.jpg（ファイルの決まりで Next.js が足す）
 */
export const metadata: Metadata = {
  alternates: { canonical: "/sign-in" },
  description: LANDING_DESCRIPTION,
  openGraph: {
    description: LANDING_DESCRIPTION,
    locale: "ja_JP",
    siteName: "tech-english",
    title: LANDING_TITLE,
    type: "website",
    url: "/sign-in",
  },
  title: { absolute: LANDING_TITLE },
  twitter: {
    card: "summary_large_image",
    description: LANDING_DESCRIPTION,
    title: LANDING_TITLE,
  },
}

type Props = {
  searchParams: Promise<{ error?: string }>
}

/**
 * ランディングを兼ねるログインの頁。見出しと 4 つの機能（パス・文法・読解・単語帳）と学び方、ログインの失敗の理由（error クエリがあれば）、
 * GitHub でログインするボタン（startGitHubOAuthAction を呼ぶ）と規約への同意の文、ホームのボードの見本、読解の見本、法務のフッターを表示する。
 * 本番でなければ開発用のログインのリンクも出す
 */
export default async function SignInPage({ searchParams }: Props) {
  const { error } = await searchParams
  const errorMessage = error
    ? Object.hasOwn(ERROR_MESSAGES, error) ? ERROR_MESSAGES[error] : "エラーが発生しました。"
    : null

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-14 w-full max-w-6xl items-center px-4 sm:h-16 sm:px-6">
        <Wordmark href="/sign-in" />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        <div className="grid items-center gap-12 pt-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:gap-16 lg:pt-6">
          <div>
            <div className="flex items-start gap-3">
              <h1 className="flex-1 text-[27px] leading-[1.35] font-bold tracking-tight text-fg sm:text-[38px]">
                <span className="inline-block">公式ドキュメントの</span>
                <span className="inline-block">英語を、</span>
                <span className="inline-block">1 マスずつ。</span>
              </h1>
              {/**
                * 1024px 未満はボードの見本が 1 画面目の外に出るので、見出しの横にルミを出す。
                * 動くルミは 1 画面に 1 体（ボードの見本）にするため、こちらは静止画にする
                */}
              <MotionSettingLumi className="size-16 lg:hidden" isAnimated={false} pose="cheer" size={64} />
            </div>
            <p className="mt-3 max-w-xl text-sm leading-[1.8] text-fg-muted sm:mt-5 sm:text-[15px]">
              文法のボードを 1 マスずつ進め、公式ドキュメントの英文を読み、出会った単語を復習する。エンジニアのための英語の学習アプリです。
            </p>
            <section aria-labelledby="landing-features-heading" className="mt-5 sm:mt-8">
              <h2 className="text-xs font-bold text-fg-muted" id="landing-features-heading">4 つの機能と学び方</h2>
              <LandingFeatureList className="mt-2" />
              {/**
                * 375px でも 1 行に収め、書体が届く前後で折り返しが変わってボタンが動かないようにする
                */}
              <p className="mt-2.5 text-xs leading-relaxed text-fg-muted">どの学習も、XP と連続学習日数に数えます。</p>
            </section>
            {errorMessage && (
              <p className="mt-6 text-sm text-wrong" role="alert">
                {errorMessage}
              </p>
            )}
            <GitHubSignInButton action={startGitHubOAuthAction} className="mt-6 sm:mt-8" />
            {/**
              * 規約を定型約款として扱うため、ログインの前に規約を示す。チェックボックスにはせず、ログインの手間を増やさない
              */}
            <p className="mt-3 text-xs leading-[1.8] text-fg-muted">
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
          <LandingBoardSample />
        </div>
        <section aria-labelledby="landing-reading-heading" className="mx-auto mt-16 max-w-3xl lg:mt-24">
          <h2 className="text-xl font-bold text-fg" id="landing-reading-heading">読解の見本</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">公式ドキュメントの英文を読み、4 択の設問に答えます。わからない単語はその場で意味を確かめられます。</p>
          <LandingReadingDemo className="mt-6" />
        </section>
      </main>
      <LegalFooter />
    </div>
  )
}
