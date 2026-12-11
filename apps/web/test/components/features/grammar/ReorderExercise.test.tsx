import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { ReorderExercise } from "@/components/features/grammar/ReorderExercise"

type ReorderData = Extract<GrammarPublicExercise, { type: "reorder" }>

const EXERCISE: ReorderData = {
  context_ja: null,
  hint_ja: null,
  key: "the-cache",
  prompt_ja: "並べ替えてください",
  source: "docs",
  tokens: ["the", "cache", "the", "clears"],
  type: "reorder",
}

/**
 * ReorderExercise を、置いた語の並びを state に持って描く。チップを押して並びが変わると、state を更新して onChange にも渡す
 */
function ControlledReorder({ onChange }: { onChange: (placed: number[]) => void }) {
  const [placed, setPlaced] = useState<number[]>([])
  return (
    <ReorderExercise
      exercise={EXERCISE}
      feedback={null}
      placed={placed}
      onPlacedChange={next => {
        setPlaced(next)
        onChange(next)
      }}
    />
  )
}

describe("ReorderExercise", () => {
  describe("正常系", () => {
    it("残りのチップを押すと欄に移り、欄のチップを押すと残りへ戻る", async () => {
      const user = userEvent.setup()
      render(<ControlledReorder onChange={vi.fn()} />)

      await user.click(screen.getByRole("button", { name: "cache" }))
      expect(screen.getByRole("group", { name: "並べた語" }).textContent).toContain("cache")

      await user.click(screen.getByRole("button", { name: "cache（押すと戻す）" }))
      expect(screen.getByRole("group", { name: "並べた語" }).textContent).toBe("")
      expect(screen.getByRole("group", { name: "残りの語" }).textContent).toContain("cache")
    })

    it("同じ語が 2 つあっても、置いた順の添字で区別する", async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<ControlledReorder onChange={onChange} />)

      const [, secondThe] = screen.getAllByRole("button", { name: "the" })
      await user.click(secondThe)
      expect(onChange).toHaveBeenLastCalledWith([2])
    })

    it("Enter でチップを置け、置いた後のフォーカスは残りの次のチップへ移る", async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      render(<ControlledReorder onChange={onChange} />)

      await user.tab()
      await user.keyboard("{Enter}")

      expect(onChange).toHaveBeenLastCalledWith([0])
      expect(document.activeElement?.textContent).toBe("cache")
    })
  })

  describe("異常系", () => {
    it("onPlacedChange を渡さない（採点の後）とチップを押せない", () => {
      render(<ReorderExercise exercise={EXERCISE} feedback={null} placed={[0]} />)
      for (const button of screen.getAllByRole("button")) expect((button as HTMLButtonElement).disabled).toBe(true)
    })
  })
})
