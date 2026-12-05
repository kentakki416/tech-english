import {
  describeNextSessionLabel,
  describeRemainingCards,
  describeStreakDay,
  describeWrongAnswersLink,
  resolveCompletionMotion,
  resolveReadingReaction,
  resolveSessionReaction,
} from "@/features/learning-reward/completion-reaction"

describe("resolveCompletionMotion", () => {
  describe("正常系", () => {
    it("全部は celebrate、ちょうど半分と半分より上は cheer、半分未満は encourage", () => {
      expect(resolveCompletionMotion({ correctCount: 4, totalCount: 4 })).toBe("celebrate")
      expect(resolveCompletionMotion({ correctCount: 2, totalCount: 4 })).toBe("cheer")
      expect(resolveCompletionMotion({ correctCount: 3, totalCount: 5 })).toBe("cheer")
      expect(resolveCompletionMotion({ correctCount: 1, totalCount: 4 })).toBe("encourage")
      expect(resolveCompletionMotion({ correctCount: 2, totalCount: 5 })).toBe("encourage")
    })
  })

  describe("異常系", () => {
    it("0 問正解は encourage", () => {
      expect(resolveCompletionMotion({ correctCount: 0, totalCount: 4 })).toBe("encourage")
    })

    it("数が 0 なら全部できたとは言わない", () => {
      expect(resolveCompletionMotion({ correctCount: 0, totalCount: 0 })).toBe("cheer")
    })
  })
})

describe("resolveReadingReaction", () => {
  describe("正常系", () => {
    it("全問正解・半分以上・半分未満で、ルミの動き・見出し・一言が替わる", () => {
      expect(resolveReadingReaction({ correctCount: 4, questionCount: 4 })).toEqual({
        alt: "全問正解して跳ねて喜ぶルミ",
        heading: "全問正解",
        message: "根拠まで正しく読めています",
        motion: "celebrate",
      })
      expect(resolveReadingReaction({ correctCount: 3, questionCount: 4 })).toEqual({
        alt: "よく読めて跳ねて喜ぶルミ",
        heading: "よく読めました",
        message: "間違えた 1 問の根拠を確かめておきましょう",
        motion: "cheer",
      })
      expect(resolveReadingReaction({ correctCount: 1, questionCount: 4 })).toEqual({
        alt: "うなずいて手を握り、励ますルミ",
        heading: "おつかれさまでした",
        message: "根拠の文を見直すと、次はもっと読めます",
        motion: "encourage",
      })
    })
  })

  describe("異常系", () => {
    it("0 問正解でも責める言葉を使わず、代替テキストがある", () => {
      const reaction = resolveReadingReaction({ correctCount: 0, questionCount: 4 })

      expect(reaction.motion).toBe("encourage")
      expect(reaction.alt).not.toBe("")
      expect(`${reaction.heading}${reaction.message}`).not.toMatch(/不正解|WRONG|残念/)
    })
  })
})

describe("resolveSessionReaction", () => {
  describe("正常系", () => {
    it("覚えた割合で 3 つに分け、まだの数を一言に入れる", () => {
      expect(resolveSessionReaction({ answerCount: 10, rememberedCount: 10 })).toEqual({
        alt: "全部覚えていて跳ねて喜ぶルミ",
        heading: "全部覚えていました",
        message: "この調子で、明日の分も続けましょう",
        motion: "celebrate",
      })
      expect(resolveSessionReaction({ answerCount: 10, rememberedCount: 8 })).toEqual({
        alt: "単語を進めて跳ねて喜ぶルミ",
        heading: "今日の単語を進めました",
        message: "まだの 2 語は、明日もう一度出ます",
        motion: "cheer",
      })
      expect(resolveSessionReaction({ answerCount: 10, rememberedCount: 1 })).toEqual({
        alt: "うなずいて手を握り、励ますルミ",
        heading: "おつかれさまでした",
        message: "まだの 9 語は、明日もう一度出ます",
        motion: "encourage",
      })
    })
  })

  describe("異常系", () => {
    it("全部「まだ」でも喜ばない", () => {
      expect(resolveSessionReaction({ answerCount: 10, rememberedCount: 0 }).motion).toBe("encourage")
    })
  })
})

describe("完了の区画の文", () => {
  describe("正常系", () => {
    it("数字と単位の間に半角スペースを入れる", () => {
      expect(describeStreakDay(5)).toBe("連続 5 日目")
      expect(describeWrongAnswersLink(3)).toBe("間違えた 3 問の解説を見る")
      expect(describeRemainingCards(12)).toBe("今日の残り 12 枚")
      expect(describeNextSessionLabel(8)).toBe("次の 8 枚へ")
    })
  })

  describe("異常系", () => {
    it("今日の残りが 0 枚なら終わりと書く", () => {
      expect(describeRemainingCards(0)).toBe("今日の単語はこれで終わりです")
    })

    it("次の 1 回分は、残りと 1 回分の枚数（10 枚）の少ない方", () => {
      expect(describeNextSessionLabel(10)).toBe("次の 10 枚へ")
      expect(describeNextSessionLabel(25)).toBe("次の 10 枚へ")
    })
  })
})
