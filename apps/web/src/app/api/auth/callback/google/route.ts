import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

import { authGoogleResponseSchema } from "@repo/api-schema"

import { env } from "@/env"
import { buildSignInErrorUrl } from "@/features/auth/sign-in-errors"
import { fetchApiJsonWithTimeout } from "@/libs/api-client"
import { OAUTH_STATE_COOKIE, setAuthCookies } from "@/libs/auth"
import { buildWebClientIpHeaders } from "@/libs/web-client-ip"

/**
 * Google のログインから戻ったときに、cookie の state と照合して code を api で検証し、返ってきた access token と refresh token を cookie に保存してホーム（初めてのユーザーは初回の設定）へ移す。
 * 拒否・パラメータ不足・state の不一致・api の失敗は、理由をクエリに付けてログイン画面へ移す
 */
export const GET = async (req: NextRequest) => {
  const requestUrl = new URL(req.url)
  const code = requestUrl.searchParams.get("code")
  const state = requestUrl.searchParams.get("state")
  const errorParam = requestUrl.searchParams.get("error")

  if (errorParam) {
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "oauth_denied", null))
  }

  if (!code || !state) {
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "invalid_request", null))
  }

  const cookieStore = await cookies()
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value
  cookieStore.delete(OAUTH_STATE_COOKIE)

  if (!expectedState || expectedState !== state) {
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "state_mismatch", null))
  }

  const responseBody: unknown = await fetchApiJsonWithTimeout("/api/auth/google", {
    body: JSON.stringify({
      code,
      redirect_uri: `${env.NEXT_PUBLIC_APP_URL}/api/auth/callback/google`,
    }),
    headers: { "Content-Type": "application/json", ...(await buildWebClientIpHeaders()) },
    method: "POST",
  }).catch(() => null)

  if (responseBody === null) {
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "auth_failed", null))
  }

  const parsedTokens = authGoogleResponseSchema.safeParse(responseBody)
  if (!parsedTokens.success) {
    console.error("Web Google sign-in failed", { error: parsedTokens.error.name })
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "auth_failed", null))
  }
  const tokens = parsedTokens.data
  await setAuthCookies(tokens.access_token, tokens.refresh_token)

  return NextResponse.redirect(new URL(tokens.is_new_user ? "/welcome" : "/", req.url))
}
