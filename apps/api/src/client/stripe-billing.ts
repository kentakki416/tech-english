import Stripe from "stripe"

import { BILLING_INTERVALS, type BillingInterval, isSubscriptionStatus, type SubscriptionStatus } from "@repo/domain"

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
  interval: BillingInterval
  status: SubscriptionStatus
  trialEnd: Date | null
  trialStart: Date | null
}

/**
 * 完了した Checkout Session の、tech-english が使う項目。subscription は Session でできた購読で、amount は次の請求の金額
 * （Price の 1 つあたりの金額 × 数。通貨の最小の単位で、円なら円）
 */
export type StripeCompletedCheckoutSession = {
  customerId: string | null
  subscription: StripeSubscriptionSnapshot & { amount: number, currency: string }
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
   * 購読の申し込みの Checkout Session を作り、その画面の URL を返す。規約への同意を必須にし、trialEndsAt があれば無料体験を付ける。
   * Session は作ってから CHECKOUT_SESSION_LIFETIME_MINUTES 分で閉じる
   */
  createCheckoutSessionUrl(input: CreateCheckoutSessionInput): Promise<string>
  /**
   * ユーザーの Stripe の顧客を作り、顧客 ID を返す。同じユーザー（ID と作った時刻が同じ）で続けて呼んでも（24 時間の中なら）同じ顧客を返す
   */
  createCustomer(user: { createdAt: Date, id: number }): Promise<string>
  /**
   * 顧客の Customer Portal（解約・カードの変更）の Session を作り、その画面の URL を返す
   */
  createPortalSessionUrl(input: { customerId: string, returnUrl: string }): Promise<string>
  /**
   * 顧客の開いている（open の）Checkout Session を、すべて閉じて完了できなくする。閉じる前に完了・期限切れになった Session は飛ばす。
   * Stripe の呼び出しに失敗したら throw する
   */
  expireOpenCheckoutSessions(customerId: string): Promise<void>
  /**
   * 顧客のすべての購読（終わったものも含む）の状態と体験の始まり（体験の無い購読は null）を返す。tech-english の知らない状態があれば throw する
   */
  listSubscriptions(customerId: string): Promise<Pick<StripeSubscriptionSnapshot, "status" | "trialStart">[]>
  /**
   * webhook の生の body と stripe-signature ヘッダの署名を確かめ、イベントを返す。署名が無い・違うときは null を返す
   */
  parseWebhookEvent(payload: Buffer, signature: string | undefined): StripeWebhookEvent | null
  /**
   * 完了した Checkout Session とその購読を Stripe から読んで返す。Session が無い・完了していない・購読ができていないときは null
   */
  retrieveCompletedCheckoutSession(sessionId: string): Promise<StripeCompletedCheckoutSession | null>
  /**
   * 購読を Stripe から読み、今の状態を返す。再試行せず、SUBSCRIPTION_RETRIEVE_TIMEOUT_MS ミリ秒で打ち切って throw する。
   * tech-english の知らない状態・支払いの期間の単位のときも throw する
   */
  retrieveSubscription(subscriptionId: string): Promise<StripeSubscriptionSnapshot>
}

/**
 * 申し込みの Checkout Session を開いておける分数。Stripe が受けるのは 30 分から 24 時間で、時計のずれで 30 分を割らないよう余裕を持たせる
 */
const CHECKOUT_SESSION_LIFETIME_MINUTES = 60

const SUBSCRIPTION_RETRIEVE_TIMEOUT_MS = 5_000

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

/**
 * 購読の項目（1 つだけ）を返す。項目が無ければ throw する
 */
const findSubscriptionItem = (subscription: Stripe.Subscription): Stripe.SubscriptionItem => {
  const [item] = subscription.items.data
  if (item === undefined) throw new Error(`Subscription has no item: ${subscription.id}`)
  return item
}

/**
 * Stripe の購読を、tech-english が使う項目（StripeSubscriptionSnapshot）に写す。知らない状態・支払いの期間の単位なら throw する
 */
const convertSubscriptionToSnapshot = (subscription: Stripe.Subscription): StripeSubscriptionSnapshot => {
  if (!isSubscriptionStatus(subscription.status)) throw new Error(`Unknown subscription status: ${subscription.status}`)
  const item = findSubscriptionItem(subscription)
  const interval = BILLING_INTERVALS.find((value) => value === item.price.recurring?.interval)
  if (interval === undefined) throw new Error(`Unsupported billing interval: ${subscription.id}`)
  return {
    id: subscription.id,
    cancelAtPeriodEnd: subscription.cancel_at_period_end || subscription.cancel_at !== null,
    currentPeriodEnd: new Date(item.current_period_end * 1000),
    currentPeriodStart: new Date(item.current_period_start * 1000),
    customerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
    interval,
    status: subscription.status,
    trialEnd: convertUnixSecondsToDate(subscription.trial_end),
    trialStart: convertUnixSecondsToDate(subscription.trial_start),
  }
}

