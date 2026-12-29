import {
  type BillingInterval,
  CHECKOUT_BLOCK_ERROR_CODES,
  type CheckoutBlockReason,
  decideCheckoutTrialEndsAt,
  findCheckoutBlockReason,
  isSamePlanPeriod,
  isSubscriptionOngoing,
  resolvePlan,
  shouldSyncStripeSubscription,
} from "@repo/domain"
import {
  badRequestError,
  conflictError,
  err,
  notFoundError,
  ok,
  Result,
  serviceUnavailableError,
  unauthorizedError,
} from "@repo/errors"
import { logger } from "@repo/logger"

import type { IStripeBillingClient, StripeCompletedCheckoutSession } from "../client/stripe-billing"
import { BILLING_USER_LOCK_TIMEOUT_MS } from "../const"
import { buildCheckoutText } from "../lib/checkout-text"
import type {
  StripeCustomerRepository,
  StripeWebhookEventRepository,
  TransactionRunner,
  UserPlanChangeRepository,
  UserRepository,
  UserSubscriptionRepository,
  UpsertUserSubscriptionInput,
} from "../repository"

/**
 * 決済をつないでいない（Stripe の env が無い）ことを表す 503 のエラーを作る
 */
const billingUnavailableError = () => serviceUnavailableError("Billing is not configured")

/**
 * 申し込み（Checkout）を始められない理由の 409 のエラーを作る（details[0].code が理由）
 */
const checkoutBlockedError = (reason: CheckoutBlockReason) =>
  conflictError("Checkout is not available", [{
    code: CHECKOUT_BLOCK_ERROR_CODES[reason],
    message: "A new subscription cannot be started now",
    path: [],
  }])

/**
 * 申し込み（Stripe Checkout）を始める。Checkout の画面の URL と、年額の無料体験を付けたか・その体験の終わり（無ければ null）を返す。
 * 顧客が無ければ Stripe に作って覚え、年額の体験は 1 人 1 回（体験を使った記録が DB にも Stripe の購読にも無いときだけ付ける）。
 * ユーザーの行をロックした中で、顧客の開いている Checkout を閉じ、Stripe の購読も見てから作る。完了の画面の URL には Session の ID が付く。
 * 決済をつないでいなければ 503、ユーザーが居なければ 401、全員 Pro の期間の中か手で付けた Pro の期間の中か支払いの続いている購読があれば 409（details[0].code が理由）
 */
export const createCheckoutSession = async (
  input: { interval: BillingInterval; userId: number },
  repo: {
    stripeCustomerRepository: StripeCustomerRepository
    transactionRunner: TransactionRunner
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { frontendUrl: string, now: Date, promoProUntil: Date | null, stripeBillingClient: IStripeBillingClient | null },
): Promise<Result<{ hasTrial: boolean, trialEndsAt: Date | null, url: string }>> => {
  const { userId } = input
  const { stripeBillingClient } = deps
  if (stripeBillingClient === null) return err(billingUnavailableError())

  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))

  const subscription = await repo.userSubscriptionRepository.findByUserId(userId)
  const blockReason = findCheckoutBlockReason({ isBillingEnabled: true, now: deps.now, promoProUntil: deps.promoProUntil, subscription })
  if (blockReason !== null) return err(checkoutBlockedError(blockReason))

  /**
   * 顧客はロックの前に作る。トランザクションの接続を持ったまま、顧客を書くための別の接続を待つと、同時の申し込みで pool が尽きて止まる
   */
  if (await repo.stripeCustomerRepository.findByUserId(userId, { fromPrimary: true }) === null) {
    await repo.stripeCustomerRepository.create({ stripeCustomerId: await stripeBillingClient.createCustomer(user), userId })
  }

  return repo.transactionRunner.run(async (tx): Promise<Result<{ hasTrial: boolean, trialEndsAt: Date | null, url: string }>> => {
    /**
     * 同じユーザーの申し込み同士と退会を 1 つずつ進める。同時に届いた申し込みも、後の方が先の方の Checkout を閉じてから作り、
     * 退会の後に Checkout が開くことも無い
     */
    if (!(await repo.userRepository.lockUser(userId, tx))) return err(unauthorizedError("User not found"))
    const customer = await repo.stripeCustomerRepository.findByUserId(userId, { tx })
    if (customer === null) return err(unauthorizedError("User not found"))
    /**
     * 購読の行と体験の記録は webhook で書くので、webhook が遅れている間は古い。Stripe の購読も見て、二重の申し込みと 2 回目の体験を防ぐ。
     * 先に開いている Checkout を閉じるのは、数えた後にほかのタブの Checkout が完了して購読が増えないようにするため
     */
    await stripeBillingClient.expireOpenCheckoutSessions(customer.stripeCustomerId)
    const stripeSubscriptions = await stripeBillingClient.listSubscriptions(customer.stripeCustomerId)
    if (stripeSubscriptions.some(({ status }) => isSubscriptionOngoing(status))) return err(checkoutBlockedError("subscriptionOngoing"))

    const stripeTrialStartedAt = stripeSubscriptions.find(({ trialStart }) => trialStart !== null)?.trialStart ?? null
    const trialEndsAt = decideCheckoutTrialEndsAt({ interval: input.interval, now: deps.now, trialUsedAt: customer.trialUsedAt ?? stripeTrialStartedAt })
    const checkoutText = buildCheckoutText({ frontendUrl: deps.frontendUrl, interval: input.interval, timeZone: user.timezone, trialEndsAt })
    const url = await stripeBillingClient.createCheckoutSessionUrl({
      cancelUrl: `${deps.frontendUrl}/settings/plan`,
      customerId: customer.stripeCustomerId,
      interval: input.interval,
      submitMessage: checkoutText.submitMessage,
      /**
       * {CHECKOUT_SESSION_ID} は Stripe が完了の後に Session の ID へ置き換える（URL エンコードしない）
       */
      successUrl: `${deps.frontendUrl}/settings/plan/checkout/complete?interval=${input.interval}&session_id={CHECKOUT_SESSION_ID}`,
      termsOfServiceMessage: checkoutText.termsOfServiceMessage,
      trialEndsAt,
      userId,
    })
    logger.info("BillingService: Checkout session created", { hasTrial: trialEndsAt !== null, interval: input.interval, userId })
    return ok({ hasTrial: trialEndsAt !== null, trialEndsAt, url })
  }, { lockTimeoutMs: BILLING_USER_LOCK_TIMEOUT_MS })
}

