import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SegmentedControl } from "@/components/ui/SegmentedControl"

const RANGE_OPTIONS = [
  { label: "1 年", value: "year" },
  { label: "今月", value: "month" },
] as const

describe("SegmentedControl", () => {
  describe("正常系", () => {
    it("何を切り替えるかを group の名前にし、選んだ項目を aria-pressed で読み上げる", () => {
      render(<SegmentedControl label="表示の期間" options={RANGE_OPTIONS} value="year" onChange={vi.fn()} />)

      const group = screen.getByRole("group", { name: "表示の期間" })
      expect(group).toBeTruthy()
      expect(screen.getByRole("button", { name: "1 年", pressed: true })).toBeTruthy()
      expect(screen.getByRole("button", { name: "今月", pressed: false })).toBeTruthy()
    })

    it("選んだ項目だけを厚みのあるキーキャップにし、ほかは平らな文字にする", () => {
      render(<SegmentedControl label="表示の期間" options={RANGE_OPTIONS} value="year" onChange={vi.fn()} />)

      expect(screen.getByRole("button", { name: "1 年" }).className.split(" ")).toContain("shadow-pressable")
      expect(screen.getByRole("button", { name: "今月" }).className).not.toMatch(/shadow-pressable/)
    })

    it("押した項目の値を onChange に渡す", async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<SegmentedControl label="表示の期間" options={RANGE_OPTIONS} value="year" onChange={onChange} />)

      await user.click(screen.getByRole("button", { name: "今月" }))

      expect(onChange).toHaveBeenCalledWith("month")
    })

    it("Tab で項目を移り、Enter で選べる", async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<SegmentedControl label="表示の期間" options={RANGE_OPTIONS} value="year" onChange={onChange} />)

      await user.tab()
      await user.tab()
      await user.keyboard("{Enter}")

      expect(screen.getByRole("button", { name: "今月" })).toBe(document.activeElement)
      expect(onChange).toHaveBeenCalledWith("month")
    })
  })
})
