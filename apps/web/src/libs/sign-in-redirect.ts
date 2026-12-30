/**
 * ログインの後に戻る先を渡す、クエリとフォームの項目の名前
 */
export const REDIRECT_PARAM = "redirect"

/**
 * cookie に入れても大きくなりすぎない長さ。これより長い戻り先は使わない
 */
const REDIRECT_PATH_MAX_LENGTH = 512

/**
 * 戻り先を URL として読むときの仮の自分の origin。読んだ結果がこの origin のままかで、ほかのサイトを指すかを見る
 */
const PLACEHOLDER_ORIGIN = "https://app.invalid"

/**
 * ログインの後に戻る先（`redirect` のクエリ・フォームの値）を、同じオリジンのパス（クエリと # の先を含む）にして返す。
 * ほかのサイトを指す値・`/` で始まらない値・REDIRECT_PATH_MAX_LENGTH より長い値・文字列でない値は null
 */
export const resolveSafeRedirectPath = (value: unknown): string | null => {
  if (typeof value !== "string" || !value.startsWith("/") || value.length > REDIRECT_PATH_MAX_LENGTH) return null
  // 文字列の検査だけだと `/\evil.example` や `/\t/evil.example` が通り、ブラウザの URL の解釈でほかのサイトになるので、URL として読んで origin を比べる。
  // 読んだ後のパスが `//` で始まるもの（`/.//evil.example`）は、origin が同じでも Location に入れるとほかのサイトになるので捨てる
  try {
    const url = new URL(value, PLACEHOLDER_ORIGIN)
    if (url.origin !== PLACEHOLDER_ORIGIN || url.pathname.startsWith("//")) return null
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return null
  }
}

/**
 * ログインの後に redirectPath へ戻るログイン画面の URL を作る
 */
export const buildSignInHref = (redirectPath: string): string => `/sign-in?${REDIRECT_PARAM}=${encodeURIComponent(redirectPath)}`
