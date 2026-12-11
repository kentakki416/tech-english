import { NextRequest, NextResponse } from "next/server"

import { createEventRequestSchema } from "@repo/api-schema"

import { eventApi } from "@/features/event/event.api"

/**
 * ブラウザから分析イベントを受け取り、api へ中継する BFF。受け付けた数（accepted）を返し、本文が不正なときと api が失敗したときは 204 を返す
 */
export const POST = async (req: NextRequest) => {
  const parsed = createEventRequestSchema.safeParse(await req.json().catch(() => null))
  /**
   * 失敗しても 204 を返す。分析イベントの送信の失敗をブラウザに再送させる意味がなく、エラーを返すと sendBeacon のログが汚れるだけのため。
   * 未ログインで api が返す 401 も 204 に丸める（匿名の利用者は追跡しない方針なので想定内）
   */
  if (!parsed.success) {
    return new NextResponse(null, { status: 204 })
  }

  try {
    const { accepted } = await eventApi.create(parsed.data)
    return NextResponse.json({ accepted })
  } catch {
    return new NextResponse(null, { status: 204 })
  }
}
