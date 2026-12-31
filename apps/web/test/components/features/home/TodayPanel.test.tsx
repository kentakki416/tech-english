import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ComponentProps } from "react"

import { TodayPanel } from "@/components/features/home/TodayPanel"
import type { WeeklyPlan, WeeklyPlanDay } from "@/features/learning-record/weekly-plan"
import type { WeeklyMission } from "@/features/weekly-mission/weekly-mission"

const TODAY = "2026-12-09"

/**
 * 2026-12-07（月）〜 12-13（日）の週の date の 1 日を、予定も学習も無い日として作る。overrides で項目を差し替える
 */
const buildDay = (date: string, overrides: Partial<WeeklyPlanDay> = {}): WeeklyPlanDay => ({
  date,
  has_studied: false,
  is_planned: false,
  is_reached: false,
  study_minutes: 0,
  ...overrides,
})

/**
 * 月・水・金に 10 分ずつの予定の週。todayOverrides で今日（水曜）の 1 日を差し替える
 */
const buildWeeklyPlan = (todayOverrides: Partial<WeeklyPlanDay> = {}): WeeklyPlan => ({
  daily_minutes: 10,
  days: [
    buildDay("2026-12-07", { has_studied: true, is_planned: true, is_reached: true, study_minutes: 12 }),
    buildDay("2026-12-08"),
    buildDay(TODAY, { is_planned: true, ...todayOverrides }),
    buildDay("2026-12-10"),
    buildDay("2026-12-11", { is_planned: true }),
    buildDay("2026-12-12"),
    buildDay("2026-12-13"),
  ],
})

/**
 * 段 1（読解 1 問・単語 10 枚・文法 1 つ）の、読解だけ届いた週のミッション
 */
const WEEKLY_MISSION: WeeklyMission = {
  is_completed: false,
  is_reached: false,
  missions: [
    { kind: "reading", progress: 1, target: 1 },
    { kind: "vocabulary", progress: 4, target: 10 },
    { kind: "grammar", progress: 0, target: 1 },
  ],
  rescue_earned: false,
}

/**
 * 今日の記録の区画を、まだ学んでいない・連続 3 日・復習 0 枚・週の目標と予定と週のミッションなしで描く。overrides で props を差し替える
 */
