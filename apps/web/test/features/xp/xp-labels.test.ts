import { describeXpBreakdownSummary, formatXpAmount, forTesting } from "@/features/xp/xp-labels"

const { buildXpBreakdownLines } = forTesting

describe("formatXpAmount", () => {
  describe("正常系", () => {
    it("3 桁ごとにカンマを入れる", () => {
      expect(formatXpAmount(0)).toBe("0")
      expect(formatXpAmount(1240)).toBe("1,240")
      expect(formatXpAmount(12340)).toBe("12,340")
    })
  })
})

describe("buildXpBreakdownLines", () => {
  describe("正常系", () => {
    it("読解の内訳に名前を付け、api の順に並べる", () => {
      expect(buildXpBreakdownLines([
        { amount: 10, count: 1, kind: "reading_first_submission" },
        { amount: 15, count: 3, kind: "reading_correct_answers" },
        { amount: 20, count: 1, kind: "unit_completed" },
      ])).toEqual([
        { amount: 10, kind: "reading_first_submission", label: "初めての問題" },
        { amount: 15, kind: "reading_correct_answers", label: "正解 3 問" },
        { amount: 20, kind: "unit_completed", label: "ユニットを完了" },
      ])
    })

    it("文法の節の完了と 1 回目の正解の名前", () => {
      expect(buildXpBreakdownLines([
        { amount: 5, count: 1, kind: "grammar_section_completed" },
        { amount: 4, count: 2, kind: "grammar_section_correct_answers" },
      ]).map(line => line.label)).toEqual(["節を完了", "1 回目で正解 2 問"])
    })

    it("章末テストの初めての採点は、完了と正解の数の名前", () => {
      expect(buildXpBreakdownLines([
        { amount: 10, count: 1, kind: "grammar_test_completed" },
        { amount: 14, count: 7, kind: "grammar_test_correct_answers" },
      ]).map(line => line.label)).toEqual(["章末テストを初めて採点", "正解 7 問"])
    })

    it("章末テストの 2 回目以降の正解は、最高点の更新の名前", () => {
      expect(buildXpBreakdownLines([{ amount: 2, count: 1, kind: "grammar_test_correct_answers" }]).map(line => line.label))
        .toEqual(["最高点の更新 1 問"])
    })

    it("解き直しと単語の名前", () => {
      expect(buildXpBreakdownLines([
        { amount: 5, count: 1, kind: "reading_repeat_submission" },
        { amount: 10, count: 10, kind: "vocabulary_review" },
      ]).map(line => line.label)).toEqual(["解いたことのある問題", "単語 10 枚"])
    })
  })

  describe("異常系", () => {
    it("0 XP の行（正解 0 問）は出さない", () => {
      expect(buildXpBreakdownLines([
        { amount: 10, count: 1, kind: "reading_first_submission" },
        { amount: 0, count: 0, kind: "reading_correct_answers" },
      ]).map(line => line.kind)).toEqual(["reading_first_submission"])
    })

    it("内訳が空なら行も空", () => {
      expect(buildXpBreakdownLines([])).toEqual([])
    })
  })
})

describe("describeXpBreakdownSummary", () => {
  const breakdown = [
    { amount: 10, count: 1, kind: "reading_first_submission" as const },
    { amount: 15, count: 3, kind: "reading_correct_answers" as const },
  ]

  describe("正常系", () => {
    it("内訳を読点でつなぎ、累計を括弧で足す（括弧の中は改行しない空白でつなぐ）", () => {
      expect(describeXpBreakdownSummary({ breakdown, total: 1240 })).toBe("初めての問題 +10、正解 3 問 +15（累計\u00a01,240\u00a0XP）")
    })
  })

  describe("異常系", () => {
    it("統計を取れないときは累計を足さない", () => {
      expect(describeXpBreakdownSummary({ breakdown, total: null })).toBe("初めての問題 +10、正解 3 問 +15")
    })

    it("得た XP が無いときはそう書き、累計は足す", () => {
      expect(describeXpBreakdownSummary({ breakdown: [], total: 1240 })).toBe("この回で得た XP はありません（累計\u00a01,240\u00a0XP）")
    })

    it("0 XP の項目（正解 0 問）はつながない", () => {
      expect(describeXpBreakdownSummary({
        breakdown: [{ amount: 10, count: 1, kind: "reading_first_submission" }, { amount: 0, count: 0, kind: "reading_correct_answers" }],
        total: null,
      })).toBe("初めての問題 +10")
    })
  })
})
