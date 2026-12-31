import { NextRequest, NextResponse } from "next/server"

import { getUserHistoryQueryStringSchema } from "@repo/api-schema"

import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * 学習履歴の続き（before より前の日）か、date の日の学習履歴を、api から取って返す BFF。日数は api の既定に任せる。
 * クエリが不正なら 400、api の失敗はその status（api に届かなければ 500）で返す
 */
export const GET = async (req: NextRequest) => {
  const parsed = getUserHistoryQueryStringSchema.safeParse(Object.fromEntries(req.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: "Invalid query" }, { status: 400 })

  const { before, date } = parsed.data
  try {
    return NextResponse.json(await learningRecordApi.getHistory({ before, date }))
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch history" },
      { status: error instanceof ApiClientError ? error.status : 500 },
    )
  }
}
