import { NextRequest, NextResponse } from "next/server"

import { createEventRequestSchema } from "@repo/api-schema"

import { eventApi } from "@/features/event/event.api"

/**
 * ブラウザから受け取った分析イベントを api に送り、api が受け付けた数（accepted）を返す。本文が不正なときと api が失敗したときは 204 を返す
 */
export const POST = async (req: NextRequest) => {
  const parsed = createEventRequestSchema.safeParse(await req.json().catch(() => null))
  // 分析のイベントはブラウザに送り直させる意味が無く、エラーを返すと sendBeacon のログが汚れるだけなので、失敗しても 204 を返す
  if (!parsed.success) {
    return new NextResponse(null, { status: 204 })
  }

  try {
    const { accepted } = await eventApi.create(parsed.data)
    return NextResponse.json({ accepted })
  } catch {
    // ログインしていないと api は 401 を返すが、ログインしていない人の行動は記録しないので、ほかの失敗と同じく 204 を返す
    return new NextResponse(null, { status: 204 })
  }
}
