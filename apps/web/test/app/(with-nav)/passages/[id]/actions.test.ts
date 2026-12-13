import { startAttemptAction } from "@/app/(with-nav)/passages/[id]/actions"
import { ApiClientError } from "@/libs/api-client"

const { redirect, revalidatePath, start } = vi.hoisted(() => ({ redirect: vi.fn(), revalidatePath: vi.fn(), start: vi.fn() }))

vi.mock("@/features/attempt/attempt.api", () => ({ attemptApi: { start } }))
vi.mock("next/cache", () => ({ revalidatePath }))
vi.mock("next/navigation", () => ({ redirect }))

const LIMIT_DETAIL = {
  code: "daily_new_passage_limit",
  message: "The daily limit of new passages for the free plan has been reached",
  meta: { limit: 2, remaining: 0, resets_at: "2026-12-12T15:00:00.000Z" },
  path: [],
}

const START_FAILED = { message: "開始できませんでした。時間をおいて再度お試しください。" }

describe("startAttemptAction", () => {
  afterEach(() => {
    redirect.mockReset()
    revalidatePath.mockReset()
    start.mockReset()
  })

  describe("正常系", () => {
    it("始められたら、その挑戦の解答画面へ移す", async () => {
      start.mockResolvedValue({ id: 31 })

      await startAttemptAction(7, {}, new FormData())

      expect(redirect).toHaveBeenCalledWith("/attempts/31")
    })

    it("Free の 1 日の上限に当たったら、移らずに上限の詳しい値を返す", async () => {
      start.mockRejectedValue(new ApiClientError(403, { details: [LIMIT_DETAIL], error: "Daily new passage limit reached", status_code: 403 }))

      expect(await startAttemptAction(7, {}, new FormData())).toEqual({ limitDetail: LIMIT_DETAIL })
      expect(redirect).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("上限ではない 403 は、失敗の文を返す", async () => {
      start.mockRejectedValue(new ApiClientError(403, { error: "Forbidden", status_code: 403 }))

      expect(await startAttemptAction(7, {}, new FormData())).toEqual(START_FAILED)
    })

    it("上限と同じ本文でも 403 でなければ、失敗の文を返す", async () => {
      start.mockRejectedValue(new ApiClientError(500, { details: [LIMIT_DETAIL], error: "Internal Server Error", status_code: 500 }))

      expect(await startAttemptAction(7, {}, new FormData())).toEqual(START_FAILED)
    })

    it("応答が上限までに届かなかったときは、失敗の文を返す", async () => {
      start.mockRejectedValue(new DOMException("API timeout: POST /api/passage/7/attempt (15000ms)", "TimeoutError"))

      expect(await startAttemptAction(7, {}, new FormData())).toEqual(START_FAILED)
    })
  })
})
