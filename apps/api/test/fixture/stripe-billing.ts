import Stripe from "stripe"

import { type IStripeBillingClient, StripeBillingClient, type StripeSubscriptionSnapshot } from "../../src/client/stripe-billing"

/**
 * テストの webhook の署名の鍵（Stripe には送らない）
 */
export const TEST_STRIPE_WEBHOOK_SECRET = "whsec_test_secret"

/**
 * IStripeBillingClient のメソッドを vi.fn にしたモックを作る。顧客の購読の状態は既定で空（購読が無い）で、
 * ほかの戻り値は決めていないので、テストごとに mockResolvedValue で決める
 */
export const createMockStripeBillingClient = () => ({
  cancelUnfinishedSubscriptions: vi.fn<IStripeBillingClient["cancelUnfinishedSubscriptions"]>(),
  createCheckoutSessionUrl: vi.fn<IStripeBillingClient["createCheckoutSessionUrl"]>(),
  createCustomer: vi.fn<IStripeBillingClient["createCustomer"]>(),
  createPortalSessionUrl: vi.fn<IStripeBillingClient["createPortalSessionUrl"]>(),
  expireOpenCheckoutSessions: vi.fn<IStripeBillingClient["expireOpenCheckoutSessions"]>(),
  listSubscriptionStatuses: vi.fn<IStripeBillingClient["listSubscriptionStatuses"]>().mockResolvedValue([]),
  parseWebhookEvent: vi.fn<IStripeBillingClient["parseWebhookEvent"]>(),
  retrieveCompletedCheckoutSession: vi.fn<IStripeBillingClient["retrieveCompletedCheckoutSession"]>(),
  retrieveSubscription: vi.fn<IStripeBillingClient["retrieveSubscription"]>(),
})

/**
 * 署名の検証だけは本物（TEST_STRIPE_WEBHOOK_SECRET で確かめる）で、Stripe の API を呼ぶ retrieveSubscription をモックにした client を作る
 */
export const createWebhookTestStripeBillingClient = () => {
  const client = new StripeBillingClient({
    priceIds: { month: "price_month_test", year: "price_year_test" },
    secretKey: "sk_test_dummy",
    webhookSecret: TEST_STRIPE_WEBHOOK_SECRET,
  })
  const retrieveSubscription = vi.spyOn(client, "retrieveSubscription")
  return { client, retrieveSubscription }
}

/**
 * Stripe の webhook のイベントの JSON と、TEST_STRIPE_WEBHOOK_SECRET で作った stripe-signature ヘッダを返す
 */
export const buildSignedStripeEvent = (event: { id: string, object: Record<string, unknown>, type: string }): { payload: string, signature: string } => {
  const payload = JSON.stringify({
    id: event.id,
    api_version: "2026-11-18.endive",
    created: 1_765_000_000,
    data: { object: event.object },
    livemode: false,
    object: "event",
    type: event.type,
  })
  return { payload, signature: Stripe.webhooks.generateTestHeaderString({ payload, secret: TEST_STRIPE_WEBHOOK_SECRET }) }
}

/**
 * 顧客 cus_test の購読 sub_test の Stripe の状態（2026-12-01 から 2027-01-01 の月額の active）を作り、overrides の項目で上書きする
 */
export const buildStripeSubscriptionSnapshot = (overrides: Partial<StripeSubscriptionSnapshot> = {}): StripeSubscriptionSnapshot => ({
  id: "sub_test",
  cancelAtPeriodEnd: false,
  currentPeriodEnd: new Date("2027-01-01T00:00:00.000Z"),
  currentPeriodStart: new Date("2026-12-01T00:00:00.000Z"),
  customerId: "cus_test",
  interval: "month",
  status: "active",
  trialEnd: null,
  trialStart: null,
  ...overrides,
})
