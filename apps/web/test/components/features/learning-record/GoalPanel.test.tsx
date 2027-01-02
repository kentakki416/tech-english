import { render, screen } from "@testing-library/react"

import type { GetUserStatsResponse } from "@repo/api-schema"

import { GoalPanel } from "@/components/features/learning-record/GoalPanel"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

type GoalProgress = NonNullable<GetUserStatsResponse["goal"]>

/**
 * 目標の文・目標日・週の目標のどれも無い目標。overrides で項目を足す
 */
const buildGoal = (overrides: Partial<GoalProgress> = {}): GoalProgress => ({
  days_left: null,
  goal_text: null,
  is_weekly_achieved: false,
  target_date: null,
  weekly_metric: null,
  weekly_progress: null,
  weekly_target: null,
  ...overrides,
})

describe("GoalPanel", () => {
  describe("正常系", () => {
    it("目標があれば、「編集」で設定画面へ進める", () => {
      render(<GoalPanel goal={buildGoal({ goal_text: "公式ドキュメントを辞書なしで読む" })} />)

      expect(screen.getByText("公式ドキュメントを辞書なしで読む")).toBeTruthy()
      expect(screen.getByRole("link", { name: "編集" }).getAttribute("href")).toBe("/settings")
    })

    it("「編集」の押せる範囲を 44px 四方に広げる", () => {
      render(<GoalPanel goal={buildGoal({ goal_text: "公式ドキュメントを辞書なしで読む" })} />)

      expect(screen.getByRole("link", { name: "編集" }).className).toContain(TAP_TARGET_CLASS)
    })
  })

  describe("異常系", () => {
    it.each([
      ["目標の行が無い", null],
      ["目標の項目がどれも空の", buildGoal()],
    ])("%s人には、予定を決めるよう伝える文だけを出し、リンクを出さない", (_, goal) => {
      render(<GoalPanel goal={goal} />)

      expect(screen.getByText("目標はまだありません。予定を決めると、ここに今週の目標が出ます。")).toBeTruthy()
      expect(screen.queryByRole("link")).toBeNull()
    })
  })
})
