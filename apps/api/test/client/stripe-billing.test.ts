import Stripe from "stripe"

import { StripeBillingClient } from "../../src/client/stripe-billing"

/**
 * テストの鍵で client を作り、中の Stripe の Checkout Session の API（一覧・閉じる・読む）を差し替えられるように返す
 */
const setup = () => {
  const client = new StripeBillingClient({
    priceIds: { month: "price_month_test", year: "price_year_test" },
    secretKey: "sk_test_dummy",
    webhookSecret: "whsec_test_secret",
  })
  const { checkout } = (client as unknown as { _stripe: Stripe })._stripe
  return { client, sessions: checkout.sessions }
}

/**
 * Session の ID の並びを、Stripe の一覧の API と同じく for await で読めるものにする
 */
const listSessions = (ids: string[]): AsyncGenerator<{ id: string }> =>
  (async function* () {
    for (const id of ids) yield { id }
  })()

/**
 * Stripe が open でない Session を閉じようとしたときに返す、リクエストの誤りのエラーを作る
 */
const buildNotExpirableError = () => new Stripe.errors.StripeInvalidRequestError({ message: "Checkout Session is not open", type: "invalid_request_error" })

afterEach(() => {
  vi.restoreAllMocks()
})

describe("StripeBillingClient.expireOpenCheckoutSessions", () => {
  describe("正常系", () => {
    it("一覧を取った後に完了して閉じられない Session は飛ばし、残りの Session を閉じる", async () => {
      const { client, sessions } = setup()
      vi.spyOn(sessions, "list").mockReturnValue(listSessions(["cs_completed", "cs_open"]) as never)
      const expire = vi.spyOn(sessions, "expire").mockImplementation(async (id) => {
        if (id === "cs_completed") throw buildNotExpirableError()
        return { id, status: "expired" } as never
      })
      vi.spyOn(sessions, "retrieve").mockResolvedValue({ id: "cs_completed", status: "complete" } as never)

      await client.expireOpenCheckoutSessions("cus_test")

      expect(expire.mock.calls.map(([id]) => id)).toEqual(["cs_completed", "cs_open"])
    })
  })

  describe("異常系", () => {
    it("閉じられなかった Session がまだ open なら、エラーをそのまま返す", async () => {
      const { client, sessions } = setup()
      vi.spyOn(sessions, "list").mockReturnValue(listSessions(["cs_open"]) as never)
      vi.spyOn(sessions, "expire").mockRejectedValue(buildNotExpirableError())
      vi.spyOn(sessions, "retrieve").mockResolvedValue({ id: "cs_open", status: "open" } as never)

      await expect(client.expireOpenCheckoutSessions("cus_test")).rejects.toBeInstanceOf(Stripe.errors.StripeInvalidRequestError)
    })
  })
})
