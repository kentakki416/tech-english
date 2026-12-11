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
import { resolveSafeRedirectPath } from "@/libs/safe-redirect"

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
 * サインイン画面（SIGN_IN_PATH）以外は token の更新もしない
 * （callback・signout・dev login は自分で cookie を書き換えるので、先に更新すると書き換える前の refresh token を無効にする）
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
 * pathname が prefix そのものか、prefix の下のパス（`/` で区切った先）なら true を返す。
 * `/signin` に対して `/signin/x` は下のパスで、`/signin-foo` は下のパスではない
 */
const isPathUnderPrefix = (pathname: string, prefix: string): boolean =>
  pathname === prefix || pathname.startsWith(`${prefix}/`)

/**
 * api が応答しないときに、画面の描画を長く止めない
 */
const REFRESH_TIMEOUT_MS = 5_000

type RefreshResult =
  | { accessToken: string; refreshToken: string; status: "refreshed" }
  | { status: "unauthorized" }
  | { status: "failed" }

/**
 * refresh token で api の /api/admin/auth/refresh を呼び、新しい access token と refresh token を返す。
 * api の 401（refresh token が無効・使用済み、admin が消された）は unauthorized、ほかの失敗（api の障害・5 秒のタイムアウト）は failed を返す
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
  /**
   * Route Handler はブラウザの fetch から呼ばれるので、redirect にすると fetch がそれを辿り、
   * サインイン画面の HTML を受け取ってしまう
   */
  if (req.nextUrl.pathname.startsWith(API_PATH_PREFIX)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  /**
   * Server Action はそのまま通す。Next.js のクライアントは Server Action の応答を自分の形式で読むので、
   * redirect を辿ってサインイン画面を受け取ると扱えず、エラー画面（global-error）になる。
   * 認証の境界は api なので、通しても守りは変わらない。admin の Server Action は api を中継するだけで、
   * token が無ければ api の 401 で apiClient が /api/auth/signout に redirect し、そこからサインイン画面に移る
   * （Server Action の中の redirect は、Next.js のクライアントが画面の遷移として扱える）。
   * access token が要らない Server Action（logoutAction が呼ぶ api の logout は access token を求めない。
   * startGoogleOAuth は api を呼ばない）は、サインインしていなくても動いて困らない。
   * その代わり、更新の競合や api の一時的な障害で token を取れなかったときも、Server Action では api の 401 で
   * cookie が消え、サインインし直しになる
   */
  if (req.method === "POST" && req.headers.has(SERVER_ACTION_HEADER)) {
    return NextResponse.next()
  }
  const url = new URL(SIGN_IN_PATH, req.url)
  url.searchParams.set("redirect", resolveSafeRedirectPath(`${req.nextUrl.pathname}${req.nextUrl.search}`))
  return NextResponse.redirect(url)
}

/**
 * admin へのリクエストごとに、サインインしているかを cookie で確かめ、access token を refresh すべきなら refresh token で更新する。
 * 更新できたら新しい token をレスポンスの cookie とこのリクエストの Cookie ヘッダーに書き、使える token が無ければ
 * respondToUnauthenticated の応答を返す。サインイン画面以外の PUBLIC_PATHS は何もせずに通す
 */
export const proxy = async (req: NextRequest) => {
  const { pathname } = req.nextUrl
  const isPublicPath = PUBLIC_PATHS.some(publicPath => isPathUnderPrefix(pathname, publicPath))
  /**
   * サインイン画面でも更新する。api の一時的な障害でサインイン画面に送られた後、開き直せば元の画面に戻れるように
   */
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

  /**
   * **更新（refresh）はここでだけ行う。** Server Component の中では cookie を書けないため、
   * api-client で refresh すると api 側だけ refresh token が作り直され、cookie は古いままになる。
   * ここなら、レスポンスに新しい cookie を付けると同時に、同じリクエストの Cookie ヘッダーも
   * 書き換えて先に渡せるので、その画面の Server Component が新しい access token で api を呼べる。
   */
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

  /**
   * 401 でも cookie は消さない。同時に来た別のリクエスト（画面の先読みなど）が先に更新に
   * 成功していると、この refresh token はもう使用済みになっている。ここで消すと、
   * 成功した側が付けた新しい cookie まで消える。サインイン画面は有効な access の cookie が
   * あれば redirect に戻す。
   *
   * api の障害など（failed）で access token も無いときも、cookie を消さずにサインイン画面に送る。
   * そのまま通すと画面の api 呼び出しが 401 になり、api-client が cookie を消してしまう
   * （一時的な障害でログアウトされる）。サインイン画面を開き直せば、そこでもう一度更新を試みる。
   */
  if (refreshResult.status === "unauthorized" || accessToken === undefined) {
    return respondToUnauthenticated(req)
  }

  /**
   * failed で access token はまだ残っている（期限まで 30 秒を切っただけ）ときは、そのまま通す
   */
  return NextResponse.next()
}

export const config = {
  /**
   * _next/static・_next/image・favicon.svg・public の images 以外のすべて。
   * images はテンプレートの静的画像で秘密を含まず、next/image の最適化がサーバー内部で
   * 認証なしに取得するため除外する
   */
  matcher: ["/((?!_next/static|_next/image|favicon.svg|images/).*)"],
}
