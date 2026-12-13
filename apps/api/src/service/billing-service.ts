import {
  type BillingInterval,
  CHECKOUT_BLOCK_ERROR_CODES,
  decideCheckoutTrialEndsAt,
  findCheckoutBlockReason,
  isSamePlanPeriod,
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

import type { IStripeBillingClient } from "../client/stripe-billing"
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
 * 申し込み（Stripe Checkout）を始める。Checkout の画面の URL と、年額の無料体験を付けたかを返す。
 * 顧客が無ければ Stripe に作って覚え、年額の体験は 1 人 1 回（2 回目は体験なし）。
 * 決済をつないでいなければ 503、ユーザーが居なければ 401、全員 Pro の期間の中か支払いの続いている購読があれば 409（details[0].code が理由）
 */
export const createCheckoutSession = async (
  userId: number,
  input: { interval: BillingInterval },
  repo: { stripeCustomerRepository: StripeCustomerRepository, userRepository: UserRepository, userSubscriptionRepository: UserSubscriptionRepository },
  deps: { frontendUrl: string, now: Date, promoProUntil: Date | null, stripeBillingClient: IStripeBillingClient | null },
): Promise<Result<{ hasTrial: boolean, url: string }>> => {
  const { stripeBillingClient } = deps
  if (stripeBillingClient === null) return err(billingUnavailableError())

  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))

  const [subscription, existingCustomer] = await Promise.all([
    repo.userSubscriptionRepository.findByUserId(userId),
    repo.stripeCustomerRepository.findByUserId(userId),
  ])
  const blockReason = findCheckoutBlockReason({ now: deps.now, promoProUntil: deps.promoProUntil, subscription })
  if (blockReason !== null) {
    return err(conflictError("Checkout is not available", [{
      code: CHECKOUT_BLOCK_ERROR_CODES[blockReason],
      message: "A new subscription cannot be started now",
      path: [],
    }]))
  }

  const customer = existingCustomer
    ?? await repo.stripeCustomerRepository.create({ stripeCustomerId: await stripeBillingClient.createCustomer(userId), userId })
  const trialEndsAt = decideCheckoutTrialEndsAt({ interval: input.interval, now: deps.now, trialUsedAt: customer.trialUsedAt })
  const checkoutText = buildCheckoutText({ frontendUrl: deps.frontendUrl, interval: input.interval, timeZone: user.timezone, trialEndsAt })
  const url = await stripeBillingClient.createCheckoutSessionUrl({
    cancelUrl: `${deps.frontendUrl}/settings/plan`,
    customerId: customer.stripeCustomerId,
    interval: input.interval,
    submitMessage: checkoutText.submitMessage,
    successUrl: `${deps.frontendUrl}/settings/plan/checkout/complete?interval=${input.interval}`,
    termsOfServiceMessage: checkoutText.termsOfServiceMessage,
    trialEndsAt,
    userId,
  })
  logger.info("BillingService: Checkout session created", { hasTrial: trialEndsAt !== null, interval: input.interval, userId })
  return ok({ hasTrial: trialEndsAt !== null, url })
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

type StripeWebhookRepo = {
  stripeCustomerRepository: StripeCustomerRepository
  stripeWebhookEventRepository: StripeWebhookEventRepository
  transactionRunner: TransactionRunner
  userPlanChangeRepository: UserPlanChangeRepository
  userRepository: UserRepository
  userSubscriptionRepository: UserSubscriptionRepository
}

/**
 * Stripe の webhook を受け、イベントの購読の今の状態を Stripe から読み直して、利用者の購読の行を書き換える。
 * プランか期限が変わったときだけ user_plan_changes に 1 行足し、無料体験のある購読なら体験を使ったことを覚える。
 * 処理を終えたイベントは覚え、同じイベントがまた届いたら何もしない。購読を書き換えないイベントの種類と、
 * 顧客かユーザーが居ない（削除した）イベントは、書き換えずに成功にする。
 * 決済をつないでいなければ 503、署名が無い・違うなら 400
 */
export const handleStripeWebhook = async (
  input: { payload: Buffer, signature: string | undefined },
  repo: StripeWebhookRepo,
  deps: { now: Date, stripeBillingClient: IStripeBillingClient | null },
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
    const isFirstDelivery = await repo.stripeWebhookEventRepository.record({ eventId: event.id, eventType: event.type }, deps.now, tx)
    if (!isFirstDelivery) return

    const customer = await repo.stripeCustomerRepository.findByStripeCustomerId(customerId, { tx })
    /**
     * ユーザーの行をロックして、同じユーザーのイベントを 1 つずつ処理する。ロックの後に Stripe から読むので、
     * イベントが届く順番が入れ替わっても、最後に処理したものが Stripe の最新の状態になる
     */
    if (customer === null || !(await repo.userRepository.lockUser(customer.userId, tx))) {
      logger.info("BillingService: Stripe event for unknown or deleted user was skipped", { eventId: event.id, eventType: event.type })
      return
    }

    const [incoming, current] = await Promise.all([
      stripeBillingClient.retrieveSubscription(subscriptionId),
      repo.userSubscriptionRepository.findByUserId(customer.userId, { tx }),
    ])
    if (!shouldSyncStripeSubscription({ current, incoming })) {
      logger.info("BillingService: Stripe event for a finished old subscription was skipped", { eventId: event.id, userId: customer.userId })
      return
    }

    const nextSubscription: UpsertUserSubscriptionInput = {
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
    if (incoming.trialStart !== null) await repo.stripeCustomerRepository.markTrialUsed(customer.userId, deps.now, tx)

    /**
     * 全員 Pro の期間は api の env にしかなく、履歴は行で決まるプランの変化を残すので含めない（コマンドの履歴と同じ）
     */
    const from = resolvePlan({ now: deps.now, promoProUntil: null, subscription: current })
    const to = resolvePlan({ now: deps.now, promoProUntil: null, subscription: nextSubscription })
    if (isSamePlanPeriod(from, to)) return
    await repo.userPlanChangeRepository.create({
      changedAt: deps.now,
      endsAt: to.endsAt,
      fromPlan: from.plan,
      reason: event.type,
      source: "stripe",
      toPlan: to.plan,
      userId: customer.userId,
    }, tx)
  })
  return ok(undefined)
}
