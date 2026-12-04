import { render, screen } from "@testing-library/react"

import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"

describe("BottomActionBar", () => {
  describe("異常系", () => {
    it("ResizeObserver の無い環境（jsdom）でも中身を描き、親の要素に --bottom-action-bar-h を書かない", () => {
      expect(typeof ResizeObserver).toBe("undefined")

      render(
        <form aria-label="目標">
          <BottomActionBar>
            <button type="submit">目標を保存</button>
          </BottomActionBar>
        </form>,
      )

      expect(screen.getByRole("button", { name: "目標を保存" })).toBeTruthy()
      expect(screen.getByRole("form", { name: "目標" }).style.getPropertyValue("--bottom-action-bar-h")).toBe("")
    })
  })
})
