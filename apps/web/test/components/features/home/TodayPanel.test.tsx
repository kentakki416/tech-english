import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ComponentProps } from "react"

import { TodayPanel } from "@/components/features/home/TodayPanel"

/**
 * 今日の記録の区画を、まだ学んでいない・連続 3 日・復習 0 枚・週の目標なしで描く。overrides で props を差し替える
 */
const renderPanel = (overrides: Partial<ComponentProps<typeof TodayPanel>> = {}) => render(
  <TodayPanel
    hasStudiedToday={false}
    rescues={{ available: 2, earnIntervalDays: 7, max: 2 }}
    streakDays={3}
    vocabularyDueCount={0}
    weeklyGoal={null}
    {...overrides}
  />,
)

/**
 * 行の名前（dt）から、その行の値（dd）を引く。週の目標と単語の復習は 1024px 以上の一覧と 1024px 未満の開閉の 2 か所にあるので、先の 1 つを見る
 */
const findRowValue = (term: string): HTMLElement => {
  const [value] = screen.getAllByText(term, { selector: "dt" }).map(element => element.nextElementSibling)
  if (!(value instanceof HTMLElement)) throw new Error(`${term} の値がありません`)
  return value
}

describe("TodayPanel", () => {
  describe("正常系", () => {
    it("今日の記録の区画にし、主要ボタン（ボードのカードにある）を持たない", () => {
      renderPanel()

      expect(screen.getByRole("region", { name: "今日の記録" })).toBeTruthy()
      expect(screen.queryByRole("link", { name: "続きから" })).toBeNull()
    })

    it("連続学習日数を、今日学習したかと合わせて読み上げる", () => {
      renderPanel({ hasStudiedToday: true, streakDays: 12 })

      expect(within(findRowValue("連続学習日数")).getByText("連続学習 12 日。今日は学習済み。救済は残り 2 つです")).toBeTruthy()
    })

    it("連続学習日数の行に救済の残りを、ナビの読み上げと同じ言い方で出す", () => {
      renderPanel({ rescues: { available: 1, earnIntervalDays: 7, max: 2 } })

      expect(within(findRowValue("連続学習日数")).getByText("救済は残り 1 つです")).toBeTruthy()
    })

    it("「救済とは」を押すと救済のしくみの説明を開き、もう一度押すと閉じる", async () => {
      const user = userEvent.setup()
      renderPanel({ rescues: { available: 0, earnIntervalDays: 7, max: 2 } })

      const button = screen.getByRole("button", { name: "救済とは" })
      expect(button.getAttribute("aria-expanded")).toBe("false")
      expect(screen.queryByText(/自動でお休みにして/)).toBeNull()

      await user.click(button)
      expect(button.getAttribute("aria-expanded")).toBe("true")
      const explanation = screen.getByText(/自動でお休みにして/).parentElement
      expect(explanation?.id).toBe(button.getAttribute("aria-controls"))
      expect(explanation?.textContent).toContain("連続 7 日ごとに 1 つ増え、2 つまで持てます")

      await user.click(button)
      expect(screen.queryByText(/自動でお休みにして/)).toBeNull()
    })

    it("連続学習日数の次の行に、読解の一覧へ記事を選びに行く文字のリンクを出す", () => {
      renderPanel()

      const terms = screen.getAllByText(/./, { selector: "dt" }).map(term => term.textContent)
      expect(terms.slice(0, 2)).toEqual(["連続学習日数", "読解"])
      expect(within(findRowValue("読解")).getByRole("link", { name: "記事を選ぶ" }).getAttribute("href")).toBe("/passages")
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

    it("1024px 未満で畳む週の目標と単語の復習を、開閉の中にも同じ行で出す", () => {
      renderPanel({ vocabularyDueCount: 3 })

      const details = screen.getByText("週の目標と単語の復習").closest("details")
      if (!details) throw new Error("開閉がありません")
      expect(within(details).getByText("週の目標", { selector: "dt" })).toBeTruthy()
      expect(within(details).getByRole("link", { name: "復習する" })).toBeTruthy()
    })

    it("挑戦中の読解の知らせを渡すと、見出しの次に出す", () => {
      renderPanel({ resumeNotice: <section aria-label="挑戦中の読解">知らせ</section> })

      expect(screen.getByRole("region", { name: "挑戦中の読解" })).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("救済の上限が 0 なら、救済の残りと「救済とは」を出さない", () => {
      renderPanel({ rescues: { available: 0, earnIntervalDays: 7, max: 0 } })

      expect(findRowValue("連続学習日数").textContent).not.toContain("救済")
      expect(screen.queryByRole("button", { name: "救済とは" })).toBeNull()
    })

    it("復習の枚数が取れなかったときは、単語の復習の行を出さない", () => {
      renderPanel({ vocabularyDueCount: null })

      expect(screen.queryByText("今日の単語の復習", { selector: "dt" })).toBeNull()
    })
  })
})
