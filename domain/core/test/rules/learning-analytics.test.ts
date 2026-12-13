import {
  buildDetailedAnalyticsSample,
  findLowestAccuracy,
  findWeakestTag,
  listTagAccuracy,
  summarizeWeeklyReadingSpeed,
} from "../../src/rules/learning-analytics"
import { listRecentWeeks } from "../../src/rules/learning-record"

/**
 * name のタグの、正答数 correctCount・設問数 questionCount の数を作る。id は name の文字数
 */
const buildTagCount = (name: string, correctCount: number, questionCount: number) => ({
  correctCount,
  questionCount,
  tag: { id: name.length, name },
})

describe("findLowestAccuracy", () => {
  describe("正常系", () => {
    it("設問のある項目のうち、丸める前の比が一番低い項目を返す", () => {
      /**
       * 2/3（67%）と 67/100（67%）は丸めると同じだが、比では 2/3 の方が低い
       */
      const items = [
        { correctCount: 67, key: "a", questionCount: 100 },
        { correctCount: 2, key: "b", questionCount: 3 },
        { correctCount: 9, key: "c", questionCount: 10 },
      ]

      expect(findLowestAccuracy(items)?.key).toBe("b")
    })

    it("一番低い比の項目が複数あれば、items の順で先のものを返す", () => {
      const items = [
        { correctCount: 3, key: "a", questionCount: 4 },
        { correctCount: 1, key: "b", questionCount: 2 },
        { correctCount: 2, key: "c", questionCount: 4 },
      ]

      expect(findLowestAccuracy(items)?.key).toBe("b")
    })

    it("設問の無い項目は比べない", () => {
      const items = [
        { correctCount: 0, key: "a", questionCount: 0 },
        { correctCount: 1, key: "b", questionCount: 2 },
        { correctCount: 2, key: "c", questionCount: 2 },
      ]

      expect(findLowestAccuracy(items)?.key).toBe("b")
    })
  })

  describe("異常系", () => {
    it("設問のある項目が 1 つだけなら null", () => {
      expect(findLowestAccuracy([{ correctCount: 0, questionCount: 0 }, { correctCount: 1, questionCount: 3 }])).toBeNull()
    })

    it("設問のある項目がすべて同率（すべて 100% を含む）なら null", () => {
      expect(findLowestAccuracy([{ correctCount: 1, questionCount: 2 }, { correctCount: 2, questionCount: 4 }])).toBeNull()
      expect(findLowestAccuracy([{ correctCount: 3, questionCount: 3 }, { correctCount: 5, questionCount: 5 }])).toBeNull()
    })

    it("空なら null", () => {
      expect(findLowestAccuracy([])).toBeNull()
    })
  })
})

describe("findWeakestTag", () => {
  describe("正常系", () => {
    it("設問が 5 問以上のタグだけで比べ、正答率が一番低いタグを返す（4 問のタグはもっと低くても名指さない）", () => {
      const items = [
        buildTagCount("React", 8, 10),
        buildTagCount("Docker", 3, 5),
        buildTagCount("Vue", 0, 4),
      ]

      expect(findWeakestTag(items)?.tag.name).toBe("Docker")
    })
  })

  describe("異常系", () => {
    it("設問が 5 問以上のタグが 1 つだけなら null", () => {
      expect(findWeakestTag([buildTagCount("React", 8, 10), buildTagCount("Vue", 0, 4)])).toBeNull()
    })

    it("どのタグも設問が 5 問未満なら null", () => {
      expect(findWeakestTag([buildTagCount("React", 1, 4), buildTagCount("Vue", 0, 3)])).toBeNull()
    })
  })
})

