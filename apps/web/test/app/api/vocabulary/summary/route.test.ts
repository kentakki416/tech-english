import type { GetVocabularySummaryResponse } from "@repo/api-schema"

import { GET } from "@/app/api/vocabulary/summary/route"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { ApiClientError } from "@/libs/api-client"

vi.mock("@/features/vocabulary/vocabulary.api", () => ({ vocabularyApi: { getSummary: vi.fn() } }))

const getSummary = vi.mocked(vocabularyApi.getSummary)

const SUMMARY: GetVocabularySummaryResponse = {
  blocking_limits: { vocabulary_cards: null, vocabulary_daily_reviews: null },
  due_count: 0,
  learning_count: 199,
  mastered_count: 31,
  new_count: 40,
  new_words_resume_tomorrow: false,
  next_due_date: "2026-12-23",
  today_new_count: 1,
  today_review_count: 0,
  usage: { vocabulary_cards: { limit: 200, remaining: 1, used: 199 }, vocabulary_daily_reviews: { limit: 20, remaining: 19, used: 1 } },
}

describe("GET /api/vocabulary/summary", () => {
  afterEach(() => {
    getSummary.mockReset()
  })

  describe("正常系", () => {
    it("api の summary をそのまま返す", async () => {
      getSummary.mockResolvedValue(SUMMARY)

      const res = await GET()

      expect(res.status).toBe(200)
      expect(await res.json()).toEqual(SUMMARY)
    })
  })

  describe("異常系", () => {
    it("api の失敗はその status で返す", async () => {
      getSummary.mockRejectedValue(new ApiClientError(401))

      const res = await GET()

      expect(res.status).toBe(401)
    })

    it("api に届かなければ 500", async () => {
      getSummary.mockRejectedValue(new TypeError("fetch failed"))

      const res = await GET()

      expect(res.status).toBe(500)
    })
  })
})
