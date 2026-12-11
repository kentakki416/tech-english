import "server-only"

import { type LookupDictionaryResponse, lookupDictionaryResponseSchema } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const dictionaryApi = {
  /**
   * 英単語を api の英和辞書で引き、見つかった見出し語と日本語の意味を返す。見つからなければ api が 404 を返し、ApiClientError を投げる
   */
  lookup: async (word: string): Promise<LookupDictionaryResponse> => {
    const raw = await apiClient.get<unknown>(`/api/dictionary?${new URLSearchParams({ word })}`)
    return lookupDictionaryResponseSchema.parse(raw)
  },
}
