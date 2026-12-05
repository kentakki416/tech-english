import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { NavLinks } from "@/components/features/navigation/NavLinks"

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/" } }))

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

const LABELS = ["ホーム", "読解", "単語", "文法", "進捗"]

const findCurrentLinks = (): HTMLElement[] =>
  screen.getAllByRole("link").filter(link => link.getAttribute("aria-current") === "page")

describe("NavLinks", () => {
  beforeEach(() => {
    pathname.current = "/"
  })

  describe("正常系", () => {
    it.each(["bottom", "side"] as const)("%s：5 つの項目を、アイコンだけの幅でもラベルの名前で読み上げる", (layout) => {
      render(<NavLinks layout={layout} />)

      const links = within(screen.getByRole("list")).getAllByRole("link")
      expect(links.map(link => link.textContent)).toEqual(LABELS)
      expect(screen.getByRole("link", { name: "読解" }).getAttribute("href")).toBe("/passages")
      expect(screen.getByRole("link", { name: "進捗" }).getAttribute("href")).toBe("/progress")
    })

    it("開始確認（/passages/42）では読解だけに今いる印を付ける", () => {
      pathname.current = "/passages/42"
      render(<NavLinks layout="side" />)

      expect(findCurrentLinks()).toEqual([screen.getByRole("link", { name: "読解" })])
    })

    it("学習履歴（/progress/history）では進捗に今いる印を付ける", () => {
      pathname.current = "/progress/history"
      render(<NavLinks layout="bottom" />)

      expect(findCurrentLinks()).toEqual([screen.getByRole("link", { name: "進捗" })])
    })

    it("デザインの見本を出すときは、5 つの項目の後ろに足し、その下の URL で今いる印を付ける", () => {
      pathname.current = "/design"
      render(<NavLinks isDesignGalleryShown layout="side" />)

      const links = within(screen.getByRole("list")).getAllByRole("link")
      expect(links.map(link => link.textContent)).toEqual([...LABELS, "デザイン"])
      expect(findCurrentLinks()).toEqual([screen.getByRole("link", { name: "デザイン" })])
    })

    it("Tab で項目を上から順に移る", async () => {
      const user = userEvent.setup()
      render(<NavLinks layout="side" />)

      for (const label of LABELS) {
        await user.tab()
        expect(screen.getByRole("link", { name: label })).toBe(document.activeElement)
      }
    })
  })

  describe("異常系", () => {
    it("設定ではどの項目にも今いる印を付けない", () => {
      pathname.current = "/settings"
      render(<NavLinks layout="side" />)

      expect(findCurrentLinks()).toEqual([])
    })
  })
})
