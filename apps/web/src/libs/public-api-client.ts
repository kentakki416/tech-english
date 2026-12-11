import "server-only"

import { fetchApiJsonWithTimeout } from "./api-client"

type PublicGetOptions = {
  revalidate: number
  tags: string[]
}

/**
 * token を付けない取得。誰が見ても同じ中身（文法の解説）だけに使い、Next のデータキャッシュに置く。
 * ログインしている人の情報を返す API には使わない（token を付けないので取れず、付けるとキャッシュが人をまたいで共有される）
 */
export const publicApiClient = {
  /**
   * path を token を付けずに GET し、応答の JSON を返す。options の revalidate（秒）と tags で Next のデータキャッシュに置く
   */
  get: async <T>(path: string, options: PublicGetOptions): Promise<T> =>
    fetchApiJsonWithTimeout<T>(path, {
      headers: { Accept: "application/json" },
      method: "GET",
      next: { revalidate: options.revalidate, tags: options.tags },
    }),
}
