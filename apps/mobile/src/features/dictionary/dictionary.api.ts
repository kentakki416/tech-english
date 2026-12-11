import { isAxiosError } from "axios"

import { type LookupDictionaryResponse, lookupDictionaryResponseSchema } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const dictionaryApi = {
  /**
   * 英単語を英和辞書で引き、見つかった見出し語と和訳を返す。辞書に無い（API の 404）ときと、
   * api が単語として受け付けない形（400）のときは null を返す
   */
  lookup: async (word: string): Promise<LookupDictionaryResponse | null> => {
    try {
      const result = await apiClient.get("/api/dictionary", { params: { word } })
      return lookupDictionaryResponseSchema.parse(result.data)
    } catch (error) {
      /**
       * 400（api が単語として受け付けない形）も利用者にとっては辞書に無いのと同じなので null にする
       */
      if (isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 400)) return null
      throw error
    }
  },
}
