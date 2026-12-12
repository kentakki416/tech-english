import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { CharacterMotionSwitch } from "@/components/features/character-motion/CharacterMotionSwitch"
import { CharacterMotionProvider } from "@/components/ui/character-motion"

describe("CharacterMotionSwitch", () => {
  describe("正常系", () => {
    it("今の設定を「キャラクターの動きを止める」のスイッチのオン・オフで出す", () => {
      render(
        <CharacterMotionProvider isStopped>
          <CharacterMotionSwitch action={vi.fn()} />
        </CharacterMotionProvider>,
      )

      expect(screen.getByRole<HTMLInputElement>("switch", { name: "キャラクターの動きを止める" }).checked).toBe(true)
    })

    it("短い演出は残ることの注記を、スイッチの説明として読み上げる", () => {
      render(<CharacterMotionSwitch action={vi.fn()} />)

      const noteId = screen.getByRole("switch", { name: "キャラクターの動きを止める" }).getAttribute("aria-describedby") ?? ""
      expect(document.getElementById(noteId)?.textContent)
        .toBe("跳ねるなどの 1.5 秒以内の演出は残ります。演出も止めるときは、端末の「動きを減らす」をオンにしてください。")
    })

    it("オンに切り替えると action に true を送り、保存できたら知らせる", async () => {
      const action = vi.fn(async () => ({ status: "saved" as const }))
      render(
        <CharacterMotionProvider isStopped={false}>
          <CharacterMotionSwitch action={action} />
        </CharacterMotionProvider>,
      )

      await userEvent.click(screen.getByRole("switch", { name: "キャラクターの動きを止める" }))

      expect(action).toHaveBeenCalledWith(true)
      expect((await screen.findByRole("status")).textContent).toBe("保存しました")
    })

    it("キーボードの Space でも切り替えられる", async () => {
      const action = vi.fn(async () => ({ status: "saved" as const }))
      render(
        <CharacterMotionProvider isStopped>
          <CharacterMotionSwitch action={action} />
        </CharacterMotionProvider>,
      )

      screen.getByRole("switch", { name: "キャラクターの動きを止める" }).focus()
      await userEvent.keyboard(" ")

      expect(action).toHaveBeenCalledWith(false)
    })
  })

  describe("異常系", () => {
    it("保存に失敗したら失敗の文を出し、スイッチを切り替える前に戻す", async () => {
      const action = vi.fn(async () => ({ status: "error" as const }))
      render(
        <CharacterMotionProvider isStopped={false}>
          <CharacterMotionSwitch action={action} />
        </CharacterMotionProvider>,
      )

      await userEvent.click(screen.getByRole("switch", { name: "キャラクターの動きを止める" }))

      expect((await screen.findByRole("alert")).textContent).toBe("保存に失敗しました。時間をおいて再度お試しください。")
      expect(screen.getByRole<HTMLInputElement>("switch", { name: "キャラクターの動きを止める" }).checked).toBe(false)
    })

    it("通信に失敗して action が reject しても、失敗の文を出して画面を残す", async () => {
      const action = vi.fn(async () => {
        throw new Error("network")
      })
      render(
        <CharacterMotionProvider isStopped={false}>
          <CharacterMotionSwitch action={action} />
        </CharacterMotionProvider>,
      )

      await userEvent.click(screen.getByRole("switch", { name: "キャラクターの動きを止める" }))

      expect((await screen.findByRole("alert")).textContent).toBe("保存に失敗しました。時間をおいて再度お試しください。")
      expect(screen.getByRole("switch", { name: "キャラクターの動きを止める" })).toBeTruthy()
    })
  })
})
