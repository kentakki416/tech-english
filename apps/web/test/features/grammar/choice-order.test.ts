import { orderChoices } from "@/features/grammar/choice-order"

describe("orderChoices", () => {
  describe("正常系", () => {
    it("同じ利用者と設問ではいつも同じ順", () => {
      const input = { choiceCount: 4, exerciseKey: "passive-voice.basics.error-thrown", learnerId: 40 }
      expect(orderChoices(input)).toEqual(orderChoices(input))
    })

    it("どの並びも 4 つの選択肢の並べ替え", () => {
      for (let learnerId = 1; learnerId <= 50; learnerId++) {
        expect(orderChoices({ choiceCount: 4, exerciseKey: "passive-voice.basics.error-thrown", learnerId }).sort((left, right) => left - right)).toEqual([0, 1, 2, 3])
      }
    })

    it("利用者が違えば、同じ設問でも順が違うことがある", () => {
      const orders = new Set(Array.from({ length: 20 }, (_, learnerId) =>
        orderChoices({ choiceCount: 4, exerciseKey: "passive-voice.basics.error-thrown", learnerId }).join(",")))
      expect(orders.size).toBeGreaterThan(1)
    })

    it("多くの設問で、元の 1 番目（下書きで正解が多い位置）の表示の位置が 4 つにほぼ均等に散る", () => {
      const counts = [0, 0, 0, 0]
      for (let question = 0; question < 400; question++) {
        const order = orderChoices({ choiceCount: 4, exerciseKey: `chapter.section.q${question}`, learnerId: 40 })
        counts[order.indexOf(0)] += 1
      }
      for (const count of counts) {
        expect(count).toBeGreaterThan(60)
        expect(count).toBeLessThan(140)
      }
    })
  })

  describe("異常系", () => {
    it("選択肢が 1 つなら並べ替えない", () => {
      expect(orderChoices({ choiceCount: 1, exerciseKey: "k", learnerId: 0 })).toEqual([0])
    })
  })
})
