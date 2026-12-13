import { resolveChoiceOptionState } from "@/components/ui/choice-option-state"

describe("resolveChoiceOptionState", () => {
  describe("正常系", () => {
    it("採点の前は選んだ選択肢だけ selected", () => {
      const base = { answeredIndex: null, correctIndex: null, selectedIndex: 2 }
      expect(resolveChoiceOptionState({ ...base, choiceIndex: 2 })).toBe("selected")
      expect(resolveChoiceOptionState({ ...base, choiceIndex: 0 })).toBe("default")
    })

    it("採点の後は正解を correct、選んだ不正解を wrong、ほかを muted", () => {
      const base = { answeredIndex: 0, correctIndex: 1, selectedIndex: 0 }
      expect(resolveChoiceOptionState({ ...base, choiceIndex: 1 })).toBe("correct")
      expect(resolveChoiceOptionState({ ...base, choiceIndex: 0 })).toBe("wrong")
      expect(resolveChoiceOptionState({ ...base, choiceIndex: 3 })).toBe("muted")
    })
  })
})
