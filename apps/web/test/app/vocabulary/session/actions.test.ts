import { reviewVocabularyCardAction } from "@/app/vocabulary/session/actions"
import { ApiClientError } from "@/libs/api-client"

const { review } = vi.hoisted(() => ({ review: vi.fn() }))

vi.mock("@/features/vocabulary/vocabulary.api", () => ({ vocabularyApi: { review } }))

const INPUT = { active_seconds: 8, client_review_id: "7f1c1f9e-3c1f-4b8a-9d55-0a4c1d2e3f40", grade: "remembered" as const, lemma: "opt out of" }

const DAILY_REVIEW_LIMIT_DETAIL = {
  code: "vocabulary_daily_review_limit",
  message: "The daily vocabulary review limit for the free plan has been reached",
  meta: { limit: 20, resets_at: "2026-10-15T15:00:00.000Z" },
  path: [],
}

describe("reviewVocabularyCardAction", () => {
  afterEach(() => {
    review.mockReset()
  })

  describe("正常系", () => {
    it("保存できたら、答えた後の段階・次に出す日・報酬を返す", async () => {
      const rewards = { path: { completed_tiles: [] }, streak: { current: 1, earned_rescue: false, is_first_of_day: true, milestone: null, rescued_dates: [] }, xp: { breakdown: [], earned: 1 } }
      review.mockResolvedValue({ due_date: "2026-10-18", lemma: "opt out of", rewards, stage: 1 })

      expect(await reviewVocabularyCardAction(INPUT)).toEqual({ dueDate: "2026-10-18", rewards, stage: 1, status: "saved" })
    })
  })

  describe("異常系", () => {
    it("Free の単語帳の上限の 403 なら、上限の details[0] を limit_reached で返す", async () => {
      review.mockRejectedValue(new ApiClientError(403, { details: [DAILY_REVIEW_LIMIT_DETAIL], error: "Vocabulary limit reached", status_code: 403 }))

      expect(await reviewVocabularyCardAction(INPUT)).toEqual({ limitDetail: DAILY_REVIEW_LIMIT_DETAIL, status: "limit_reached" })
    })

    it.each([
      ["上限でない 403", new ApiClientError(403, { error: "Forbidden", status_code: 403 })],
      ["5xx", new ApiClientError(500)],
      ["通信の失敗", new TypeError("fetch failed")],
    ])("%s なら failed", async (_label, error) => {
      review.mockRejectedValue(error)

      expect(await reviewVocabularyCardAction(INPUT)).toEqual({ status: "failed" })
    })
  })
})
