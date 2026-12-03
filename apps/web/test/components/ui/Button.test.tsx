import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { Button, ButtonLink, buildButtonClassName } from "@/components/ui/Button"

describe("Button", () => {
  describe("正常系", () => {
    it("type を渡さなければ button にする（form の中で意図せず送信しない）", () => {
      render(<Button>保存</Button>)

      expect(screen.getByRole("button", { name: "保存" }).getAttribute("type")).toBe("button")
    })

    it("Tab でフォーカスが移り、Enter と Space で押せる", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<Button onClick={onClick}>提出する</Button>)

      await user.tab()
      expect(screen.getByRole("button", { name: "提出する" })).toBe(document.activeElement)

      await user.keyboard("{Enter}")
      await user.keyboard(" ")
      expect(onClick).toHaveBeenCalledTimes(2)
    })

    it("送信中は押せず、読み上げに送信中と伝える", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<Button isBusy onClick={onClick}>提出しています…</Button>)

      const button = screen.getByRole("button", { name: "提出しています…" })
      await user.click(button)

      expect(onClick).not.toHaveBeenCalled()
      expect(button.hasAttribute("disabled")).toBe(true)
      expect(button.getAttribute("aria-busy")).toBe("true")
    })

    it("送信中でなければ aria-busy を付けない", () => {
      render(<Button>提出する</Button>)

      expect(screen.getByRole("button", { name: "提出する" }).hasAttribute("aria-busy")).toBe(false)
    })
  })

  describe("異常系", () => {
    it("無効のときは押しても何も起きず、Tab でも止まらない", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(
        <>
          <Button disabled onClick={onClick}>ランダムに 1 問解く</Button>
          <Button>次へ</Button>
        </>,
      )

      await user.click(screen.getByRole("button", { name: "ランダムに 1 問解く" }))
      await user.tab()

      expect(onClick).not.toHaveBeenCalled()
      expect(screen.getByRole("button", { name: "次へ" })).toBe(document.activeElement)
    })
  })
})

describe("ButtonLink", () => {
  describe("正常系", () => {
    it("リンクとして描き、Tab でフォーカスが移る", async () => {
      const user = userEvent.setup()
      render(<ButtonLink href="/passages">問題一覧</ButtonLink>)

      await user.tab()

      const link = screen.getByRole("link", { name: "問題一覧" })
      expect(link.getAttribute("href")).toBe("/passages")
      expect(link).toBe(document.activeElement)
    })
  })
})

describe("buildButtonClassName", () => {
  describe("正常系", () => {
    it("無効のときは種類の地の色を付けない（無効の地と重ならないように）", () => {
      const className = buildButtonClassName({ isDisabled: true, variant: "primary" })

      expect(className).toContain("bg-raised")
      expect(className).not.toContain("bg-primary")
    })

    it("無効のときは押して沈む動きを付けない", () => {
      expect(buildButtonClassName({ isDisabled: true, variant: "secondary" })).not.toContain("active:translate-y-(--lip)")
    })

    it("控えめのボタンには厚みを付けない", () => {
      expect(buildButtonClassName({ variant: "ghost" })).not.toContain("mb-(--lip)")
    })

    it("送信中は種類の色のまま待つ見た目にする", () => {
      const className = buildButtonClassName({ isBusy: true, variant: "primary" })

      expect(className).toContain("bg-primary")
      expect(className).toContain("cursor-wait")
    })

    it("幅いっぱいを指定したときだけ w-full を付ける", () => {
      expect(buildButtonClassName({ isBlock: true })).toContain("w-full")
      expect(buildButtonClassName()).not.toContain("w-full")
    })
  })
})
