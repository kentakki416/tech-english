import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { WelcomeFormState } from "@/app/welcome/actions"
import { WelcomeSetup } from "@/components/features/welcome/WelcomeSetup"

/**
 * 保存と飛ばすの action をモックにして初回の設定を描き、user とモックを返す
 */
const renderWelcomeSetup = () => {
  const user = userEvent.setup()
  const saveAction = vi.fn(async (_prev: WelcomeFormState, _formData: FormData): Promise<WelcomeFormState> => ({ message: null }))
  const skipAction = vi.fn(async (_prev: WelcomeFormState, _formData: FormData): Promise<WelcomeFormState> => ({ message: null }))
  render(<WelcomeSetup saveAction={saveAction} skipAction={skipAction} />)
  return { saveAction, skipAction, user }
}

describe("WelcomeSetup", () => {
  describe("正常系", () => {
    it("「続ける」で曜日の画面に移って問いかけへフォーカスを移し、押しただけでは保存しない", async () => {
      const { saveAction, user } = renderWelcomeSetup()

      await user.click(screen.getByRole("button", { name: "続ける" }))

      expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "どの曜日に学びますか？" }))
      expect(screen.queryByRole("radio", { name: "10 分（ふつう）" })).toBeNull()
      expect(saveAction).not.toHaveBeenCalled()
    })

    it("「はじめる」で、1 つ目の画面で選んだ分数と、2 つ目の画面で選んだ曜日を送る", async () => {
      const { saveAction, user } = renderWelcomeSetup()

      await user.click(screen.getByRole("radio", { name: "15 分（しっかり）" }))
      await user.click(screen.getByRole("button", { name: "続ける" }))
      await user.click(screen.getByRole("checkbox", { name: "土曜日" }))
      await user.click(screen.getByRole("checkbox", { name: "日曜日" }))
      expect(screen.getByText("週に 75 分（5 日 × 15 分）")).toBeTruthy()
      await user.click(screen.getByRole("button", { name: "はじめる" }))

      await waitFor(() => expect(saveAction).toHaveBeenCalledTimes(1))
      const formData = saveAction.mock.calls[0]?.[1]
      expect(formData?.get("daily_minutes")).toBe("15")
      expect(formData?.getAll("study_weekday")).toEqual(["mon", "tue", "wed", "thu", "fri"])
    })

    it("戻るボタンで分数の画面に戻り、選んだ分数はそのまま残る", async () => {
      const { user } = renderWelcomeSetup()

      await user.click(screen.getByRole("radio", { name: "30 分（じっくり）" }))
      await user.click(screen.getByRole("button", { name: "続ける" }))
      await user.click(screen.getByRole("button", { name: "前の質問に戻る" }))

      expect(screen.getByRole<HTMLInputElement>("radio", { name: "30 分（じっくり）" }).checked).toBe(true)
    })
  })

  describe("異常系", () => {
    it("曜日を全部外すと「はじめる」を押せなくし、曜日を選ぶよう伝える", async () => {
      const { user } = renderWelcomeSetup()

      await user.click(screen.getByRole("button", { name: "続ける" }))
      for (const name of ["月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日", "日曜日"]) {
        await user.click(screen.getByRole("checkbox", { name }))
      }

      expect(screen.getByRole<HTMLButtonElement>("button", { name: "はじめる" }).disabled).toBe(true)
      expect(screen.getByText("学ぶ曜日を 1 つ以上選んでください。")).toBeTruthy()
    })
  })
})