/**
 * 自分の完了した申し込み（Checkout Session）でできた購読と、次の請求の金額を Stripe から読んで返す。
 * 決済をつないでいなければ 503、Stripe の顧客が無い・Session が無い・完了していない・自分の顧客の Session でないなら 404
 */
export const getCompletedCheckoutSession = async (
  input: { sessionId: string; userId: number },
  repo: { stripeCustomerRepository: StripeCustomerRepository },
  deps: { stripeBillingClient: IStripeBillingClient | null },
): Promise<Result<StripeCompletedCheckoutSession["subscription"]>> => {
  const { stripeBillingClient } = deps
  if (stripeBillingClient === null) return err(billingUnavailableError())

  const customer = await repo.stripeCustomerRepository.findByUserId(input.userId)
  if (!customer) return err(notFoundError("Stripe customer not found"))

  const session = await stripeBillingClient.retrieveCompletedCheckoutSession(input.sessionId)
  /**
   * ほかの人の Session の ID を渡されても、無いときと同じ 404 にして、あることを知らせない
   */
  if (session === null || session.customerId !== customer.stripeCustomerId) return err(notFoundError("Checkout session not found"))
  return ok(session.subscription)
}

/**
 * 支払いの管理（Stripe Customer Portal。解約・カードの変更）を開き、その画面の URL を返す。戻り先はプランの画面。
 * 決済をつないでいなければ 503、Stripe の顧客が無い（申し込んだことが無い）なら 404
 */
export const createPortalSession = async (
  userId: number,
  repo: { stripeCustomerRepository: StripeCustomerRepository },
  deps: { frontendUrl: string, stripeBillingClient: IStripeBillingClient | null },
): Promise<Result<{ url: string }>> => {
  const { stripeBillingClient } = deps
  if (stripeBillingClient === null) return err(billingUnavailableError())

  const customer = await repo.stripeCustomerRepository.findByUserId(userId)
  if (!customer) return err(notFoundError("Stripe customer not found"))

  const url = await stripeBillingClient.createPortalSessionUrl({ customerId: customer.stripeCustomerId, returnUrl: `${deps.frontendUrl}/settings/plan` })
  return ok({ url })
}

/**
 * Stripe の webhook を受け、イベントの購読の今の状態を Stripe から読み直して、利用者の購読の行を書き換える。
 * プランか期限が変わったときだけ user_plan_changes に 1 行足し、無料体験のある購読なら体験を使ったことを覚える。
 * 処理を終えたイベントは覚え、同じイベントがまた届いたら何もしない。購読を書き換えないイベントの種類と、
 * 顧客かユーザーが居ない（削除した）イベントは、書き換えずに成功にする（その購読の支払いが続いていれば warn を出す）。
 * ロックを BILLING_USER_LOCK_TIMEOUT_MS より長く待ったときと Stripe から読めないときは throw し、Stripe の再送に任せる。
 * プランの判定と履歴の時刻には、Stripe から読み直した後の getNow() を使う。
 * 決済をつないでいなければ 503、署名が無い・違うなら 400
 */
