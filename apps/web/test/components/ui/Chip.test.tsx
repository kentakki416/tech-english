import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { Chip } from "@/components/ui/Chip"

describe("Chip", () => {
  describe("正常系", () => {
    it("選んだ状態を aria-pressed で読み上げ、見た目でも ✓ の印を出す（色だけに頼らない）", () => {
      render(
        <>
          <Chip isSelected>React</Chip>
          <Chip isSelected={false}>Docker</Chip>
        </>,
      )

      const selected = screen.getByRole("button", { name: "React", pressed: true })
      const unselected = screen.getByRole("button", { name: "Docker", pressed: false })
      expect(selected.querySelector("svg")).not.toBeNull()
      expect(unselected.querySelector("svg")).toBeNull()
    })

    it("Tab でフォーカスが移り、Space で切り替えられる", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<Chip isSelected={false} onClick={onClick}>React</Chip>)

      await user.tab()
      await user.keyboard(" ")

      expect(screen.getByRole("button", { name: "React" })).toBe(document.activeElement)
      expect(onClick).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("無効のときは押しても何も起きない", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<Chip disabled isSelected={false} onClick={onClick}>React</Chip>)

      await user.click(screen.getByRole("button", { name: "React" }))

      expect(onClick).not.toHaveBeenCalled()
    })
  })
})