describe("listTagAccuracy", () => {
  describe("正常系", () => {
    it("設問の多い順に並べ、同じ数ならタグの名前（大文字・小文字を区別しない）の順にし、正答率を足す", () => {
      const counts = [
        buildTagCount("docker", 1, 3),
        buildTagCount("React", 5, 8),
        buildTagCount("Go", 2, 3),
      ]

      expect(listTagAccuracy(counts, 10)).toEqual([
        { accuracyPercent: 63, correctCount: 5, questionCount: 8, tag: { id: 5, name: "React" } },
        { accuracyPercent: 33, correctCount: 1, questionCount: 3, tag: { id: 6, name: "docker" } },
        { accuracyPercent: 67, correctCount: 2, questionCount: 3, tag: { id: 2, name: "Go" } },
      ])
    })

    it("並べた先頭の limit 個だけを返す（limit ちょうどの数なら全部）", () => {
      const counts = [buildTagCount("Go", 1, 1), buildTagCount("Rust", 1, 3), buildTagCount("React", 1, 2)]

      expect(listTagAccuracy(counts, 2).map((item) => item.tag.name)).toEqual(["Rust", "React"])
      expect(listTagAccuracy(counts, 3)).toHaveLength(3)
    })

    it("渡した配列の並びを変えない", () => {
      const counts = [buildTagCount("Go", 1, 1), buildTagCount("Rust", 1, 3)]

      listTagAccuracy(counts, 10)

      expect(counts.map((count) => count.tag.name)).toEqual(["Go", "Rust"])
    })
  })

  describe("異常系", () => {
    it("タグが無ければ空", () => {
      expect(listTagAccuracy([], 8)).toEqual([])
    })
  })
})

describe("summarizeWeeklyReadingSpeed", () => {
  const weeks = [
    { end: "2026-10-04", start: "2026-09-28" },
    { end: "2026-10-11", start: "2026-10-05" },
  ]

  /**
   * 全部の設問に答えた初めての提出
   */
  const buildAttempt = (overrides: { elapsedSeconds: number; studyDate: string; unansweredQuestionCount?: number; wordCount: number }) => ({
    unansweredQuestionCount: 0,
    ...overrides,
  })

  describe("正常系", () => {
    it("週の始まりと終わりの日を含めて、週ごとに語数と秒数を合わせてから WPM にする", () => {
      const attempts = [
        buildAttempt({ elapsedSeconds: 120, studyDate: "2026-09-28", wordCount: 200 }),
        buildAttempt({ elapsedSeconds: 180, studyDate: "2026-10-04", wordCount: 250 }),
        buildAttempt({ elapsedSeconds: 200, studyDate: "2026-10-05", wordCount: 300 }),
      ]

      expect(summarizeWeeklyReadingSpeed({ attempts, weeks })).toEqual([
        /**
         * (200 + 250) × 60 ÷ (120 + 180) = 90（提出ごとの WPM の平均 100 と 83 の 92 ではない）
         */
        { ...weeks[0], wordsPerMinute: 90 },
        { ...weeks[1], wordsPerMinute: 90 },
      ])
    })

    it("提出の無い週は null", () => {
      const attempts = [buildAttempt({ elapsedSeconds: 60, studyDate: "2026-10-11", wordCount: 100 })]

      expect(summarizeWeeklyReadingSpeed({ attempts, weeks })).toEqual([
        { ...weeks[0], wordsPerMinute: null },
        { ...weeks[1], wordsPerMinute: 100 },
      ])
    })

    it("ちょうど 1000 WPM の提出は入れる", () => {
      const attempts = [buildAttempt({ elapsedSeconds: 30, studyDate: "2026-10-05", wordCount: 500 })]

      expect(summarizeWeeklyReadingSpeed({ attempts, weeks })[1].wordsPerMinute).toBe(1000)
    })
  })

  describe("異常系", () => {
    it("設問に答えずに数秒で提出した挑戦は、週の速さに入れない", () => {
      const attempts = [
        buildAttempt({ elapsedSeconds: 120, studyDate: "2026-10-05", wordCount: 200 }),
        /**
         * 4 問中 3 問を答えずに 5 秒で提出（260 × 60 ÷ 5 = 3120 WPM）
         */
        buildAttempt({ elapsedSeconds: 5, studyDate: "2026-10-06", unansweredQuestionCount: 3, wordCount: 260 }),
      ]

      expect(summarizeWeeklyReadingSpeed({ attempts, weeks })[1].wordsPerMinute).toBe(100)
    })

    it("答えなかった設問がある提出は、速さがあり得る値でも入れない", () => {
      const attempts = [buildAttempt({ elapsedSeconds: 120, studyDate: "2026-10-05", unansweredQuestionCount: 1, wordCount: 200 })]

      expect(summarizeWeeklyReadingSpeed({ attempts, weeks })[1].wordsPerMinute).toBeNull()
    })

    it("全部の設問に答えていても、1000 WPM を超える提出は入れない", () => {
      const attempts = [
        buildAttempt({ elapsedSeconds: 120, studyDate: "2026-10-05", wordCount: 200 }),
        /**
         * 501 × 60 ÷ 30 = 1002 WPM
         */
        buildAttempt({ elapsedSeconds: 30, studyDate: "2026-10-06", wordCount: 501 }),
      ]

      expect(summarizeWeeklyReadingSpeed({ attempts, weeks })[1].wordsPerMinute).toBe(100)
    })

    it("かかった時間が 0 秒の提出は入れず、ほかに無ければ null", () => {
      const attempts = [buildAttempt({ elapsedSeconds: 0, studyDate: "2026-10-05", wordCount: 100 })]

      expect(summarizeWeeklyReadingSpeed({ attempts, weeks })[1].wordsPerMinute).toBeNull()
    })

    it("どの週にも入らない提出は捨てる", () => {
      const attempts = [
        buildAttempt({ elapsedSeconds: 60, studyDate: "2026-09-27", wordCount: 100 }),
        buildAttempt({ elapsedSeconds: 60, studyDate: "2026-10-12", wordCount: 100 }),
      ]

      expect(summarizeWeeklyReadingSpeed({ attempts, weeks }).map((week) => week.wordsPerMinute)).toEqual([null, null])
    })
  })
})

