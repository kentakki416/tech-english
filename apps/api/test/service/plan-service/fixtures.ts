import type { StripeCustomer, User, UserSubscription } from "@repo/domain"

import type { StripeCustomerRepository, TransactionContext, TransactionRunner, UserRepository, UserSubscriptionRepository } from "../../../src/repository"
import { createMockReadingAttemptRepository as createBaseMockReadingAttemptRepository } from "../../fixture/passage-repository-mock"

export const FIXED_NOW = new Date("2026-10-10T15:30:00.000Z")

export const USER: User = {
  id: 7,
  avatarUrl: null,
  email: "learner@example.com",
  name: "Learner",
  timezone: "Asia/Tokyo",
  createdAt: new Date("2026-09-01T00:00:00.000Z"),
  updatedAt: new Date("2026-09-01T00:00:00.000Z"),
}

/**
 * USER のプランの行を作る。既定は手で付けた期限なしの Pro（FIXED_NOW より前に始まった）で、overrides の項目で上書きする
 */
export const buildUserSubscription = (overrides: Partial<UserSubscription> = {}): UserSubscription => ({
  id: 1,
  billingInterval: null,
  cancelAtPeriodEnd: false,
  endsAt: null,
  note: "テスター",
  plan: "pro",
  source: "manual",
  startsAt: new Date("2026-10-01T00:00:00.000Z"),
  status: "active",
  stripeSubscriptionId: null,
  trialEndsAt: null,
  userId: USER.id,
  createdAt: new Date("2026-10-01T00:00:00.000Z"),
  updatedAt: new Date("2026-10-01T00:00:00.000Z"),
  ...overrides,
})

/**
 * USER の Stripe の顧客の行を作る。既定は体験をまだ使っていない顧客で、overrides の項目で上書きする
 */
export const buildStripeCustomer = (overrides: Partial<StripeCustomer> = {}): StripeCustomer => ({
  id: 1,
  stripeCustomerId: "cus_test",
  trialUsedAt: null,
  userId: USER.id,
  createdAt: new Date("2026-10-01T00:00:00.000Z"),
  updatedAt: new Date("2026-10-01T00:00:00.000Z"),
  ...overrides,
})

/**
 * StripeCustomerRepository の mock を作る。既定は顧客が無い
 */
export const createMockStripeCustomerRepository = () => ({
  create: vi.fn<StripeCustomerRepository["create"]>(),
  findByStripeCustomerId: vi.fn<StripeCustomerRepository["findByStripeCustomerId"]>().mockResolvedValue(null),
  findByUserId: vi.fn<StripeCustomerRepository["findByUserId"]>().mockResolvedValue(null),
  markTrialUsed: vi.fn<StripeCustomerRepository["markTrialUsed"]>(),
})

/**
 * service のテストで使う、中身の無いトランザクション
 */
export const TX = { fake: "tx" } as unknown as TransactionContext

/**
 * TransactionRunner の mock を作る。渡された処理を TX で 1 回だけ実行して、その結果を返す
 */
export const createMockTransactionRunner = (): TransactionRunner => ({
  run: vi.fn(async (fn) => fn(TX)),
})

/**
 * UserRepository の mock を作る。既定は USER が居る
 */
export const createMockUserRepository = () => ({
  create: vi.fn<UserRepository["create"]>(),
  deleteById: vi.fn<UserRepository["deleteById"]>(),
  findByEmail: vi.fn<UserRepository["findByEmail"]>(),
  findById: vi.fn<UserRepository["findById"]>().mockResolvedValue(USER),
  findForAdmin: vi.fn<UserRepository["findForAdmin"]>(),
  lockUser: vi.fn<UserRepository["lockUser"]>().mockResolvedValue(true),
  updateProfile: vi.fn<UserRepository["updateProfile"]>(),
  updateTimezone: vi.fn<UserRepository["updateTimezone"]>(),
})

/**
 * UserSubscriptionRepository の mock を作る。既定は行が無い（Free）
 */
export const createMockUserSubscriptionRepository = () => ({
  findByUserId: vi.fn<UserSubscriptionRepository["findByUserId"]>().mockResolvedValue(null),
  upsert: vi.fn<UserSubscriptionRepository["upsert"]>(),
})

/**
 * ReadingAttemptRepository の mock を作る。既定は今日始めた新しい問題が 0
 */
export const createMockReadingAttemptRepository = () => {
  const repository = createBaseMockReadingAttemptRepository()
  repository.countNewPassagesStartedOn.mockResolvedValue(0)
  return repository
}
