import "server-only"

import {
  type GetTrialPassageResponse,
  getTrialPassageResponseSchema,
  type GradeTrialPassageRequest,
  type GradeTrialPassageResponse,
  gradeTrialPassageResponseSchema,
} from "@repo/api-schema"

import { apiClient, ApiClientError } from "@/libs/api-client"
import { publicApiClient } from "@/libs/public-api-client"

/**
 * 試せる問題は日本の日付で替わるので、日付が変わってから最大この秒数、前の日の問題が残る（api は前日の問題も採点する）
 */
const TRIAL_PASSAGE_REVALIDATE_SECONDS = 300

const TRIAL_PASSAGE_CACHE_TAG = "trial-passage"

export const trialApi = {
  /**
   * 今日ログインせずに試せる問題を token を付けずに api から取得し、Next のデータキャッシュに置く。試せる問題が無ければ（api の 404）null を返す
   */
  getPassage: async (): Promise<GetTrialPassageResponse | null> => {
    try {
      return getTrialPassageResponseSchema.parse(
        await publicApiClient.get<unknown>("/api/trial/passage", {
          revalidate: TRIAL_PASSAGE_REVALIDATE_SECONDS,
          tags: [TRIAL_PASSAGE_CACHE_TAG],
        }),
      )
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) return null
      throw error
    }
  },
  /**
   * 試した問題（passageId）の回答（input）を api で採点し、設問ごとの結果を返す。回答は保存されない。
   * 今日か前日に試せる問題でなければ api が 404 を返し、ApiClientError を投げる
   */
  grade: async (passageId: number, input: GradeTrialPassageRequest): Promise<GradeTrialPassageResponse> =>
    gradeTrialPassageResponseSchema.parse(await apiClient.post<unknown>(`/api/trial/passage/${passageId}/grade`, input)),
}
