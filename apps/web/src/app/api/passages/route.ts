import { NextRequest, NextResponse } from "next/server"

import { parsePassageSearchParams } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * 読解の一覧の続き（cursor より後）を、画面の URL と同じ絞り込みと並べ替えで api から取って返す BFF。条件は parsePassageSearchParams で解釈し、
 * cursor は api がそのまま検証する（違う並べ替えの cursor は 400）。api の失敗はその status で返し、それ以外の失敗（api に届かないなど）は投げ直す
 */
export const GET = async (req: NextRequest) => {
  const condition = parsePassageSearchParams(req.nextUrl.searchParams)
  const cursor = req.nextUrl.searchParams.get("cursor") ?? undefined

  try {
    return NextResponse.json(await passageApi.getList({ ...condition, cursor }))
  } catch (error) {
    if (error instanceof ApiClientError) {
      return NextResponse.json({ error: "Failed to fetch passages" }, { status: error.status })
    }
    throw error
  }
}
