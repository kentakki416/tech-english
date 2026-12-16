import { NextRequest, NextResponse } from "next/server"

import { ACCESS_TOKEN_COOKIE, AUTH_COOKIE_OPTIONS, REFRESH_TOKEN_COOKIE } from "@/libs/auth"
import { resolveSafeRedirectPath } from "@/libs/sign-in-redirect"
import { isAccessTokenUsable, refreshAuthTokens } from "@/libs/token-refresh"

/**
 * - `/api/dev/login?as=alice` を踏むだけでログイン状態にできる開発支援機能
 * - `/mock` はデザインモック（design-mock skill）。ダミーデータだけで描画し API を呼ばない
 */
const DEV_ONLY_PUBLIC_PATHS = process.env.NODE_ENV !== "production"
  ? ["/api/dev/login", "/mock"]
  : []

/**
 * ログインせずに開けるパス。cookie があれば access token の更新だけは行う（PUBLIC_TOKEN_REFRESH_SKIP_PATHS を除く）
 */
const PUBLIC_PATHS = [
  /**
   * リダイレクトすると sendBeacon がサインインページの HTML を受け取ってしまう
   */
  "/api/events",
  "/sign-in",
  /**
   * `/api/auth/callback/github/mobile`（mobile のログイン）もセグメント境界の前方一致で含まれる
   */
  "/api/auth/callback/github",
  "/api/auth/callback/google",
  /**
   * api が期限内の access token を拒んだときに、cookie を消してからログイン画面へ移す（src/libs/session.ts）
   */
  "/api/auth/session-expired",
  /**
   * 法務の文書。ログインの前に読めるようにする
   */
  "/legal",
  /**
   * アカウント削除の完了。削除の Server Action が cookie を消してから redirect する
   */
  "/settings/delete-account/done",
  /**
   * ログインせずに 1 問試す頁
   */
  "/try",
  /**
   * 文法の解説書。検索と SNS から来た人が、ログインせずに全章を読めるようにする。章末テストは SIGN_IN_REQUIRED_PATH_PATTERNS で外す
   */
  "/grammar",
  ...DEV_ONLY_PUBLIC_PATHS,
]

/**
 * PUBLIC_PATHS の下でも、ログインが要るパス。文法の章末テストは答えを採点して記録する頁なので、ログインしていなければログイン画面へ移す
 */
const SIGN_IN_REQUIRED_PATH_PATTERNS = [/^\/grammar\/[^/]+\/test(?:\/|$)/]

/**
 * 認証の cookie を自分で書き換える（ログイン・cookie の削除）public なパス。
 * proxy が更新した cookie と同じレスポンスで食い違わないよう、ここでは access token を更新しない
 */
const PUBLIC_TOKEN_REFRESH_SKIP_PATHS = [
  "/api/auth/callback/github",
  "/api/auth/callback/google",
  "/api/auth/session-expired",
  "/api/dev/login",
]

/**
 * pathname が登録したパスと同じか、その下（`/` の区切りで続くパス）かを返す。例（登録したパスが "/sign-in"）: "/sign-in" と "/sign-in/google" は true、
 * "/sign-in-foo" は false。単純な `pathname.startsWith` だと `/sign-in-foo` も通し、登録したページと意図しないパスが衝突しうるため、`/` の区切りで見る
 */
const matchesPathPrefix = (pathname: string, registeredPath: string): boolean =>
  pathname === registeredPath || pathname.startsWith(`${registeredPath}/`)

/**
 * pathname がログインせずに開けるパス（PUBLIC_PATHS の下で、SIGN_IN_REQUIRED_PATH_PATTERNS に当たらない）かを返す
 */
const isPublicPath = (pathname: string): boolean =>
  PUBLIC_PATHS.some(publicPath => matchesPathPrefix(pathname, publicPath))
  && !SIGN_IN_REQUIRED_PATH_PATTERNS.some(pattern => pattern.test(pathname))

/**
 * ログイン画面へ移すレスポンスを作る。今のパスとクエリを redirect のクエリに付ける
 */
