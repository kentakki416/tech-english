import "server-only"

import { cache } from "react"

import type { GetUserPlanResponse } from "@repo/api-schema"

import { planApi } from "./plan.api"

/**
 * 自分の今のプランとできることを api から取得する。React の cache で包み、同じリクエストの中で何度呼んでも api には 1 回だけ取りに行く
 */
export const getUserPlan = cache(async (): Promise<GetUserPlanResponse> => planApi.get())