export const handleStripeWebhook = async (
  input: { payload: Buffer, signature: string | undefined },
  repo: {
    stripeCustomerRepository: StripeCustomerRepository
    stripeWebhookEventRepository: StripeWebhookEventRepository
    transactionRunner: TransactionRunner
    userPlanChangeRepository: UserPlanChangeRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { getNow: () => Date, stripeBillingClient: IStripeBillingClient | null },
): Promise<Result<void>> => {
  const { stripeBillingClient } = deps
  if (stripeBillingClient === null) return err(billingUnavailableError())

  const event = stripeBillingClient.parseWebhookEvent(input.payload, input.signature)
  if (event === null) return err(badRequestError("Invalid Stripe signature"))
  const { customerId, subscriptionId } = event
  if (customerId === null || subscriptionId === null) return ok(undefined)
  if (await repo.stripeWebhookEventRepository.exists(event.id)) return ok(undefined)

  await repo.transactionRunner.run(async (tx) => {
    /**
     * 同じイベントが同時に届いたときは、後の方がここで止まる。書き換えと同じトランザクションで覚えるので、
     * 途中で失敗したら覚えたことも巻き戻り、Stripe の再送で処理し直せる
     */
    const isFirstDelivery = await repo.stripeWebhookEventRepository.record({ eventId: event.id, eventType: event.type }, deps.getNow(), tx)
    if (!isFirstDelivery) return

    const customer = await repo.stripeCustomerRepository.findByStripeCustomerId(customerId, { tx })
    /**
     * ユーザーの行をロックして、同じユーザーのイベントを 1 つずつ処理する。ロックの後に Stripe から読むので、
     * イベントが届く順番が入れ替わっても、最後に処理したものが Stripe の最新の状態になる
     */
    if (customer === null || !(await repo.userRepository.lockUser(customer.userId, tx))) {
      const orphanSubscription = await stripeBillingClient.retrieveSubscription(subscriptionId)
      const logMetadata = { eventId: event.id, eventType: event.type, subscriptionId, subscriptionStatus: orphanSubscription.status }
      /**
       * 利用者が居ないのに請求が続く購読は、ダッシュボードで止める人が気づけるよう warn にする
       */
      if (isSubscriptionOngoing(orphanSubscription.status)) {
        logger.warn("BillingService: Stripe subscription of unknown or deleted user is still billed", logMetadata)
      } else {
        logger.info("BillingService: Stripe event for unknown or deleted user was skipped", logMetadata)
      }
      return
    }

    const [incoming, current] = await Promise.all([
      stripeBillingClient.retrieveSubscription(subscriptionId),
      repo.userSubscriptionRepository.findByUserId(customer.userId, { tx }),
    ])
    /**
     * ロックを待つ間や読み直す間に請求の期間が切り替わっても、読み直した状態をその後の時刻で判定する
     */
    const syncedAt = deps.getNow()
    /**
     * 行を書き換えない古い購読の知らせでも、体験を使ったことは覚える（最初の知らせの処理に失敗した後に解約された体験など）
     */
    if (incoming.trialStart !== null) await repo.stripeCustomerRepository.markTrialUsed(customer.userId, syncedAt, tx)
    if (!shouldSyncStripeSubscription({ current, incoming })) {
      logger.info("BillingService: Stripe event for a finished old subscription was skipped", { eventId: event.id, userId: customer.userId })
      return
    }

    const nextSubscription: UpsertUserSubscriptionInput = {
      billingInterval: incoming.interval,
      cancelAtPeriodEnd: incoming.cancelAtPeriodEnd,
      endsAt: incoming.currentPeriodEnd,
      note: null,
      plan: "pro",
      source: "stripe",
      startsAt: incoming.currentPeriodStart,
      status: incoming.status,
      stripeSubscriptionId: incoming.id,
      trialEndsAt: incoming.trialEnd,
      userId: customer.userId,
    }
    await repo.userSubscriptionRepository.upsert(nextSubscription, tx)

    /**
     * 全員 Pro の期間は api の env にしかなく、履歴は行で決まるプランの変化を残すので含めない（コマンドの履歴と同じ）
     */
    const from = resolvePlan({ now: syncedAt, promoProUntil: null, subscription: current })
    const to = resolvePlan({ now: syncedAt, promoProUntil: null, subscription: nextSubscription })
    if (isSamePlanPeriod(from, to)) return
    await repo.userPlanChangeRepository.create({
      changedAt: syncedAt,
      endsAt: to.endsAt,
      fromPlan: from.plan,
      reason: event.type,
      source: "stripe",
      toPlan: to.plan,
      userId: customer.userId,
    }, tx)
  }, { lockTimeoutMs: BILLING_USER_LOCK_TIMEOUT_MS })
  return ok(undefined)
}
