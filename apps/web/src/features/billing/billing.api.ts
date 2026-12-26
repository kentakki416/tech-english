import "server-only"

import {
  type CreateCheckoutSessionRequest,
  type CreateCheckoutSessionResponse,
  createCheckoutSessionResponseSchema,
  type CreatePortalSessionResponse,
  createPortalSessionResponseSchema,
  type GetCheckoutSessionResponse,
  getCheckoutSessionResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const billingApi = {
  /**
   * 月額か年額の申し込み（Stripe Checkout）を api で始め、Checkout の URL と、年額の無料体験を付けたか・その終わりを返す
   */
  createCheckoutSession: async (body: CreateCheckoutSessionRequest): Promise<CreateCheckoutSessionResponse> => {
    const raw = await apiClient.post<unknown>("/api/billing/checkout-session", body)
    return createCheckoutSessionResponseSchema.parse(raw)
  },
  /**
   * 支払いの管理（Stripe Customer Portal）を api で開き、その画面の URL を返す
   */
  createPortalSession: async (): Promise<CreatePortalSessionResponse> => {
    const raw = await apiClient.post<unknown>("/api/billing/portal-session", {})
    return createPortalSessionResponseSchema.parse(raw)
  },
  /**
   * 自分の完了した申し込み（Checkout Session の ID）でできた購読と、次の請求の金額を api から取得する
   */
  getCheckoutSession: async (sessionId: string): Promise<GetCheckoutSessionResponse> => {
    const raw = await apiClient.get<unknown>(`/api/billing/checkout-session/${encodeURIComponent(sessionId)}`)
    return getCheckoutSessionResponseSchema.parse(raw)
  },
}