const renderPanel = (overrides: Partial<ComponentProps<typeof TodayPanel>> = {}) => render(
  <TodayPanel
    hasStudiedToday={false}
    rescues={{ available: 2, earnIntervalDays: 7, max: 2 }}
    streakDays={3}
    studyPlanSetupHref="/welcome"
    today={TODAY}
    vocabularyDueCount={0}
    weeklyGoal={null}
    weeklyMission={null}
    weeklyPlan={null}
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
      expect(explanation?.textContent).toContain("連続 7 日ごとに 1 つ、週のミッションを達成した週にも 1 つ増え、2 つまで持てます")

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
      renderPanel({ weeklyGoal: { progress: 2, target: 5, unit: "問" }, weeklyPlan: buildWeeklyPlan() })

      const value = findRowValue("週の目標")
      expect(within(value).getByRole("progressbar", { name: "週の目標の進み" }).getAttribute("aria-valuenow")).toBe("40")
      expect(value.textContent).toContain("2 / 5 問")
    })

    it("予定が無ければ、今日の目安・週の目標・今週の予定の行の代わりに、予定を決めるカードで行き先へ案内する", () => {
      renderPanel({ studyPlanSetupHref: "/welcome", weeklyGoal: null, weeklyPlan: null })

      expect(screen.getByRole("heading", { level: 3, name: "1 日の分数と曜日を決めましょう" })).toBeTruthy()
      expect(screen.getByRole("link", { name: "予定を決める" }).getAttribute("href")).toBe("/welcome")
      for (const term of ["今日の目安", "週の目標", "今週の予定"]) {
        expect(screen.queryByText(term, { selector: "dt" })).toBeNull()
      }
    })

    it("予定した日の今日は、今日の目安の行に今日の分と 1 日の分数を出す", () => {
      renderPanel({ weeklyPlan: buildWeeklyPlan({ has_studied: true, study_minutes: 4 }) })

      const value = findRowValue("今日の目安")
      expect(value.textContent).toContain("4 / 10 分")
      expect(value.textContent).not.toContain("達成")
      expect(screen.queryByRole("link", { name: "予定を決める" })).toBeNull()
    })

    it("今日の分が 1 日の分数に届いたら、今日の目安の行に達成と出す", () => {
      renderPanel({ weeklyPlan: buildWeeklyPlan({ has_studied: true, is_reached: true, study_minutes: 11 }) })

      const value = findRowValue("今日の目安")
      expect(value.textContent).toContain("11 / 10 分")
      expect(value.textContent).toContain("達成")
    })

    it("今日がお休みの日なら、今日の目安の行にお休みの日と学んだ分を出す", () => {
      renderPanel({ weeklyPlan: buildWeeklyPlan({ has_studied: true, is_planned: false, study_minutes: 6 }) })

      expect(findRowValue("今日の目安").textContent).toBe("今日はお休みの日6 分学習")
    })

    it("今週の予定の行に、7 日それぞれの予定と学習を読み上げの文で出す", () => {
      renderPanel({ weeklyPlan: buildWeeklyPlan() })

      const items = within(findRowValue("今週の予定")).getAllByRole("listitem")
      expect(items).toHaveLength(7)
      expect(items[0].textContent).toContain("12月7日（月）。予定した日。12 分学習し、目安の 10 分に届きました")
      expect(items[1].textContent).toContain("12月8日（火）。お休みの日")
      expect(items[2].textContent).toContain("12月9日（水）、今日。予定した日。まだ学習していません（目安 10 分）")
      expect(items[4].textContent).toContain("12月11日（金）。予定した日（目安 10 分）")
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

    it("1024px 未満で畳む週の目標・今週の予定・単語の復習を、開閉の中にも同じ行で出す", () => {
      renderPanel({ vocabularyDueCount: 3, weeklyGoal: { progress: 12, target: 30, unit: "分" }, weeklyPlan: buildWeeklyPlan() })

      const details = screen.getByText("今週の予定と単語の復習").closest("details")
      if (!details) throw new Error("開閉がありません")
      expect(within(details).getByText("週の目標", { selector: "dt" })).toBeTruthy()
      expect(within(details).getByText("今週の予定", { selector: "dt" })).toBeTruthy()
      expect(within(details).getByRole("link", { name: "復習する" })).toBeTruthy()
    })

    it("今週のミッションがあれば、今週の予定の次の行に札と課題を出し、1024px 未満は開閉の中に入れる", () => {
      renderPanel({ rescues: { available: 1, earnIntervalDays: 7, max: 2 }, weeklyMission: WEEKLY_MISSION, weeklyPlan: buildWeeklyPlan() })

      const details = screen.getByText("今週の予定・ミッション・単語の復習").closest("details")
      if (!details) throw new Error("開閉がありません")
      const rowNames = within(details).getAllByRole("term").map(term => term.textContent)
      expect(rowNames.indexOf("今週のミッション")).toBe(rowNames.indexOf("今週の予定") + 1)
      expect(findRowValue("今週のミッション").textContent).toContain("達成で救済 +1")
      expect(within(details).getByRole("progressbar", { name: "単語カードに 10 枚答える" })).toBeTruthy()
    })

    it("予定が無ければ、1024px 未満の開閉は単語の復習だけにする", () => {
      renderPanel({ vocabularyDueCount: 3, weeklyPlan: null })

      const details = screen.getByText("単語の復習").closest("details")
      if (!details) throw new Error("開閉がありません")
      expect(within(details).getByRole("link", { name: "復習する" })).toBeTruthy()
      expect(within(details).queryByText("今週の予定", { selector: "dt" })).toBeNull()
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

    it("今週のミッションが null なら、ミッションの行を出さず、開閉の見出しは予定と単語の復習のまま", () => {
      renderPanel({ weeklyMission: null, weeklyPlan: buildWeeklyPlan() })

      expect(screen.queryByText("今週のミッション", { selector: "dt" })).toBeNull()
      expect(screen.getByText("今週の予定と単語の復習")).toBeTruthy()
    })

    it("予定を外した週でも今週の課題が決まっていれば、開閉をミッションと単語の復習にする", () => {
      renderPanel({ vocabularyDueCount: null, weeklyMission: WEEKLY_MISSION, weeklyPlan: null })

      expect(screen.getByText("今週のミッションと単語の復習").closest("details")).toBeTruthy()
    })

    it("予定が無く復習の枚数も取れなかったときは、中身の無い開閉を出さない", () => {
      renderPanel({ vocabularyDueCount: null, weeklyPlan: null })

      expect(document.querySelector("details")).toBeNull()
    })

    it("復習の枚数が取れなかったときは、単語の復習の行を出さない", () => {
      renderPanel({ vocabularyDueCount: null })

      expect(screen.queryByText("今日の単語の復習", { selector: "dt" })).toBeNull()
    })
  })
})
