import { buildDailyLimitReaction, findStartAttemptLimitDetail } from "@/features/plan/daily-limit-guidance"

const LIMIT_DETAIL = {
  code: "daily_new_passage_limit",
  message: "The daily limit of new passages for the free plan has been reached",
  meta: { limit: 2, remaining: 0, resets_at: "2026-12-12T15:00:00.000Z" },
  path: [],
}

describe("findStartAttemptLimitDetail", () => {
  describe("正常系", () => {
    it("1 日の上限の 403 の本文から、details[0] を取り出す", () => {
      const body = { details: [LIMIT_DETAIL], error: "Daily new passage limit reached", status_code: 403 }

      expect(findStartAttemptLimitDetail(body)).toEqual(LIMIT_DETAIL)
    })
  })

  describe("異常系", () => {
    it("details の無い 403（上限ではない理由）は null を返す", () => {
      expect(findStartAttemptLimitDetail({ error: "Forbidden", status_code: 403 })).toBeNull()
    })

    it("details[0] の code がほかの理由なら null を返す", () => {
      const body = { details: [{ ...LIMIT_DETAIL, code: "vocabulary_card_limit" }], error: "Forbidden", status_code: 403 }

      expect(findStartAttemptLimitDetail(body)).toBeNull()
    })

    it("meta が欠けていれば null を返す（案内の数を出せないため）", () => {
      const body = { details: [{ ...LIMIT_DETAIL, meta: undefined }], error: "Forbidden", status_code: 403 }

      expect(findStartAttemptLimitDetail(body)).toBeNull()
    })

    it("JSON でない本文（読めなかった undefined）は null を返す", () => {
      expect(findStartAttemptLimitDetail(undefined)).toBeNull()
    })
  })
})

describe("buildDailyLimitReaction", () => {
  describe("正常系", () => {
    it("上限の数で見出しとひとことを作り、ルミは励ます", () => {
      expect(buildDailyLimitReaction(2)).toEqual({
        alt: "うなずいて手を握り、励ますルミ",
        heading: "今日の新しい問題は 2 問まで",
        message: "明日また 2 問解けます。それまでは、解いた問題と単語帳で復習しましょう",
        motion: "encourage",
      })
    })
  })
})
