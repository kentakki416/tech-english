import {
  buildMissedQuestionHref,
  buildMissedQuestionRetryHref,
  buildReadingSpeedBars,
  describeShownMissedQuestions,
  describeWeakestTag,
  hasAnyReadingSpeed,
  type ReadingSpeedWeek,
} from "@/features/learning-record/detailed-analytics"

/**
 * 2026-09-21（月）から始まる週を、WPM の数だけ古い順に作る
 */
const buildWeeks = (wordsPerMinuteList: (number | null)[]): ReadingSpeedWeek[] => wordsPerMinuteList.map((wordsPerMinute, index) => {
  const start = new Date(Date.UTC(2026, 8, 21 + index * 7)).toISOString().slice(0, 10)
  const end = new Date(Date.UTC(2026, 8, 27 + index * 7)).toISOString().slice(0, 10)
  return { end, start, words_per_minute: wordsPerMinute }
})

describe("buildReadingSpeedBars", () => {
  describe("正常系", () => {
    it("一番速い週を 100% にし、最後の週を今週、4 週おきに週の始まりの日を添える", () => {
      const bars = buildReadingSpeedBars(buildWeeks([60, null, 90, null, 120, null, null, null, 100, null, null, 150]))

      expect(bars.map(bar => bar.heightPercent)).toEqual([40, 0, 60, 0, 80, 0, 0, 0, expect.closeTo(66.67, 2), 0, 0, 100])
      expect(bars.map(bar => bar.label)).toEqual(["9/21", null, null, null, "10/19", null, null, null, "11/16", null, null, "今週"])
      expect(bars.map(bar => bar.wordsPerMinute)).toEqual([60, null, 90, null, 120, null, null, null, 100, null, null, 150])
      expect(bars[0].description).toBe("9月21日（月）からの週 60 WPM")
      expect(bars[1].description).toBe("9月28日（月）からの週 記録なし")
      expect(bars[11].description).toBe("12月7日（月）からの週（今週） 150 WPM")
    })
  })

  describe("境界値", () => {
    it("記録のある週は、遅くても 4% の高さにする", () => {
      expect(buildReadingSpeedBars(buildWeeks([1, 100])).map(bar => bar.heightPercent)).toEqual([4, 100])
    })
  })

  describe("異常系", () => {
    it("どの週にも記録が無ければ高さは 0", () => {
      expect(buildReadingSpeedBars(buildWeeks([null, null])).map(bar => bar.heightPercent)).toEqual([0, 0])
    })
  })
})

describe("hasAnyReadingSpeed", () => {
  describe("正常系", () => {
    it("記録のある週が 1 つでもあれば true、無ければ false", () => {
      expect(hasAnyReadingSpeed(buildWeeks([null, 80]))).toBe(true)
      expect(hasAnyReadingSpeed(buildWeeks([null, null]))).toBe(false)
    })
  })
})

describe("describeWeakestTag", () => {
  const tagAccuracy = [
    { accuracy_percent: 80, correct_count: 4, question_count: 5, tag_id: 1, tag_name: "React" },
    { accuracy_percent: 50, correct_count: 2, question_count: 4, tag_id: 2, tag_name: "Kubernetes" },
  ]

  describe("正常系", () => {
    it("正答率が一番低いタグの名前を文にする", () => {
      expect(describeWeakestTag({ tag_accuracy: tagAccuracy, weakest_tag_id: 2 })).toBe("Kubernetes の英文の正答率が一番低いです。")
    })
  })

  describe("異常系", () => {
    it("一番低いタグが無い・一覧に無ければ null", () => {
      expect(describeWeakestTag({ tag_accuracy: tagAccuracy, weakest_tag_id: null })).toBeNull()
      expect(describeWeakestTag({ tag_accuracy: tagAccuracy, weakest_tag_id: 99 })).toBeNull()
    })
  })
})

describe("buildMissedQuestionHref", () => {
  describe("正常系", () => {
    it("挑戦の結果の頁の、その設問の位置を指す", () => {
      expect(buildMissedQuestionHref({ attempt_id: 31, question_id: 12 })).toBe("/attempts/31/result#question-12")
    })
  })
})

describe("buildMissedQuestionRetryHref", () => {
  describe("正常系", () => {
    it("公開中の問題は、その問題の頁を返す", () => {
      expect(buildMissedQuestionRetryHref({ is_passage_published: true, passage_id: 4 })).toBe("/passages/4")
    })
  })

  describe("異常系", () => {
    it("公開を終えた問題は、新しく挑戦できないので null を返す", () => {
      expect(buildMissedQuestionRetryHref({ is_passage_published: false, passage_id: 4 })).toBeNull()
    })
  })
})

describe("describeShownMissedQuestions", () => {
  describe("正常系", () => {
    it("一部だけ出しているときは、出している数を返す（全部の数は見出しの行に出す）", () => {
      expect(describeShownMissedQuestions({ shownCount: 10, totalCount: 12 })).toBe("新しい順に 10 問を出しています")
    })
  })

  describe("境界値", () => {
    it("全部を出していれば null", () => {
      expect(describeShownMissedQuestions({ shownCount: 10, totalCount: 10 })).toBeNull()
    })
  })
})
