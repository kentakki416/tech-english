import "server-only"

import { NextRequest, NextResponse } from "next/server"

import { SIGN_IN_ERROR_PARAM, SignInError } from "@/features/auth/sign-in-errors"
import { clearAuthCookies } from "@/libs/auth"

/**
 * admin の access token と refresh token の cookie を消し、サインイン画面に送る。外のサイトのリンクから開かれた（cross-site）ときは
 * cookie を消さず、サインイン画面にセッション切れ（`?error=session_expired`）を出す
 */
export const GET = async (req: NextRequest) => {
  const url = new URL("/signin", req.url)
  // cross-site で cookie を消すと、外のサイトがリンクを踏ませるだけでログアウトさせられる
  if (req.headers.get("sec-fetch-site") === "cross-site") {
    url.searchParams.set(SIGN_IN_ERROR_PARAM, "session_expired" satisfies SignInError)
  } else {
    // cookie を消せばこの端末からは使われないので、api の logout で refresh token を無効にはしない
    await clearAuthCookies()
  }
  return NextResponse.redirect(url)
}