describe("buildDetailedAnalyticsSample", () => {
  describe("正常系", () => {
    it("決まった見本の値を、渡した週と今日の日付に当てる", () => {
      const today = "2026-10-11"
      const weeks = listRecentWeeks(today, 12)

      const sample = buildDetailedAnalyticsSample({ today, weeks })

      expect(sample.readingSpeedWeeks.map((week) => week.start)).toEqual(weeks.map((week) => week.start))
      expect(sample.readingSpeedWeeks.map((week) => week.wordsPerMinute)).toEqual([88, 92, null, 95, 101, 98, 106, null, 112, 109, 117, 121])
      expect(sample.missedQuestions.map((item) => item.attempt.studyDate)).toEqual(["2026-10-11", "2026-10-09", "2026-10-07", "2026-10-05", "2026-10-03"])
      expect(sample.missedQuestionCount).toBeGreaterThan(sample.missedQuestions.length)
      expect(sample.tagAccuracy.map((item) => [item.tag.name, item.accuracyPercent])).toEqual([
        ["React", 79],
        ["TypeScript", 78],
        ["Docker", 73],
        ["Kubernetes", 50],
        ["Vue", 89],
      ])
      expect(sample.weakestTagId).toBe(sample.tagAccuracy[3].tag.id)
    })

    it("見本の値より古い週は null にし、新しい週から当てる", () => {
      const today = "2026-10-11"
      const weeks = listRecentWeeks(today, 13)

      const sample = buildDetailedAnalyticsSample({ today, weeks })

      expect(sample.readingSpeedWeeks[0].wordsPerMinute).toBeNull()
      expect(sample.readingSpeedWeeks[sample.readingSpeedWeeks.length - 1].wordsPerMinute).toBe(121)
    })
  })
})