export class StripeBillingClient implements IStripeBillingClient {
  private _priceIds: Record<BillingInterval, string>
  private _stripe: Stripe
  private _webhookSecret: string

  constructor(config: { priceIds: Record<BillingInterval, string>, secretKey: string, webhookSecret: string }) {
    /**
     * api は Lambda で 1 リクエストを 29 秒に収める。1 つの API の中で Stripe を直列に 5 回ほど呼んでも収まるよう、
     * Stripe の既定（80 秒）より短く打ち切り、再試行もしない
     */
    this._stripe = new Stripe(config.secretKey, { maxNetworkRetries: 0, timeout: 4_000 })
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
      expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_SESSION_LIFETIME_MINUTES * 60,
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

  public async createCustomer(user: { createdAt: Date, id: number }): Promise<string> {
    const customer = await this._stripe.customers.create(
      { metadata: { user_id: String(user.id) } },
      /**
       * 申し込みのボタンを続けて押されても顧客を 2 つ作らない。ユーザー ID だけだと、同じ Stripe のアカウントを使うほかの環境
       * （ほかの DB）の同じ ID のユーザーと鍵が重なり、その人の顧客を返してしまうので、ユーザーを作った時刻も入れる
       */
      { idempotencyKey: `create-customer-user-${user.id}-${user.createdAt.getTime()}` },
    )
    return customer.id
  }

  public async createPortalSessionUrl(input: { customerId: string, returnUrl: string }): Promise<string> {
    const session = await this._stripe.billingPortal.sessions.create({ customer: input.customerId, locale: "ja", return_url: input.returnUrl })
    return session.url
  }

  public async expireOpenCheckoutSessions(customerId: string): Promise<void> {
    for await (const session of this._stripe.checkout.sessions.list({ customer: customerId, status: "open" })) {
      try {
        await this._stripe.checkout.sessions.expire(session.id)
      } catch (error) {
        /**
         * 一覧を取った後に完了・期限切れになった Session は閉じられずエラーになる。Stripe はこのエラーのコードを公開していないので、
         * 読み直して open でなくなっていれば閉じる必要が無いとして先へ進み、まだ open ならエラーのまま返す
         */
        if (!(error instanceof Stripe.errors.StripeInvalidRequestError)) throw error
        const latestSession = await this._stripe.checkout.sessions.retrieve(session.id)
        if (latestSession.status === "open") throw error
      }
    }
  }

  public async listSubscriptions(customerId: string): Promise<Pick<StripeSubscriptionSnapshot, "status" | "trialStart">[]> {
    const subscriptions: Pick<StripeSubscriptionSnapshot, "status" | "trialStart">[] = []
    for await (const subscription of this._stripe.subscriptions.list({ customer: customerId, status: "all" })) {
      if (!isSubscriptionStatus(subscription.status)) throw new Error(`Unknown subscription status: ${subscription.status}`)
      subscriptions.push({ status: subscription.status, trialStart: convertUnixSecondsToDate(subscription.trial_start) })
    }
    return subscriptions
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

  public async retrieveCompletedCheckoutSession(sessionId: string): Promise<StripeCompletedCheckoutSession | null> {
    let session: Stripe.Checkout.Session
    try {
      session = await this._stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription"] })
    } catch (error) {
      if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "resource_missing") return null
      throw error
    }
    if (session.status !== "complete" || session.subscription === null || typeof session.subscription === "string") return null
    const { price, quantity } = findSubscriptionItem(session.subscription)
    if (price.unit_amount === null) throw new Error(`Price has no unit amount: ${price.id}`)
    return {
      customerId: findStripeId(session.customer),
      subscription: {
        ...convertSubscriptionToSnapshot(session.subscription),
        amount: price.unit_amount * (quantity ?? 1),
        currency: price.currency,
      },
    }
  }

  public async retrieveSubscription(subscriptionId: string): Promise<StripeSubscriptionSnapshot> {
    const subscription = await this._stripe.subscriptions.retrieve(
      subscriptionId,
      {},
      { maxNetworkRetries: 0, timeout: SUBSCRIPTION_RETRIEVE_TIMEOUT_MS },
    )
    return convertSubscriptionToSnapshot(subscription)
  }
}
