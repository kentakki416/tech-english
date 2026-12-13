import { cookies } from "next/headers"

export const ACCESS_TOKEN_COOKIE = "app_access_token"
export const REFRESH_TOKEN_COOKIE = "app_refresh_token"
export const OAUTH_STATE_COOKIE = "app_oauth_state"
export const OAUTH_CODE_VERIFIER_COOKIE = "app_oauth_code_verifier"
export const OAUTH_TIMEZONE_COOKIE = "app_oauth_timezone"
export const OAUTH_REDIRECT_COOKIE = "app_oauth_redirect"

const isProduction = process.env.NODE_ENV === "production"

const ACCESS_TOKEN_MAX_AGE = 60 * 15
const REFRESH_TOKEN_MAX_AGE = 60 * 60 * 24 * 7
const OAUTH_COOKIE_MAX_AGE = 60 * 5

/**
 * OAuth の認可画面へ行く前に保存し、callback で照合・使用する値
 */
export type OAuthSession = {
  codeVerifier: string
  /**
   * ログインの後に戻るパス（resolveSafeRedirectPath で確かめた値）。無ければ null
   */
  redirectPath: string | null
  state: string
  timezone: string | null
}

/**
 * access / refresh token の cookie の属性。ログイン時（setAuthCookies）と proxy の refresh で同じ値を使う
 *
 * sameSite="lax" を使う理由:
 * OAuth コールバック（github.com → /api/auth/callback/github → /）は cross-site 起点の
 * 連鎖ナビゲーションになるため、strict だと最終遷移先で cookie が送信されず
 * proxy が認証無しと判定してしまう。CSRF は state パラメータで対策済み。
 */
export const AUTH_COOKIE_OPTIONS = {
  access: {
    httpOnly: true,
    maxAge: ACCESS_TOKEN_MAX_AGE,
    path: "/",
    sameSite: "lax",
    secure: isProduction,
  },
  refresh: {
    httpOnly: true,
    maxAge: REFRESH_TOKEN_MAX_AGE,
    path: "/",
    sameSite: "lax",
    secure: isProduction,
  },
} as const

/**
 * ログインで受け取った access token と refresh token を、AUTH_COOKIE_OPTIONS の属性で cookie に保存する。
 * cookie を書き換えるので、Server Component では呼べない（Server Action と Route Handler でだけ呼べる）
 */
export const setAuthCookies = async (accessToken: string, refreshToken: string) => {
  const cookieStore = await cookies()
  cookieStore.set(ACCESS_TOKEN_COOKIE, accessToken, AUTH_COOKIE_OPTIONS.access)
  cookieStore.set(REFRESH_TOKEN_COOKIE, refreshToken, AUTH_COOKIE_OPTIONS.refresh)
}

/**
 * access token と refresh token の cookie を消し、ログインしていない状態にする
 */
export const clearAuthCookies = async () => {
  const cookieStore = await cookies()
  cookieStore.delete(ACCESS_TOKEN_COOKIE)
  cookieStore.delete(REFRESH_TOKEN_COOKIE)
}

/**
 * cookie に保存した access token を返す。無ければ null
 */
export const getAccessToken = async (): Promise<string | null> => {
  const cookieStore = await cookies()
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null
}

/**
 * cookie に保存した refresh token を返す。無ければ null
 */
export const getRefreshToken = async (): Promise<string | null> => {
  const cookieStore = await cookies()
  return cookieStore.get(REFRESH_TOKEN_COOKIE)?.value ?? null
}

/**
 * OAuth の認可画面へ行く前に、state・PKCE の code verifier・タイムゾーン・ログインの後に戻るパスを、5 分で切れる cookie に保存する。
 * タイムゾーンと戻るパスが無ければ、前に保存したその cookie を消す
 */
export const saveOAuthSession = async (session: OAuthSession) => {
  const cookieStore = await cookies()
  const oauthCookieOptions = {
    httpOnly: true,
    maxAge: OAUTH_COOKIE_MAX_AGE,
    path: "/",
    /**
     * GitHub からのトップレベルの戻りで送らせるため lax にする（state 照合と PKCE にだけ使うため攻撃対象は限定的）
     */
    sameSite: "lax",
    secure: isProduction,
  } as const
  cookieStore.set(OAUTH_STATE_COOKIE, session.state, oauthCookieOptions)
  cookieStore.set(OAUTH_CODE_VERIFIER_COOKIE, session.codeVerifier, oauthCookieOptions)
  if (session.timezone) {
    cookieStore.set(OAUTH_TIMEZONE_COOKIE, session.timezone, oauthCookieOptions)
  } else {
    cookieStore.delete(OAUTH_TIMEZONE_COOKIE)
  }
  if (session.redirectPath) {
    cookieStore.set(OAUTH_REDIRECT_COOKIE, session.redirectPath, oauthCookieOptions)
  } else {
    cookieStore.delete(OAUTH_REDIRECT_COOKIE)
  }
}

/**
 * OAuth の認可の前に保存した state・code verifier・タイムゾーン・戻るパスを cookie から読み、4 つとも消してから返す。無い cookie の値は undefined
 */
export const takeOAuthSession = async (): Promise<{ codeVerifier?: string, redirectPath?: string, state?: string, timezone?: string }> => {
  const cookieStore = await cookies()
  const session = {
    codeVerifier: cookieStore.get(OAUTH_CODE_VERIFIER_COOKIE)?.value,
    redirectPath: cookieStore.get(OAUTH_REDIRECT_COOKIE)?.value,
    state: cookieStore.get(OAUTH_STATE_COOKIE)?.value,
    timezone: cookieStore.get(OAUTH_TIMEZONE_COOKIE)?.value,
  }
  /**
   * 同じ値で callback を 2 回通させないよう、読んだらすぐに消す
   */
  cookieStore.delete(OAUTH_STATE_COOKIE)
  cookieStore.delete(OAUTH_CODE_VERIFIER_COOKIE)
  cookieStore.delete(OAUTH_TIMEZONE_COOKIE)
  cookieStore.delete(OAUTH_REDIRECT_COOKIE)
  return session
}
