import { NextRequest, NextResponse } from "next/server"

import { authDevLoginResponseSchema } from "@repo/api-schema"

import { env } from "@/env"
import { ApiClientError, fetchApiJsonWithTimeout } from "@/libs/api-client"
import { setAuthCookies } from "@/libs/auth"
import { REDIRECT_PARAM, resolveSafeRedirectPath } from "@/libs/sign-in-redirect"

/**
 * packages/db/drizzle/seed.ts の dev ユーザーと一致させる
 */
const DEV_USERS: Record<string, string> = {
  alice: "alice@dev.local",
  bob: "bob@dev.local",
}

/**
 * 開発用に、`?as=alice` のように渡した DEV_USERS のキーのユーザーで api の dev-login を呼び、access token と refresh token を cookie に保存して、
 * `redirect` のクエリ（同じオリジンのパスだけ。無ければ /）へ移す。production では 404 を返す
 */
export const GET = async (req: NextRequest) => {
  // production では proxy が公開のパスに含めず、api にも dev-login が無いが、どちらかの設定を誤っても開かないように、ここでも 404 を返す
  if (env.NODE_ENV === "production") {
    return new NextResponse("Not Found", { status: 404 })
  }

  const devUserName = req.nextUrl.searchParams.get("as")
  // `?as=toString` のような Object.prototype のプロパティの名前で、メールアドレスでない値を api に送らないよう、in ではなく Object.hasOwn で確かめる
  if (!devUserName || !Object.hasOwn(DEV_USERS, devUserName)) {
    const usage = `Usage: /api/dev/login?as=${Object.keys(DEV_USERS).join("|")}`
    return new NextResponse(usage, { status: 400 })
  }

  const email = DEV_USERS[devUserName]

  let responseBody: unknown
  try {
    responseBody = await fetchApiJsonWithTimeout("/api/auth/dev-login", {
      body: JSON.stringify({ email }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    })
  } catch (error) {
    if (error instanceof ApiClientError) {
      const message = `dev-login failed (status=${error.status}). Did you run \`pnpm --filter api db:seed\`?`
      return new NextResponse(message, { status: 500 })
    }
    return new NextResponse(`dev-login failed (${String(error)}). Is the api running?`, { status: 504 })
  }

  const tokens = authDevLoginResponseSchema.parse(responseBody)
  await setAuthCookies(tokens.access_token, tokens.refresh_token)

  return NextResponse.redirect(new URL(resolveSafeRedirectPath(req.nextUrl.searchParams.get(REDIRECT_PARAM)) ?? "/", req.url))
}
