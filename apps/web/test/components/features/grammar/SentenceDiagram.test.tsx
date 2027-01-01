import { render, screen } from "@testing-library/react"

import { SentenceDiagram } from "@/components/features/grammar/SentenceDiagram"

const FIGURE = {
  id: "passive-structure",
  caption_ja: "受動態の骨組み。",
  kind: "sentence_diagram" as const,
  segments: [
    { label_ja: "主語（される側）", role: "subject" as const, text: "The request" },
    { label_ja: "be 動詞（時制を持つ）", role: "be" as const, text: "was" },
    { label_ja: "過去分詞", role: "past_participle" as const, text: "rejected" },
  ],
  sentence: "The request was rejected.",
}

describe("SentenceDiagram", () => {
  describe("正常系", () => {
    it("区切りの数だけ項目があり、図の説明が見える", () => {
      render(<SentenceDiagram figure={FIGURE} />)

      expect(screen.getAllByRole("listitem")).toHaveLength(3)
      expect(screen.getByText("受動態の骨組み。").tagName).toBe("FIGCAPTION")
    })

    it("図の説明と札の語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      render(<SentenceDiagram figure={{
        ...FIGURE,
        caption_ja: "文の動詞は -s の付いた takes。",
        segments: [{ label_ja: "前置詞の後ろの -ing", role: "head", text: "running" }],
      }}
      />)

      expect(screen.getByText("-s").classList).toContain("whitespace-nowrap")
      expect(screen.getByText("-s").closest("figcaption")).not.toBeNull()
      expect(screen.getByText("-ing").classList).toContain("whitespace-nowrap")
    })

    it("箱の英語の前に役割の名前を読ませ、札の文字（S）は読ませない", () => {
      render(<SentenceDiagram figure={FIGURE} />)

      const [subject] = screen.getAllByRole("listitem")
      expect(subject.textContent).toBe("主語 The requestS主語（される側）")
      expect(screen.getByText("S").getAttribute("aria-hidden")).toBe("true")
    })
  })

  describe("異常系", () => {
    it("S・V・O・C・M でない役割は札の文字を出さず、日本語のラベルで伝える", () => {
      render(<SentenceDiagram figure={FIGURE} />)

      const [, be] = screen.getAllByRole("listitem")
      expect(be.textContent).toBe("be 動詞 wasbe 動詞（時制を持つ）")
    })
  })
})
