import { NextRequest, NextResponse } from "next/server"

import { getUserAttemptsQueryStringSchema } from "@repo/api-schema"

import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * 学習履歴の続き（cursor）と、学習カレンダーで選んだ日（date）の提出した挑戦を、api から取って返す BFF。件数は api の既定（20 件）に任せる。
 * クエリが不正なら 400、api の失敗はその status（api に届かなければ 500）で返す
 */
export const GET = async (req: NextRequest) => {
  const parsed = getUserAttemptsQueryStringSchema.safeParse(Object.fromEntries(req.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: "Invalid query" }, { status: 400 })

  const { cursor, date } = parsed.data
  try {
    return NextResponse.json(await learningRecordApi.getAttempts({ cursor, date }))
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch attempts" },
      { status: error instanceof ApiClientError ? error.status : 500 },
    )
  }
}
