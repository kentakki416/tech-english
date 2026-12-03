import "server-only"

import { cache } from "react"

import type { GetUserStatsResponse } from "@repo/api-schema"

import { learningRecordApi } from "./learning-record.api"

export const getUserStats = cache(async (): Promise<GetUserStatsResponse> => learningRecordApi.getStats())
