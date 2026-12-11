import "server-only"

import { cache } from "react"

import type { GetUserStatsResponse } from "@repo/api-schema"

import { learningRecordApi } from "./learning-record.api"

/**
 * 自分の学習の統計（目標・XP の累計など）を api から取得する。React の cache で包み、同じリクエストの中で何度呼んでも api には 1 回だけ取りに行く
 */
export const getUserStats = cache(async (): Promise<GetUserStatsResponse> => learningRecordApi.getStats())
