import { NextRequest, NextResponse } from "next/server"

import { clearAuthCookies } from "@/libs/auth"

/**
 * access token と refresh token の cookie を消して、ログイン画面へ移す
 */
export const GET = async (req: NextRequest) => {
  await clearAuthCookies()
  return NextResponse.redirect(new URL("/sign-in", req.url))
}
