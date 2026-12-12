import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AvatarMenu } from "@/components/features/navigation/AvatarMenu"

const { logoutAction, pathname } = vi.hoisted(() => ({ logoutAction: vi.fn(), pathname: { current: "/vocabulary" } }))

vi.mock("@/features/auth/auth.actions", () => ({ logoutAction }))
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

/**
 * 名前が Alice で画像の無いアバターのメニューを、下に開く置き方で描く
 */
const renderMenu = () => render(<AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />)

describe("AvatarMenu", () => {
  beforeEach(() => {
    logoutAction.mockReset()
    pathname.current = "/vocabulary"
  })

  describe("正常系", () => {
    it("Tab でアバターに移り、Enter で開くと最初の項目にフォーカスする。Esc で閉じてアバターに戻す", async () => {
      const user = userEvent.setup()
      renderMenu()
      const button = screen.getByRole("button", { name: "アカウントのメニュー" })
      expect(button.getAttribute("aria-expanded")).toBe("false")

      await user.tab()
      await user.keyboard("{Enter}")

      expect(button.getAttribute("aria-expanded")).toBe("true")
      expect(screen.getByRole("menu", { name: "アカウント" })).toBeTruthy()
      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)

      await user.keyboard("{Escape}")

      expect(screen.queryByRole("menu")).toBeNull()
      expect(button.getAttribute("aria-expanded")).toBe("false")
      expect(button).toBe(document.activeElement)
    })

    it("Space でも開ける", async () => {
      const user = userEvent.setup()
      renderMenu()

      await user.tab()
      await user.keyboard(" ")

      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)
    })

    it("Tab と上下のキーで項目の間を回り、メニューの外に出ない", async () => {
      const user = userEvent.setup()
      renderMenu()
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))
      const settings = screen.getByRole("menuitem", { name: "設定" })
      const plan = screen.getByRole("menuitem", { name: "プラン" })
      const logout = screen.getByRole("menuitem", { name: "ログアウト" })
      const externalTransmission = screen.getByRole("menuitem", { name: "外部送信について" })

      await user.tab()
      expect(plan).toBe(document.activeElement)

      await user.tab()
      expect(logout).toBe(document.activeElement)

      await user.keyboard("{End}")
      expect(externalTransmission).toBe(document.activeElement)

      await user.tab()
      expect(settings).toBe(document.activeElement)

      await user.tab({ shift: true })
      expect(externalTransmission).toBe(document.activeElement)

      await user.keyboard("{ArrowDown}")
      expect(settings).toBe(document.activeElement)

      await user.keyboard("{ArrowUp}")
      expect(externalTransmission).toBe(document.activeElement)
    })

    it("ログアウトの下に、法務の 4 つの文書へのリンクを規約とポリシーのまとまりで並べる", async () => {
      const user = userEvent.setup()
      renderMenu()
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      const legalGroup = screen.getByRole("group", { name: "規約とポリシー" })
      expect(within(legalGroup).getAllByRole("menuitem").map(item => [item.textContent, item.getAttribute("href")])).toEqual([
        ["利用規約", "/legal/terms"],
        ["プライバシーポリシー", "/legal/privacy"],
        ["特定商取引法に基づく表記", "/legal/commerce-disclosure"],
        ["外部送信について", "/legal/external-transmission"],
      ])
      expect(screen.getAllByRole("menuitem").map(item => item.textContent)).toEqual([
        "設定",
        "プラン",
        "ログアウト",
        "利用規約",
        "プライバシーポリシー",
        "特定商取引法に基づく表記",
        "外部送信について",
      ])
    })

    it("設定を押すとメニューを閉じる", async () => {
      const user = userEvent.setup()
      renderMenu()
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      const settings = screen.getByRole("menuitem", { name: "設定" })
      expect(settings.getAttribute("href")).toBe("/settings")
      await user.click(settings)

      expect(screen.queryByRole("menu")).toBeNull()
    })

    it("プランは、アバターのメニューから来たことを付けてプランの頁へ移り、押すとメニューを閉じる", async () => {
      const user = userEvent.setup()
      renderMenu()
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      const plan = screen.getByRole("menuitem", { name: "プラン" })
      expect(plan.getAttribute("href")).toBe("/settings/plan?from=avatar_menu")
      await user.click(plan)

      expect(screen.queryByRole("menu")).toBeNull()
    })

    it("ログアウトは送信中の文言にし、もう一度押しても送らない", async () => {
      const user = userEvent.setup()
      let finishLogout: (() => void) | undefined
      logoutAction.mockImplementation(async () => new Promise<void>((resolve) => { finishLogout = resolve }))
      renderMenu()
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      await user.click(screen.getByRole("menuitem", { name: "ログアウト" }))
      const pendingItem = await screen.findByRole("menuitem", { name: "ログアウトしています…" })
      await user.click(pendingItem)

      expect(pendingItem.getAttribute("aria-busy")).toBe("true")
      expect(logoutAction).toHaveBeenCalledTimes(1)

      finishLogout?.()
      expect(await screen.findByRole("menuitem", { name: "ログアウト" })).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("メニューの外を押すと閉じ、フォーカスは押した所のまま動かさない", async () => {
      const user = userEvent.setup()
      render(
        <>
          <AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />
          <button type="button">外のボタン</button>
        </>,
      )
      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      const outside = screen.getByRole("button", { name: "外のボタン" })
      await user.click(outside)

      expect(screen.queryByRole("menu")).toBeNull()
      expect(outside).toBe(document.activeElement)
    })

    it("開いたままページが移ると（ブラウザの戻るなど）閉じ、Tab はメニューの外へ移る", async () => {
      const user = userEvent.setup()
      const { rerender } = renderMenu()
      const button = screen.getByRole("button", { name: "アカウントのメニュー" })
      await user.click(button)
      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)

      pathname.current = "/passages"
      rerender(<AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />)

      expect(screen.queryByRole("menu")).toBeNull()
      expect(button.getAttribute("aria-expanded")).toBe("false")
      expect(document.activeElement).toBe(document.body)
      await user.tab()
      expect(button).toBe(document.activeElement)
    })

    it("メニューの中の押せない所（名前）を押した後も、Tab で項目に戻り、Esc で閉じる", async () => {
      const user = userEvent.setup()
      renderMenu()
      const button = screen.getByRole("button", { name: "アカウントのメニュー" })
      await user.click(button)

      await user.click(screen.getByText("Alice"))
      await user.tab()
      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)

      await user.click(screen.getByText("Alice"))
      await user.keyboard("{Escape}")
      expect(screen.queryByRole("menu")).toBeNull()
      expect(button).toBe(document.activeElement)
    })

    it("名前が取れなかったときも、アバターのボタンとメニューは使える", async () => {
      const user = userEvent.setup()
      render(<AvatarMenu avatarUrl={null} name={null} placement="top" />)

      await user.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      expect(screen.getByRole("menuitem", { name: "設定" })).toBeTruthy()
      expect(screen.getByRole("menuitem", { name: "ログアウト" })).toBeTruthy()
    })
  })
})
