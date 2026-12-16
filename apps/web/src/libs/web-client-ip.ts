import "server-only"

import { headers } from "next/headers"

import { WEB_CLIENT_IP_HEADER, WEB_CLIENT_IP_SECRET_HEADER } from "@repo/api-schema"

import { env } from "@/env"

/**
 * Vercel が利用者の接続元の IP を入れる header。利用者が送った値は Vercel が上書きするので偽れない。
 * x-forwarded-for と違い、Vercel の前に別のプロキシを置いても書き換わらない
 */
const VERCEL_CLIENT_IP_HEADER = "x-vercel-forwarded-for"

/**
 * api に利用者の IP を渡す header（利用者の IP と、api と共有する秘密）を作る。秘密が無いとき・`x-vercel-forwarded-for` が無いとき・
 * 1 つの IP でなく一覧のときは空のオブジェクトを返す。今のリクエストの header を読むので、リクエストの中（Server Component・
 * Server Action・Route Handler）で呼ぶ
 */
export const buildWebClientIpHeaders = async (): Promise<Record<string, string>> => {
  if (env.WEB_CLIENT_IP_SECRET === undefined) return {}
  const clientIp = (await headers()).get(VERCEL_CLIENT_IP_HEADER)?.trim()
  /**
   * Vercel は上書きして 1 つの IP にする。一覧のときは先頭が利用者の書ける側なので、どれも信じずに渡さない
   */
  if (!clientIp || clientIp.includes(",")) return {}
  return { [WEB_CLIENT_IP_HEADER]: clientIp, [WEB_CLIENT_IP_SECRET_HEADER]: env.WEB_CLIENT_IP_SECRET }
}
