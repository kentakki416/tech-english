import { render, screen, within } from "@testing-library/react"
import type { ComponentProps } from "react"

import { TodayPanel } from "@/components/features/home/TodayPanel"
import { resolveHomePrimaryAction } from "@/features/home/home-state"

const renderPanel = (overrides: Partial<ComponentProps<typeof TodayPanel>> = {}) => render(
  <TodayPanel
    hasStudiedToday={false}
    primaryAction={resolveHomePrimaryAction({ resumable: null, state: "studying" })}
    streakDays={3}
    vocabularyDueCount={0}
    weeklyGoal={null}
    {...overrides}
  />,
)

/**
 * 行の名前（dt）から、その行の値（dd）を引く
 */
const findRowValue = (term: string): HTMLElement => {
  const value = screen.getByText(term, { selector: "dt" }).nextElementSibling
  if (!(value instanceof HTMLElement)) throw new Error(`${term} の値がありません`)
  return value
}

describe("TodayPanel", () => {
  describe("正常系", () => {
    it("状態の見出しを名前にした区画に、行き先が 1 つの主要ボタンを出す", () => {
      renderPanel({ primaryAction: resolveHomePrimaryAction({ resumable: null, state: "studying" }) })

      expect(screen.getByRole("heading", { level: 2, name: "今日の 1 問を解きましょう" })).toBeTruthy()
      expect(within(screen.getByRole("region", { name: "今日の 1 問を解きましょう" })).getByRole("link", { name: "続きから" })).toBeTruthy()
      expect(screen.getByRole("link", { name: "続きから" }).getAttribute("href")).toBe("/passages/random")
      expect(screen.getByText("おすすめの 1 問を開きます")).toBeTruthy()
    })

    it("連続学習日数を、今日学習したかと合わせて読み上げる", () => {
      renderPanel({ hasStudiedToday: true, streakDays: 12 })

      expect(within(findRowValue("連続学習日数")).getByText("連続学習 12 日。今日は学習済み")).toBeTruthy()
    })

    it("週の目標があれば、進みのバーと数を出す", () => {
      renderPanel({ weeklyGoal: { progress: 2, target: 5, unit: "問" } })

      const value = findRowValue("週の目標")
      expect(within(value).getByRole("progressbar", { name: "週の目標の進み" }).getAttribute("aria-valuenow")).toBe("40")
      expect(value.textContent).toContain("2 / 5 問")
    })

    it("週の目標が無ければ、目標を決めるリンクで設定へ案内する", () => {
      renderPanel({ weeklyGoal: null })

      const value = findRowValue("週の目標")
      expect(value.textContent).toContain("まだありません")
      expect(within(value).getByRole("link", { name: "目標を決める" }).getAttribute("href")).toBe("/settings")
    })

    it("今日の復習が 1 枚以上なら、枚数と単語帳へのリンクを出す", () => {
      renderPanel({ vocabularyDueCount: 3 })

      const value = findRowValue("今日の単語の復習")
      expect(value.textContent).toContain("3 枚")
      expect(within(value).getByRole("link", { name: "復習する" }).getAttribute("href")).toBe("/vocabulary")
    })

    it("今日の復習が 0 枚なら、リンクを出さずに無いことを伝える", () => {
      renderPanel({ vocabularyDueCount: 0 })

      expect(findRowValue("今日の単語の復習").textContent).toBe("ありません")
      expect(screen.queryByRole("link", { name: "復習する" })).toBeNull()
    })

    it("挑戦中の問題があれば、主要ボタンでその挑戦に戻り、下の文と行で題を示す（同じ行き先のリンクを 2 つ置かない）", () => {
      renderPanel({ primaryAction: resolveHomePrimaryAction({ resumable: { attemptId: 42, title: "Responding to events" }, state: "studying" }) })

      expect(screen.getByRole("link", { name: "挑戦を続ける" }).getAttribute("href")).toBe("/attempts/42")
      expect(screen.getByText("「Responding to events」の続きに戻ります")).toBeTruthy()
      expect(findRowValue("挑戦中の問題").textContent).toBe("Responding to events")
      expect(screen.getAllByRole("link").filter(link => link.getAttribute("href") === "/attempts/42")).toHaveLength(1)
    })
  })

  describe("異常系", () => {
    it("復習の枚数が取れなかったときは、単語の復習の行を出さない", () => {
      renderPanel({ vocabularyDueCount: null })

      expect(screen.queryByText("今日の単語の復習", { selector: "dt" })).toBeNull()
    })

    it("挑戦中の問題が無い（または一覧を取れなかった）ときは、その行を出さない", () => {
      renderPanel({ primaryAction: resolveHomePrimaryAction({ resumable: null, state: "studying" }) })

      expect(screen.queryByText("挑戦中の問題", { selector: "dt" })).toBeNull()
    })
  })
})
