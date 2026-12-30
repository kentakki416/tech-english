import { NextRequest, NextResponse } from "next/server"

import { adminAuthRefreshResponseSchema } from "@repo/api-schema"

import { env } from "@/env"
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_OPTIONS,
  shouldRefreshAccessToken,
} from "@/libs/auth-cookies"
import { getErrorName } from "@/libs/error-name"
import { REDIRECT_PARAM, resolveSafeRedirectPath } from "@/libs/safe-redirect"

const DEV_ONLY_PUBLIC_PATHS = process.env.NODE_ENV !== "production"
  ? ["/api/dev/login"]
  : []

const SIGN_IN_PATH = "/signin"

const API_PATH_PREFIX = "/api/"

/**
 * Next.js は公開の API でこの名前を出していない（next/dist の内部の定数）ので、値を書く
 */
const SERVER_ACTION_HEADER = "next-action"

/**
 * サインインしていなくても開けるパス。サインイン画面のほかは token の更新もしない（callback・signout・dev login は自分で cookie を
 * 書き換えるので、proxy が先に更新すると、書き換える前の古い refresh token を無効にしてしまう）
 */
const PUBLIC_PATHS = [
  SIGN_IN_PATH,
  "/api/auth/callback/google",
  "/api/auth/signout",
  "/demo/signin",
  "/demo/signup",
  ...DEV_ONLY_PUBLIC_PATHS,
]

/**
 * pathname が prefix そのものか、その下のパス（`/` で区切った先）なら true を返す。prefix が "/signin" なら "/signin/x" は true、"/signin-foo" は false
 */
const isPathUnderPrefix = (pathname: string, prefix: string): boolean =>
  pathname === prefix || pathname.startsWith(`${prefix}/`)

/**
 * token の更新を打ち切るまでの時間。api が応答しないときに、画面の描画を長く止めないため
 */
const REFRESH_TIMEOUT_MS = 5_000

type RefreshResult =
  | { accessToken: string; refreshToken: string; status: "refreshed" }
  | { status: "unauthorized" }
  | { status: "failed" }

/**
 * refresh token で api の /api/admin/auth/refresh を呼び、新しい access token と refresh token を返す。
 * api の 401（refresh token が無効・使用済み、admin が消された）は unauthorized、ほかの失敗（api の障害・タイムアウト）は failed を返す
 */
const requestTokenRefresh = async (refreshToken: string): Promise<RefreshResult> => {
  try {
    const res = await fetch(`${env.API_URL}/api/admin/auth/refresh`, {
      body: JSON.stringify({ refresh_token: refreshToken }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    })
    if (res.status === 401) return { status: "unauthorized" }
    if (!res.ok) {
      console.error("Admin token refresh failed", { status: res.status })
      return { status: "failed" }
    }
    const json = adminAuthRefreshResponseSchema.parse(await res.json())
    return { accessToken: json.access_token, refreshToken: json.refresh_token, status: "refreshed" }
  } catch (error) {
    console.error("Admin token refresh failed", { error: getErrorName(error) })
    return { status: "failed" }
  }
}

/**
 * サインインが要るのに使える token が無いリクエストへの応答を返す。/api/ の下（Route Handler）は 401 の JSON を返し、
 * Server Action は止めずに通し、画面はサインイン画面に redirect する（`?redirect=` に元のパスとクエリを付ける）
 */
const respondToUnauthenticated = (req: NextRequest): NextResponse => {
  // Route Handler はブラウザの fetch から呼ばれるので、redirect にすると fetch がそれを辿り、サインイン画面の HTML を受け取ってしまう
  if (req.nextUrl.pathname.startsWith(API_PATH_PREFIX)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  // Server Action はそのまま通す。Next.js のクライアントは Server Action の応答を自分の形式で読むので、redirect を辿ってサインイン画面を
  // 受け取ると扱えず、エラー画面（global-error）になる。認証の境界は api なので通しても守りは変わらず、token が無ければ api の 401 で
  // apiClient が /api/auth/signout に redirect する（Server Action の中の redirect は、Next.js のクライアントが画面の遷移として扱える）。
  // その代わり、更新の競合や api の一時的な障害で token を取れなかったときも、Server Action では cookie が消えてサインインし直しになる
  if (req.method === "POST" && req.headers.has(SERVER_ACTION_HEADER)) {
    return NextResponse.next()
  }
  const url = new URL(SIGN_IN_PATH, req.url)
  url.searchParams.set(REDIRECT_PARAM, resolveSafeRedirectPath(`${req.nextUrl.pathname}${req.nextUrl.search}`))
  return NextResponse.redirect(url)
}

/**
 * リクエストごとに、access token が無いか shouldRefreshAccessToken が true なら refresh token で更新し、新しい token をレスポンスの cookie と
 * このリクエストの Cookie ヘッダーに書く。PUBLIC_PATHS のほかで使える token が無ければ respondToUnauthenticated の応答を返し、サインイン画面のほかの PUBLIC_PATHS は何もせずに通す
 */
export const proxy = async (req: NextRequest) => {
  const { pathname } = req.nextUrl
  const isPublicPath = PUBLIC_PATHS.some(publicPath => isPathUnderPrefix(pathname, publicPath))
  // サインイン画面でも更新する。api の一時的な障害でサインイン画面に送られた後、開き直せば元の画面に戻れるように
  if (isPublicPath && pathname !== SIGN_IN_PATH) {
    return NextResponse.next()
  }

  const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value
  if (accessToken !== undefined && !shouldRefreshAccessToken(accessToken)) {
    return NextResponse.next()
  }

  const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value
  if (refreshToken === undefined) {
    return isPublicPath ? NextResponse.next() : respondToUnauthenticated(req)
  }

  // token の更新はここでだけ行う。Server Component の中では cookie を書けないが、ここならレスポンスの cookie と
  // 同じリクエストの Cookie ヘッダーを書き換えて、その画面の Server Component に新しい access token を渡せるため
  const refreshResult = await requestTokenRefresh(refreshToken)

  if (refreshResult.status === "refreshed") {
    req.cookies.set(ACCESS_TOKEN_COOKIE, refreshResult.accessToken)
    req.cookies.set(REFRESH_TOKEN_COOKIE, refreshResult.refreshToken)
    const res = NextResponse.next({ request: { headers: req.headers } })
    res.cookies.set(ACCESS_TOKEN_COOKIE, refreshResult.accessToken, ACCESS_TOKEN_COOKIE_OPTIONS)
    res.cookies.set(REFRESH_TOKEN_COOKIE, refreshResult.refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS)
    return res
  }

  if (isPublicPath) {
    return NextResponse.next()
  }

  // 401 は同時に来た別のリクエストが先に更新したためかもしれず、cookie を消すとそのリクエストが付けた新しい cookie まで消えるので、消さない。
  // failed で access token も無いときも、画面をそのまま通すと api の呼び出しが 401 になって apiClient が cookie を消すので、サインイン画面に送る
  if (refreshResult.status === "unauthorized" || accessToken === undefined) {
    return respondToUnauthenticated(req)
  }

  // failed でも access token が残っている（期限が近いだけ）なら、そのまま通す
  return NextResponse.next()
}

export const config = {
  /**
   * public の images は、テンプレートの静的画像で秘密を含まず、next/image の最適化がサーバーの中で cookie を付けずに取りにいくので除く
   */
  matcher: ["/((?!_next/static|_next/image|favicon.svg|images/).*)"],
}
