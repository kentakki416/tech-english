import "server-only"

import {
  type GetAttemptAudioResponse,
  getAttemptAudioResponseSchema,
  type GetAttemptResponse,
  getAttemptResponseSchema,
  type GetInProgressAttemptsResponse,
  getInProgressAttemptsResponseSchema,
  type StartAttemptResponse,
  startAttemptResponseSchema,
  type SubmitAttemptRequest,
  type SubmitAttemptResponse,
  submitAttemptResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const attemptApi = {
  /**
   * 挑戦（id）の問題の読み上げの音声を api から取得する。準備中・失敗のときは status だけを返す。
   * 他人の挑戦・存在しない ID は api が 404 を返し、ApiClientError を投げる
   */
  getAudio: async (id: number): Promise<GetAttemptAudioResponse> => {
    const raw = await apiClient.get<unknown>(`/api/attempt/${id}/audio`)
    return getAttemptAudioResponseSchema.parse(raw)
  },
  /**
   * 挑戦（id）を api から取得する。status（解答中・提出済み・期限切れ）で形が変わる。他人の挑戦・存在しない ID は api が 404 を返し、ApiClientError を投げる
   */
  getDetail: async (id: number): Promise<GetAttemptResponse> => {
    const raw = await apiClient.get<unknown>(`/api/attempt/${id}`)
    return getAttemptResponseSchema.parse(raw)
  },
  /**
   * 自分の期限内の挑戦中の一覧を、先に期限が切れる順に api から取得する
   */
  getInProgressList: async (): Promise<GetInProgressAttemptsResponse> => {
    const raw = await apiClient.get<unknown>("/api/attempt/in-progress")
    return getInProgressAttemptsResponseSchema.parse(raw)
  },
  /**
   * 問題（passageId）の挑戦を api で始め、その挑戦を返す。期限内の挑戦中があれば、api は新しく作らずにそれを返す
   */
  start: async (passageId: number): Promise<StartAttemptResponse> => {
    const raw = await apiClient.post<unknown>(`/api/passage/${passageId}/attempt`, {})
    return startAttemptResponseSchema.parse(raw)
  },
  /**
   * 挑戦（id）の答え（input）を api に提出し、採点の結果を返す。提出済みなら api は保存済みの結果を返す（冪等）。期限切れは api が 409 を返し、ApiClientError を投げる
   */
  submit: async (id: number, input: SubmitAttemptRequest): Promise<SubmitAttemptResponse> => {
    const raw = await apiClient.post<unknown>(`/api/attempt/${id}/submit`, input)
    return submitAttemptResponseSchema.parse(raw)
  },
}
