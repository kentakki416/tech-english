import type { GetUserStatsResponse } from "@repo/api-schema"

import { resolveProgressVisibility } from "@/features/learning-record/progress-visibility"

/**
 * 学習したことがあるかと読解の提出の数だけを持つ統計
 */
const buildStats = (hasStudyRecord: boolean, attemptCount: number): Pick<GetUserStatsResponse, "has_study_record" | "totals"> => ({
  has_study_record: hasStudyRecord,
  totals: { accuracy_percent: null, attempt_count: attemptCount, correct_count: 0, passage_count: attemptCount, question_count: 0, study_seconds: 0 },
})

describe("resolveProgressVisibility", () => {
  describe("正常系", () => {
    it("何も学んでいなければ初めての人で、読解の記録も無い", () => {
      expect(resolveProgressVisibility(buildStats(false, 0))).toEqual({ hasReadingRecord: false, isFirstTime: true })
    })

    it("単語帳か文法だけ学んだ人は初めての人ではなく、読解の記録は無い", () => {
      expect(resolveProgressVisibility(buildStats(true, 0))).toEqual({ hasReadingRecord: false, isFirstTime: false })
    })

    it("読解を提出した人は初めての人ではなく、読解の記録がある", () => {
      expect(resolveProgressVisibility(buildStats(true, 2))).toEqual({ hasReadingRecord: true, isFirstTime: false })
    })
  })
})
