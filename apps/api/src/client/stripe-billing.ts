import Stripe from "stripe"

import { type BillingInterval, isSubscriptionStatus, type SubscriptionStatus } from "@repo/domain"

/**
 * Stripe の購読の、tech-english が使う項目。期間は購読の項目（1 つだけ）の今の請求の期間
 */
export type StripeSubscriptionSnapshot = {
  id: string
  /**
   * cancel_at_period_end か cancel_at（どちらも解約の予約）があれば true
   */
  cancelAtPeriodEnd: boolean
  currentPeriodEnd: Date
  currentPeriodStart: Date
  customerId: string
  status: SubscriptionStatus
  trialEnd: Date | null
  trialStart: Date | null
}

/**
 * 署名を確かめた webhook のイベントの、tech-english が使う項目。購読を書き換えないイベントでは customerId と subscriptionId が null
 */
export type StripeWebhookEvent = {
  id: string
  customerId: string | null
  subscriptionId: string | null
  type: string
}

export type CreateCheckoutSessionInput = {
  cancelUrl: string
  customerId: string
  interval: BillingInterval
  /**
   * 申し込みのボタンの上に出す文
   */
  submitMessage: string
  successUrl: string
  /**
   * 規約への同意のチェックボックスの文（Markdown のリンクを書ける）
   */
  termsOfServiceMessage: string
  /**
   * null なら無料体験を付けない
   */
  trialEndsAt: Date | null
  userId: number
}

export interface IStripeBillingClient {
  /**
   * 顧客の終わっていない購読（canceled・incomplete_expired 以外）を、すべて即時に解約する。Stripe の呼び出しに失敗したら throw する
   */
  cancelUnfinishedSubscriptions(customerId: string): Promise<void>
  /**
   * 購読の申し込みの Checkout Session を作り、その画面の URL を返す。規約への同意を必須にし、trialEndsAt があれば無料体験を付ける
   */
  createCheckoutSessionUrl(input: CreateCheckoutSessionInput): Promise<string>
  /**
   * ユーザーの Stripe の顧客を作り、顧客 ID を返す。同じユーザーで続けて呼んでも（24 時間の中なら）同じ顧客を返す
   */
  createCustomer(userId: number): Promise<string>
  /**
   * 顧客の Customer Portal（解約・カードの変更）の Session を作り、その画面の URL を返す
   */
  createPortalSessionUrl(input: { customerId: string, returnUrl: string }): Promise<string>
  /**
   * webhook の生の body と stripe-signature ヘッダの署名を確かめ、イベントを返す。署名が無い・違うときは null を返す
   */
  parseWebhookEvent(payload: Buffer, signature: string | undefined): StripeWebhookEvent | null
  /**
   * 購読を Stripe から読み、今の状態を返す。tech-english の知らない状態のときは throw する
   */
  retrieveSubscription(subscriptionId: string): Promise<StripeSubscriptionSnapshot>
}

/**
 * Stripe の返す ID か展開されたオブジェクトから ID を取り出す。無ければ null
 */
const findStripeId = (value: string | { id: string } | null | undefined): string | null => {
  if (value === null || value === undefined) return null
  return typeof value === "string" ? value : value.id
}

/**
 * イベントが書き換える購読と、その顧客の ID を返す。購読を書き換えないイベントの種類は、どちらも null
 */
const findEventSubscriptionReference = (event: Stripe.Event): Pick<StripeWebhookEvent, "customerId" | "subscriptionId"> => {
  if (event.type === "checkout.session.completed") {
    return { customerId: findStripeId(event.data.object.customer), subscriptionId: findStripeId(event.data.object.subscription) }
  }
  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    return { customerId: findStripeId(event.data.object.customer), subscriptionId: event.data.object.id }
  }
  if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
    return {
      customerId: findStripeId(event.data.object.customer),
      subscriptionId: findStripeId(event.data.object.parent?.subscription_details?.subscription),
    }
  }
  return { customerId: null, subscriptionId: null }
}

/**
 * Unix 時刻（秒）を Date にする。null は null のまま
 */
const convertUnixSecondsToDate = (seconds: number | null): Date | null => (seconds === null ? null : new Date(seconds * 1000))

