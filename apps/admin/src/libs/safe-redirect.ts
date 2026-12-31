import "server-only"

import { APP_ORIGIN } from "./app-origin"

/**
 * サインイン後の戻り先を渡す、クエリとフォームの項目の名前
 */
export const REDIRECT_PARAM = "redirect"

/**
 * サインイン後の戻り先を、自分の origin の中のパスとクエリにして返す。外を指すもの・解釈できないものは "/" にする
 */
export const resolveSafeRedirectPath = (value: string | null | undefined): string => {
  if (!value) return "/"
  try {
    // `/` で始まるかを文字列で見るだけだと、`/\evil.example.com` や `/\t/evil.example.com` がブラウザの URL の解釈で
    // 外のサイトになるので、URL として解釈してから origin を比べる
    const url = new URL(value, APP_ORIGIN)
    // `/.//evil.example.com` は origin が自分のままでも pathname が `//evil.example.com` になり、Location に入れると外のサイトになる
    if (url.origin !== APP_ORIGIN || url.pathname.startsWith("//")) return "/"
    return `${url.pathname}${url.search}`
  } catch {
    return "/"
  }
}
