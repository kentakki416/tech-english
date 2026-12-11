import "server-only"

import { NextRequest, NextResponse } from "next/server"

import { SignInError } from "@/features/auth/sign-in-errors"
import { clearAuthCookies } from "@/libs/auth"

/**
 * admin の access token と refresh token の cookie を消し、サインイン画面に送る。refresh token の無効化（api の logout）はしない。
 * 外のサイトのリンクから開かれた（cross-site）ときは cookie を消さず、サインイン画面にセッション切れ（`?error=session_expired`）を出す
 */
export const GET = async (req: NextRequest) => {
  const url = new URL("/signin", req.url)
  /**
   * cross-site で cookie を消すと、リンクを踏ませるだけでログアウトさせられる
   */
  if (req.headers.get("sec-fetch-site") === "cross-site") {
    url.searchParams.set("error", "session_expired" satisfies SignInError)
  } else {
    /**
     * refresh token の無効化（api の logout）はしない。admin が押すログアウト（logoutAction）とは役割が違うため
     */
    await clearAuthCookies()
  }
  return NextResponse.redirect(url)
}