export class StripeBillingClient implements IStripeBillingClient {
  private _priceIds: Record<BillingInterval, string>
  private _stripe: Stripe
  private _webhookSecret: string

  constructor(config: { priceIds: Record<BillingInterval, string>, secretKey: string, webhookSecret: string }) {
    /**
     * api は Lambda で 1 リクエストを 29 秒に収めるので、Stripe の既定（80 秒）より短く打ち切る
     */
    this._stripe = new Stripe(config.secretKey, { maxNetworkRetries: 1, timeout: 10_000 })
    this._priceIds = config.priceIds
    this._webhookSecret = config.webhookSecret
  }

  public async cancelUnfinishedSubscriptions(customerId: string): Promise<void> {
    for await (const subscription of this._stripe.subscriptions.list({ customer: customerId, status: "all" })) {
      if (subscription.status === "canceled" || subscription.status === "incomplete_expired") continue
      await this._stripe.subscriptions.cancel(subscription.id)
    }
  }

  public async createCheckoutSessionUrl(input: CreateCheckoutSessionInput): Promise<string> {
    const metadata = { user_id: String(input.userId) }
    const session = await this._stripe.checkout.sessions.create({
      cancel_url: input.cancelUrl,
      client_reference_id: String(input.userId),
      consent_collection: { terms_of_service: "required" },
      custom_text: {
        submit: { message: input.submitMessage },
        terms_of_service_acceptance: { message: input.termsOfServiceMessage },
      },
      customer: input.customerId,
      line_items: [{ price: this._priceIds[input.interval], quantity: 1 }],
      locale: "ja",
      metadata,
      mode: "subscription",
      subscription_data: {
        metadata,
        /**
         * trial_period_days でなく終わりの時刻で渡し、ボタンの上の文に書いた体験の終わりと Stripe の体験の終わりを一致させる
         */
        ...(input.trialEndsAt === null ? {} : { trial_end: Math.floor(input.trialEndsAt.getTime() / 1000) }),
      },
      success_url: input.successUrl,
    })
    if (session.url === null) throw new Error(`Checkout Session has no url: ${session.id}`)
    return session.url
  }

  public async createCustomer(userId: number): Promise<string> {
    const customer = await this._stripe.customers.create(
      { metadata: { user_id: String(userId) } },
      /**
       * 申し込みのボタンを続けて押されても顧客を 2 つ作らない
       */
      { idempotencyKey: `create-customer-user-${userId}` },
    )
    return customer.id
  }

  public async createPortalSessionUrl(input: { customerId: string, returnUrl: string }): Promise<string> {
    const session = await this._stripe.billingPortal.sessions.create({ customer: input.customerId, locale: "ja", return_url: input.returnUrl })
    return session.url
  }

  public parseWebhookEvent(payload: Buffer, signature: string | undefined): StripeWebhookEvent | null {
    if (signature === undefined) return null
    let event: Stripe.Event
    try {
      event = this._stripe.webhooks.constructEvent(payload, signature, this._webhookSecret)
    } catch (error) {
      if (error instanceof Stripe.errors.StripeSignatureVerificationError) return null
      throw error
    }
    return { id: event.id, type: event.type, ...findEventSubscriptionReference(event) }
  }

  public async retrieveSubscription(subscriptionId: string): Promise<StripeSubscriptionSnapshot> {
    const subscription = await this._stripe.subscriptions.retrieve(subscriptionId)
    if (!isSubscriptionStatus(subscription.status)) throw new Error(`Unknown subscription status: ${subscription.status}`)
    const [item] = subscription.items.data
    if (item === undefined) throw new Error(`Subscription has no item: ${subscription.id}`)
    return {
      id: subscription.id,
      cancelAtPeriodEnd: subscription.cancel_at_period_end || subscription.cancel_at !== null,
      currentPeriodEnd: new Date(item.current_period_end * 1000),
      currentPeriodStart: new Date(item.current_period_start * 1000),
      customerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
      status: subscription.status,
      trialEnd: convertUnixSecondsToDate(subscription.trial_end),
      trialStart: convertUnixSecondsToDate(subscription.trial_start),
    }
  }
}