const redirectToSignIn = (req: NextRequest): NextResponse => {
  const signInUrl = new URL("/sign-in", req.url)
  signInUrl.searchParams.set("redirect", `${req.nextUrl.pathname}${req.nextUrl.search}`)
  return NextResponse.redirect(signInUrl)
}

/**
 * ログインしている人を、ログイン画面からアプリへ移すレスポンスを作る。移る先は redirect のクエリが同じオリジンのパスならそのパス、そうでなければ `/`
 */
const redirectFromSignInToApp = (req: NextRequest): NextResponse => {
  const appUrl = new URL(resolveSafeRedirectPath(req.nextUrl.searchParams.get("redirect")) ?? "/", req.url)
  /**
   * 戻り先がログイン画面だと、ここへ戻って移り続けるので `/` にする
   */
  return NextResponse.redirect(appUrl.pathname === "/sign-in" ? new URL("/", req.url) : appUrl)
}

/**
 * ログインしている人に見せる、法務の文書の頁の版のパスの頭。`/legal/{slug}` の文書の版は `/legal/signed-in/{slug}`
 */
const SIGNED_IN_LEGAL_PATH_PREFIX = "/legal/signed-in"

/**
 * ログインしている人のリクエストを先へ通す。法務の文書の頁（`/legal/{slug}`）は、ログインしている人の版（`/legal/signed-in/{slug}`）を URL を変えずに返す
 */
const forwardSignedInRequest = (req: NextRequest, init?: Parameters<typeof NextResponse.next>[0]): NextResponse => {
  /**
   * 法務の頁はビルドのときに作る静的な頁でログインの状態を読めないので、ログインしている人の版も作っておき、ここで選ぶ。
   * 画面でログインの状態を確かめて出し分けると、静的な HTML の「ログイン」が一度出てから替わる
   */
  const legalDocumentSlug = /^\/legal\/([^/]+)$/.exec(req.nextUrl.pathname)?.[1]
  if (legalDocumentSlug === undefined) return NextResponse.next(init)
  const signedInLegalUrl = req.nextUrl.clone()
  signedInLegalUrl.pathname = `${SIGNED_IN_LEGAL_PATH_PREFIX}/${legalDocumentSlug}`
  return NextResponse.rewrite(signedInLegalUrl, init)
}

/**
 * ログインしている人の版のパス（`/legal/signed-in/{slug}`）から、同じ文書の頁（`/legal/{slug}`）へ移すレスポンスを作る
 */
const redirectSignedInLegalToDocument = (req: NextRequest): NextResponse => {
  const legalDocumentUrl = req.nextUrl.clone()
  legalDocumentUrl.pathname = req.nextUrl.pathname.replace(SIGNED_IN_LEGAL_PATH_PREFIX, "/legal")
  return NextResponse.redirect(legalDocumentUrl)
}

/**
 * レスポンスに、access token と refresh token の cookie を消す指示を足して返す
 */
const deleteAuthCookies = (response: NextResponse): NextResponse => {
  response.cookies.delete(ACCESS_TOKEN_COOKIE)
  response.cookies.delete(REFRESH_TOKEN_COOKIE)
  return response
}

/**
 * レスポンスに、更新した access token と refresh token をブラウザに保存させる cookie を足して返す
 */
const setRefreshedTokenCookies = (response: NextResponse, tokens: { accessToken: string, refreshToken: string }): NextResponse => {
  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, AUTH_COOKIE_OPTIONS.access)
  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, AUTH_COOKIE_OPTIONS.refresh)
  return response
}

/**
 * 更新した access token と refresh token を、このリクエストの cookie（以降の Server Component などが読む）と、レスポンスの cookie（ブラウザに保存させる）の両方に入れ、ログインしている人として先へ通す
 */
const forwardRefreshedTokens = (req: NextRequest, tokens: { accessToken: string, refreshToken: string }): NextResponse => {
  /**
   * req.cookies.set はリクエストの cookie ヘッダーも書き換えるので、それを先へ渡す
   */
  req.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken)
  req.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken)
  return setRefreshedTokenCookies(forwardSignedInRequest(req, { request: { headers: req.headers } }), tokens)
}

/**
 * access token と refresh token の cookie を、このリクエストとブラウザの両方から消して先へ通す（ログイン画面へは移さない）。
 * このリクエストからも消すので、以降の処理（Route Handler など）が使えない token を api に送らない
 */
