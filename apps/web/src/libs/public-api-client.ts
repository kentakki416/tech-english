import "server-only"

import { env } from "@/env"

import { ApiClientError } from "./api-client"
import { resolveDevApiDelayMs, waitForDevApiDelay } from "./dev-api-delay"

const DEV_API_DELAY_MS = resolveDevApiDelayMs(env.NODE_ENV, env.DEV_API_DELAY_MS)

type PublicGetOptions = {
  revalidate: number
  tags: string[]
}

/**
 * token を付けない取得。誰が見ても同じ中身（文法の解説）だけに使い、Next のデータキャッシュに置く。
 * ログインしている人の情報を返す API には使わない（token を付けないので取れず、付けるとキャッシュが人をまたいで共有される）
 */
export const publicApiClient = {
  get: async <T>(path: string, options: PublicGetOptions): Promise<T> => {
    await waitForDevApiDelay(DEV_API_DELAY_MS)
    const res = await fetch(`${env.API_URL}${path}`, {
      headers: { Accept: "application/json" },
      method: "GET",
      next: { revalidate: options.revalidate, tags: options.tags },
    })
    if (!res.ok) throw new ApiClientError(res.status, await res.json().catch(() => undefined))
    return (await res.json()) as T
  },
}
