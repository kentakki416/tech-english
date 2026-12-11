import "server-only"

import { cookies } from "next/headers"

import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_OPTIONS,
} from "./auth-cookies"

/**
 * access token と refresh token を admin の cookie に書く。Server Component の中では cookie を書けないので、Server Action と Route Handler の中でだけ動く
 */
export const setAuthCookies = async (accessToken: string, refreshToken: string) => {
  const store = await cookies()
  store.set(ACCESS_TOKEN_COOKIE, accessToken, ACCESS_TOKEN_COOKIE_OPTIONS)
  store.set(REFRESH_TOKEN_COOKIE, refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS)
}

/**
 * admin の access token と refresh token の cookie を消す。setAuthCookies と同じく、Server Action と Route Handler の中でだけ動く
 */
export const clearAuthCookies = async () => {
  const store = await cookies()
  store.delete(ACCESS_TOKEN_COOKIE)
  store.delete(REFRESH_TOKEN_COOKIE)
}

/**
 * cookie にある admin の access token を返す。無ければ null
 */
export const getAccessToken = async (): Promise<string | null> => {
  const store = await cookies()
  return store.get(ACCESS_TOKEN_COOKIE)?.value ?? null
}

/**
 * cookie にある admin の refresh token を返す。無ければ null
 */
export const getRefreshToken = async (): Promise<string | null> => {
  const store = await cookies()
  return store.get(REFRESH_TOKEN_COOKIE)?.value ?? null
}
