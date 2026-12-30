import type { Metadata } from "next"

import { GitHubSignInButton } from "@/components/features/auth/GitHubSignInButton"
import { SignInConsentNote } from "@/components/features/auth/SignInConsentNote"
import { LandingBoardSample } from "@/components/features/landing/LandingBoardSample"
import { LandingFeatureList } from "@/components/features/landing/LandingFeatureList"
import { LandingReadingDemo } from "@/components/features/landing/LandingReadingDemo"
import { GuestShell } from "@/components/features/navigation/GuestShell"
import { ButtonLink } from "@/components/ui/Button"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { startGitHubOAuthAction } from "@/features/auth/auth.actions"
import { SIGN_IN_ERROR_MESSAGES, SIGN_IN_ERROR_PARAM, type SignInError } from "@/features/auth/sign-in-errors"
import { REDIRECT_PARAM, resolveSafeRedirectPath } from "@/libs/sign-in-redirect"

const isProduction = process.env.NODE_ENV === "production"

/**
 * apps/web/src/app/api/dev/login/route.ts の DEV_USERS のキーと一致させる
 */
const DEV_LOGIN_USERS = ["alice", "bob"] as const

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

const SIGN_IN_SECTION_ID = "sign-in"

type Props = {
  searchParams: Promise<{ [SIGN_IN_ERROR_PARAM]?: string, [REDIRECT_PARAM]?: string | string[] }>
}

/**
 * ランディングを兼ねるログインの頁。ログインしていない頁の枠（GuestShell のヘッダーと法務のフッター）の中に、見出しと 4 つの機能（パス・文法・読解・単語帳）と学び方、ログインの失敗の理由（error クエリがあれば）、
 * GitHub でログインするボタン（startGitHubOAuthAction を呼ぶ）と規約への同意の文、ログインせずに 1 問試す頁へのリンク、ホームのボードの見本、読解の見本を表示する。
 * 本番でなければ開発用のログインのリンクも出す。redirect クエリが同じオリジンのパスなら、どちらのログインもその後にそのパスへ戻す
 */
export default async function SignInPage({ searchParams }: Props) {
  const { [SIGN_IN_ERROR_PARAM]: error, [REDIRECT_PARAM]: redirectQuery } = await searchParams
  const redirectPath = resolveSafeRedirectPath(redirectQuery)
  // `?error=__proto__` で Object.prototype のプロパティを引いて描画で落ちないよう、in や添字ではなく Object.hasOwn で確かめてから引く
  const errorMessage = error
    ? Object.hasOwn(SIGN_IN_ERROR_MESSAGES, error) ? SIGN_IN_ERROR_MESSAGES[error as SignInError] : "エラーが発生しました。"
    : null

  /**
   * ログインのボタンはこの頁にあるので、ヘッダーの「ログイン」はボタンの区画へ移すだけにする。# だけのリンクなので、redirect のクエリもそのまま残る
   */
  return (
    <GuestShell signInHref={`#${SIGN_IN_SECTION_ID}`}>
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid items-center gap-12 pt-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:gap-16 lg:pt-6">
          {/**
            * 高さ 500px 以下（スマホの横向き）は、4 つの機能の札を GitHub でログインするボタンと 1 問試すリンクの下へ回し、ボタンを最初の画面に入れる
            */}
          <div className="short-window:flex short-window:flex-col">
            {/**
              * 一番長い句「公式ドキュメントの」の横にルミを並べると、左右の余白を含めて幅が 352px 要るので、360px より狭いとルミを見出しの上に回す
              */}
            <div className="flex items-start gap-3 max-[360px]:flex-col-reverse">
              <h1 className="flex-1 text-[27px] leading-[1.35] font-bold tracking-tight text-fg sm:text-[38px]">
                <span className="inline-block">公式ドキュメントの</span>
                <span className="inline-block">英語を、</span>
                <span className="inline-block">1 マスずつ。</span>
              </h1>
              {/**
                * 1024px 未満はボードの見本が 1 画面目の外に出るので、見出しに添えてルミを出す。
                * 動くルミは 1 画面に 1 体（ボードの見本）にするため、こちらは静止画にする
                */}
              <MotionSettingLumi className="size-16 lg:hidden" isAnimated={false} pose="cheer" size={64} />
            </div>
            <p className="mt-3 max-w-xl text-sm leading-[1.8] text-fg-muted sm:mt-5 sm:text-[15px]">
              文法のボードを 1 マスずつ進め、公式ドキュメントの英文を読み、出会った単語を復習する。エンジニアのための英語の学習アプリです。
            </p>
            <section aria-labelledby="landing-features-heading" className="mt-5 sm:mt-8 short-window:order-1">
              <h2 className="text-xs font-bold text-fg-muted" id="landing-features-heading">4 つの機能と学び方</h2>
              <LandingFeatureList className="mt-2" />
              {/**
                * 375px でも 1 行に収め、書体が届く前後で折り返しが変わってボタンが動かないようにする
                */}
              <p className="mt-2.5 text-xs leading-relaxed text-fg-muted">どの学習も、XP と連続学習日数に数えます。</p>
            </section>
            <div id={SIGN_IN_SECTION_ID}>
              {errorMessage && (
                <p className="mt-6 text-sm text-wrong" role="alert">
                  {errorMessage}
                </p>
              )}
              <GitHubSignInButton action={startGitHubOAuthAction} className="mt-6 sm:mt-8" redirectPath={redirectPath} />
              <SignInConsentNote />
            </div>
            {/**
              * 高さ 500px 以下で列を flex にしても、横いっぱいに伸ばさず文字の幅のままにする
              */}
            <ButtonLink className="mt-5 short-window:self-start" href="/try" size="md" variant="secondary">ログインせずに 1 問試す</ButtonLink>
            {!isProduction && (
              <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-faint">
                <span>Dev Login (NODE_ENV !== &quot;production&quot;)</span>
                {DEV_LOGIN_USERS.map(user => (
                  <a
                    className="underline underline-offset-2 hover:text-fg-muted"
                    href={`/api/dev/login?as=${user}${redirectPath === null ? "" : `&${REDIRECT_PARAM}=${encodeURIComponent(redirectPath)}`}`}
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
    </GuestShell>
  )
}
