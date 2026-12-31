import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { StartCheckoutState } from "@/app/(with-nav)/settings/plan/checkout/actions"
import { CheckoutConfirmationForm } from "@/components/features/billing/CheckoutConfirmationForm"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

const { assignLocation, reloadLocation, startCheckoutAction } = vi.hoisted(() => ({
  assignLocation: vi.fn(),
  reloadLocation: vi.fn(),
  startCheckoutAction: vi.fn(),
}))

vi.mock("@/app/(with-nav)/settings/plan/checkout/actions", () => ({ startCheckoutAction }))
vi.mock("@/components/features/billing/browser-location", () => ({ assignLocation, reloadLocation }))

const OPENED_AT = "2027-01-01T05:32:10.000Z"

const CREATED_CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_test_a1"

/**
 * 2027-01-01 14:32:10（東京）に開いた、年額で体験ありの最終確認画面を描く
 */
const renderYearlyTrialForm = () =>
  render(<CheckoutConfirmationForm interval="year" isYearlyTrialAvailable openedAt={OPENED_AT} timeZone="Asia/Tokyo" />)

describe("CheckoutConfirmationForm", () => {
  let resolvePendingAction: ((state: StartCheckoutState) => void) | null = null

  beforeEach(() => {
    assignLocation.mockReset()
    reloadLocation.mockReset()
    startCheckoutAction.mockReset()
    /**
     * 表の時計は端末の時刻で進むので、日時だけを開いた時刻に止める（タイマーは止めない）
     */
    vi.useFakeTimers({ now: new Date(OPENED_AT), toFake: ["Date"] })
  })

  afterEach(() => {
    /**
     * 終わらない action を残すと、React が後のテストの transition を画面に出さないので、テストが途中で落ちても終わらせる
     */
    const resolveAction = resolvePendingAction
    resolvePendingAction = null
    if (resolveAction !== null) act(() => resolveAction({ failure: "error", status: "failed" }))
    vi.useRealTimers()
  })

  describe("正常系", () => {
    it("申し込みの内容の表を、同意とボタンより前に並べる", () => {
      renderYearlyTrialForm()
      const terms = screen.getByLabelText("お申し込みの内容")
      const button = screen.getByRole("button", { name: "Stripe の支払い画面へ進む" })

      expect(["プラン", "契約の期間", "料金", "支払いの時期と方法", "使い始め", "申し込みの期間", "解約"].every(label => terms.textContent?.includes(label))).toBe(true)
      expect(terms.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(terms.compareDocumentPosition(screen.getByRole("checkbox")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it("文の中に無い特定商取引法に基づく表記のリンクは押せる範囲を 44px に広げ、同意の文の中のリンクは広げない", () => {
      renderYearlyTrialForm()

      expect(screen.getByRole("link", { name: /特定商取引法に基づく表記/ }).className).toContain(TAP_TARGET_CLASS)
      expect(screen.getByRole("link", { name: /利用規約/ }).className).not.toContain(TAP_TARGET_CLASS)
    })

    it("申し込みが確定するボタンとして、Stripe の支払い画面のボタンの名前（体験ありでも「登録」）を出す", () => {
      renderYearlyTrialForm()

      expect(screen.getByText(/「登録」を押すと申し込みが確定します/)).toBeTruthy()
    })

    it("同意は最初は外れていてボタンを押せず、キーボードで同意を入れると押せる", async () => {
      const user = userEvent.setup()
      renderYearlyTrialForm()
      const checkbox = screen.getByRole<HTMLInputElement>("checkbox")
      const button = screen.getByRole<HTMLButtonElement>("button", { name: "Stripe の支払い画面へ進む" })
      expect(checkbox.checked).toBe(false)
      expect(button.disabled).toBe(true)

      checkbox.focus()
      await user.keyboard(" ")

      expect(checkbox.checked).toBe(true)
      expect(button.disabled).toBe(false)
    })

    it("分が変わると、体験の終わりをその分の時刻で出し直す", () => {
      vi.useFakeTimers({ now: new Date(OPENED_AT) })
      renderYearlyTrialForm()
      expect(screen.getByLabelText("お申し込みの内容").textContent).toContain("2027年1月8日 15:32 に 7,800 円（税込）を請求します")

      act(() => {
        vi.advanceTimersByTime(50_000)
      })

      expect(screen.getByLabelText("お申し込みの内容").textContent).toContain("2027年1月8日 15:33 に 7,800 円（税込）を請求します")
    })

    it("開いた時刻より端末の今の分が進んでいれば（戻るで古い頁を描き直したとき）、描いた後に今の分で出す", () => {
      vi.useFakeTimers({ now: new Date("2027-01-01T05:35:20.000Z") })
      renderYearlyTrialForm()

      act(() => {
        vi.advanceTimersByTime(0)
      })

      expect(screen.getByLabelText("お申し込みの内容").textContent).toContain("2027年1月8日 15:35 に 7,800 円（税込）を請求します")

      act(() => {
        vi.advanceTimersByTime(40_000)
      })

      expect(screen.getByLabelText("お申し込みの内容").textContent).toContain("2027年1月8日 15:36 に 7,800 円（税込）を請求します")
    })

    it("押すと月額か年額と画面に出した体験の終わりを送り、結果を待つ間に続けて押しても 1 回だけ送る", async () => {
      startCheckoutAction.mockReturnValue(new Promise<StartCheckoutState>((resolve) => {
        resolvePendingAction = resolve
      }))
      const user = userEvent.setup()
      renderYearlyTrialForm()
      await user.click(screen.getByRole("checkbox"))

      await user.click(screen.getByRole("button", { name: "Stripe の支払い画面へ進む" }))
      await user.click(screen.getByRole("button", { name: "移動しています…" }))

      await waitFor(() => expect(startCheckoutAction).toHaveBeenCalledTimes(1))
      const formData = startCheckoutAction.mock.calls[0]?.[1] as FormData
      expect(formData.get("agreement")).toBe("on")
      expect(formData.get("interval")).toBe("year")
      expect(formData.get("quoted_trial_ends_at")).toBe("2027-01-08T06:32:10.000Z")
    })

    it("作った申し込みの内容が違えば、表をその内容に直して同意を外し、入れ直して押すとその申し込みの URL へ移り、2 つ目の申し込みは作らない", async () => {
      startCheckoutAction.mockResolvedValue({ hasTrial: false, status: "quote_changed", trialEndsAt: null, url: CREATED_CHECKOUT_URL })
      const user = userEvent.setup()
      renderYearlyTrialForm()
      await user.click(screen.getByRole("checkbox"))
      await user.click(screen.getByRole("button", { name: "Stripe の支払い画面へ進む" }))

      const notice = await screen.findByRole("alert")
      const button = screen.getByRole<HTMLButtonElement>("button", { name: "Stripe の支払い画面へ進む" })
      expect(notice.textContent).toContain("お申し込みの内容を、手続きを始めた時刻に合わせて直しました")
      expect(notice.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(screen.getByLabelText("お申し込みの内容").textContent).toContain("tech-english Pro（年額）")
      expect(screen.getByLabelText("お申し込みの内容").textContent).not.toContain("無料体験つき")
      expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(false)
      expect(button.disabled).toBe(true)

      await user.click(screen.getByRole("checkbox"))
      await user.click(button)

      expect(assignLocation).toHaveBeenCalledTimes(1)
      expect(assignLocation).toHaveBeenCalledWith(CREATED_CHECKOUT_URL)
      expect(startCheckoutAction).toHaveBeenCalledTimes(1)
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "移動しています…" }).disabled).toBe(true)
    })

    it("戻るで bfcache から戻されたら頁を読み込み直し、ふつうに開いたときは読み込み直さない", () => {
      renderYearlyTrialForm()

      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false }))
      expect(reloadLocation).not.toHaveBeenCalled()

      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))
      expect(reloadLocation).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("決済をつないでいなければ、受付をまだ始めていないことを出し、同意を残したままもう一度押せる", async () => {
      startCheckoutAction.mockResolvedValue({ failure: "billing_unavailable", status: "failed" })
      const user = userEvent.setup()
      renderYearlyTrialForm()
      await user.click(screen.getByRole("checkbox"))

      await user.click(screen.getByRole("button", { name: "Stripe の支払い画面へ進む" }))

      expect((await screen.findByRole("alert")).textContent).toBe("お支払いの受付は、まだ始めていません。料金はかかっていません。")
      expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(true)
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "Stripe の支払い画面へ進む" }).disabled).toBe(false)
    })
  })
})
