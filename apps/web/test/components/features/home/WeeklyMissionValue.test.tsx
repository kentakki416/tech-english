import { render, screen } from "@testing-library/react"

import { WeeklyMissionValue } from "@/components/features/home/WeeklyMissionValue"
import type { WeeklyMission } from "@/features/weekly-mission/weekly-mission"

/**
 * 今週のミッションの行の値を dl の中に描く。救済は 1 つ・上限 2 つ
 */
const renderValue = (mission: WeeklyMission) => render(
  <dl>
    <div>
      <dt>今週のミッション</dt>
      <WeeklyMissionValue mission={mission} rescues={{ available: 1, max: 2 }} />
    </div>
  </dl>,
)

describe("WeeklyMissionValue", () => {
  describe("正常系", () => {
    it("課題ごとに、課題の文を名前にした進みの棒と「1 / 2」を出す", () => {
      renderValue({
        is_completed: false,
        is_reached: false,
        missions: [
          { kind: "reading", progress: 1, target: 2 },
          { kind: "vocabulary", progress: 5, target: 20 },
          { kind: "grammar", progress: 0, target: 2 },
        ],
        rescue_earned: false,
      })

      expect(screen.getAllByRole("progressbar").map(bar => bar.getAttribute("aria-label"))).toEqual([
        "読解を 2 問解く",
        "単語カードに 20 枚答える",
        "文法の節かテストを 2 つ終える",
      ])
      expect(screen.getByRole("progressbar", { name: "読解を 2 問解く" }).getAttribute("aria-valuenow")).toBe("50")
      expect(screen.getByText("1 / 2")).toBeTruthy()
      expect(screen.getByText("達成で救済 +1")).toBeTruthy()
    })

    it("届いた課題の行は、読み上げに「（達成）」を足す", () => {
      renderValue({
        is_completed: false,
        is_reached: false,
        missions: [
          { kind: "reading", progress: 2, target: 2 },
          { kind: "vocabulary", progress: 5, target: 20 },
        ],
        rescue_earned: false,
      })

      const [readingItem, vocabularyItem] = screen.getAllByRole("listitem")
      expect(readingItem.textContent).toContain("読解を 2 問解く（達成）")
      expect(vocabularyItem.textContent).not.toContain("（達成）")
    })
  })

  describe("異常系", () => {
    it("文法の残りが無い週（課題 2 つ）は 2 行だけ出す", () => {
      renderValue({
        is_completed: false,
        is_reached: false,
        missions: [
          { kind: "reading", progress: 0, target: 1 },
          { kind: "vocabulary", progress: 0, target: 10 },
        ],
        rescue_earned: false,
      })

      expect(screen.getAllByRole("listitem")).toHaveLength(2)
      expect(screen.queryByRole("progressbar", { name: /文法/ })).toBeNull()
    })
  })
})
