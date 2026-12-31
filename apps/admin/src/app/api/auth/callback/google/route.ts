import "server-only"

import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

import { adminAuthGoogleResponseSchema } from "@repo/api-schema"

import { env } from "@/env"
import { SIGN_IN_ERROR_PARAM, SignInError } from "@/features/auth/sign-in-errors"
import { GOOGLE_REDIRECT_URI } from "@/libs/app-origin"
import { setAuthCookies } from "@/libs/auth"
import { OAUTH_REDIRECT_COOKIE, OAUTH_STATE_COOKIE } from "@/libs/auth-cookies"
import { getErrorName } from "@/libs/error-name"
import { REDIRECT_PARAM, resolveSafeRedirectPath } from "@/libs/safe-redirect"

/**
 * サインイン画面に、失敗の理由（`?error=`）と戻り先（`?redirect=`。/ なら付けない）を付けて redirect する応答を返す
 */
const redirectToSignInWithError = (req: NextRequest, error: SignInError, redirectTo: string): NextResponse => {
  const url = new URL("/signin", req.url)
  url.searchParams.set(SIGN_IN_ERROR_PARAM, error)
  // サインインし直した後に元の画面へ戻れるよう、戻り先も付ける
  if (redirectTo !== "/") url.searchParams.set(REDIRECT_PARAM, redirectTo)
  return NextResponse.redirect(url)
}

/**
 * Google のサインインから戻ったリクエストを受け、cookie の state と照合してから code を api で検証し、返ってきた access token と refresh token を cookie に保存して、サインインの前に開こうとしていた画面に送る。
 * Google での拒否・パラメータの不足・state の不一致・api の 403（admin として認めないアカウント）・api の失敗は、理由を `?error=` に付けてサインイン画面に送る
 */
export const GET = async (req: NextRequest) => {
  const url = new URL(req.url)
  const code = url.searchParams.get("code")
  const state = url.searchParams.get("state")

  const store = await cookies()
  const redirectTo = resolveSafeRedirectPath(store.get(OAUTH_REDIRECT_COOKIE)?.value)
  const expectedState = store.get(OAUTH_STATE_COOKIE)?.value
  store.delete(OAUTH_REDIRECT_COOKIE)
  store.delete(OAUTH_STATE_COOKIE)

  if (url.searchParams.get("error")) {
    return redirectToSignInWithError(req, "oauth_denied", redirectTo)
  }
  if (!code || !state) {
    return redirectToSignInWithError(req, "auth_failed", redirectTo)
  }
  if (!expectedState || expectedState !== state) {
    return redirectToSignInWithError(req, "state_mismatch", redirectTo)
  }

  // api の障害（通信エラー・想定外の応答）でも素の 500 にせず、サインイン画面に戻す
  try {
    const apiRes = await fetch(`${env.API_URL}/api/admin/auth/google`, {
      // Google は code を token に換えるときに、redirect_uri が認可のリクエストと完全に一致するかを確かめる
      body: JSON.stringify({ code, redirect_uri: GOOGLE_REDIRECT_URI }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    })

    if (apiRes.status === 403) {
      return redirectToSignInWithError(req, "not_admin", redirectTo)
    }
    if (!apiRes.ok) {
      console.error("Admin Google sign-in failed", { status: apiRes.status })
      return redirectToSignInWithError(req, "auth_failed", redirectTo)
    }

    const json = adminAuthGoogleResponseSchema.parse(await apiRes.json())
    await setAuthCookies(json.access_token, json.refresh_token)
  } catch (error) {
    console.error("Admin Google sign-in failed", { error: getErrorName(error) })
    return redirectToSignInWithError(req, "auth_failed", redirectTo)
  }

  return NextResponse.redirect(new URL(redirectTo, req.url))
}