const forwardWithoutAuthCookies = (req: NextRequest): NextResponse => {
  req.cookies.delete(ACCESS_TOKEN_COOKIE)
  req.cookies.delete(REFRESH_TOKEN_COOKIE)
  return deleteAuthCookies(NextResponse.next({ request: { headers: req.headers } }))
}

/**
 * ページと Route Handler の前に、ログインを確かめて access token を更新する。ログインが要るパスで cookie が無ければログイン画面へ移す。
 * access token が無い（ブラウザが期限で消した）か期限が近ければ refresh token で更新し、新しい cookie をこのリクエスト（Server Component / Server Action / Route Handler が読む）とブラウザの両方に渡す。
 * public なパス（`/api/events` など）でも、refresh token があれば更新だけは行う（ログインは求めない）。
 * refresh token が使えない（refresh API が 401 / 400）ときは cookie を消してログイン画面へ移す（Route Handler は 401、public なパスは cookie を消すだけで通す）。
 * ログインしている人（access token がそのまま使えるか、更新できた人）が /sign-in を開いたら、redirect のクエリの戻り先か `/` へ移し、法務の文書の頁を開いたら、ログインしている人の版を返す。
 * 法務の文書のログインしている人の版のパスを直接開いたら、ログインしているかに関わらず文書の頁へ移す
 */
export const proxy = async (req: NextRequest) => {
  const { pathname } = req.nextUrl
  /**
   * ログインしている人の版は文書の頁からの rewrite の先としてだけ使い、直接開かれたらログインの状態で版を選び直す（ログインしていない人に「ホームへ」を出さない）
   */
  if (matchesPathPrefix(pathname, SIGNED_IN_LEGAL_PATH_PREFIX)) return redirectSignedInLegalToDocument(req)
  const isPublic = isPublicPath(pathname)

  if (isPublic && PUBLIC_TOKEN_REFRESH_SKIP_PATHS.some(skipPath => matchesPathPrefix(pathname, skipPath))) {
    return NextResponse.next()
  }

  const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value
  const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value

  if (!isPublic && !accessToken && !refreshToken) return redirectToSignIn(req)

  const now = Date.now()
  /**
   * ログインしている人には、ログインのボタンのあるランディングを出さずにアプリへ戻す
   */
  const isSignInPage = pathname === "/sign-in"
  if (isSignInPage && isAccessTokenUsable(accessToken, now)) return redirectFromSignInToApp(req)
  if (isAccessTokenUsable(accessToken, now)) return forwardSignedInRequest(req)
  if (!refreshToken) return NextResponse.next()

  /**
   * Server Component は cookie を書き換えられないので、描画より前のここで更新する
   */
  const refreshResult = await refreshAuthTokens(refreshToken, now)
  /**
   * api の障害・レート制限（429）・timeout のときは、更新せずに通す（ログアウトさせず、ページ側のエラー表示に任せる）
   */
  if (refreshResult.kind === "unavailable") return NextResponse.next()
  if (refreshResult.kind === "refreshed") {
    return isSignInPage
      ? setRefreshedTokenCookies(redirectFromSignInToApp(req), refreshResult)
      : forwardRefreshedTokens(req, refreshResult)
  }

  if (isPublic) return forwardWithoutAuthCookies(req)
  return deleteAuthCookies(
    pathname.startsWith("/api/")
      ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      : redirectToSignIn(req),
  )
}

export const config = {
  /**
   * public のファイルと `src/app/favicon.ico` は `/next.svg` のように `/` 直下の URL で配信され、パスの先頭では見分けられないので、拡張子で除外する。
   * public・`src/app/` に置くファイルの URL が、ここに無い拡張子で終わる（`src/app/robots.ts` の `/robots.txt` など）ときはその拡張子を、
   * 拡張子が無い（`src/app/opengraph-image.tsx` の `/opengraph-image` など）ときはそのパスを足す。足さないと、ログインしていないときに /sign-in へリダイレクトされる
   */
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:avif|gif|ico|jpe?g|lottie|png|svg|webp)$).*)",
  ],
}
