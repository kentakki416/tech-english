import { describeCardSource, describeMeaningSource } from "@/features/vocabulary/vocabulary-session"

describe("describeCardSource", () => {
  describe("正常系", () => {
    it("問題で出会った単語は問題の題名", () => {
      expect(describeCardSource({ citation: null, passage: { id: 5, title: "Synchronizing with Effects" } })).toBe("Synchronizing with Effects より")
    })

    it("最初の束の単語は例文の出典。この教材のために書いた例文（自作）は「オリジナルの例文」", () => {
      expect(describeCardSource({ citation: "自作", passage: null })).toBe("オリジナルの例文")
      expect(describeCardSource({ citation: "公式ドキュメント（CC BY 4.0）", passage: null })).toBe("例文：公式ドキュメント（CC BY 4.0）")
    })
  })

  describe("異常系", () => {
    it("問題も出典も無ければ null", () => {
      expect(describeCardSource({ citation: null, passage: null })).toBeNull()
    })
  })
})

describe("describeMeaningSource", () => {
  describe("正常系", () => {
    it.each([
      ["dictionary", "英和辞書（一般的な意味）"],
      ["glossary", "この文での意味"],
      ["starter", "この文での意味"],
    ] as const)("%s は %s", (meaningSource, label) => {
      expect(describeMeaningSource(meaningSource)).toBe(label)
    })
  })
})
