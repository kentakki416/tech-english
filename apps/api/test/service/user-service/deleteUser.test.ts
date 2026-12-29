import { User } from "@repo/domain"

import type { IStripeBillingClient } from "../../../src/client/stripe-billing"
import { RefreshTokenRepository, UserRepository } from "../../../src/repository"
import { deleteUser } from "../../../src/service/user-service"
import { buildStripeCustomer, createMockStripeCustomerRepository, createMockTransactionRunner, TX } from "../plan-service/fixtures"

const mockDeleteById = vi.fn<UserRepository["deleteById"]>()
const mockLockUser = vi.fn<UserRepository["lockUser"]>()
const mockFindById = vi.fn<(_0: number) => Promise<User | null>>()
const mockUserRepository: UserRepository = {
  create: vi.fn(),
  deleteById: mockDeleteById,
  findByEmail: vi.fn(),
  findById: mockFindById,
  findForAdmin: vi.fn(),
  lockUser: mockLockUser,
  updateProfile: vi.fn(),
  updateTimezone: vi.fn(),
}

const mockRefreshTokenDelete = vi.fn<(_0: string) => Promise<void>>()
const mockRefreshTokenRepository: RefreshTokenRepository = {
  delete: mockRefreshTokenDelete,
  findRotatedTokens: vi.fn(),
  findUserId: vi.fn(),
  save: vi.fn(),
  saveRotatedTokens: vi.fn(),
}

const mockStripeCustomerRepository = createMockStripeCustomerRepository()

const mockTransactionRunner = createMockTransactionRunner()

const repo = {
  refreshTokenRepository: mockRefreshTokenRepository,
  stripeCustomerRepository: mockStripeCustomerRepository,
  transactionRunner: mockTransactionRunner,
  userRepository: mockUserRepository,
}

const mockCancelUnfinishedSubscriptions = vi.fn<IStripeBillingClient["cancelUnfinishedSubscriptions"]>()
const mockExpireOpenCheckoutSessions = vi.fn<IStripeBillingClient["expireOpenCheckoutSessions"]>()
const mockStripeBillingClient: IStripeBillingClient = {
  cancelUnfinishedSubscriptions: mockCancelUnfinishedSubscriptions,
  createCheckoutSessionUrl: vi.fn(),
  createCustomer: vi.fn(),
  createPortalSessionUrl: vi.fn(),
  expireOpenCheckoutSessions: mockExpireOpenCheckoutSessions,
  listSubscriptions: vi.fn(),
  parseWebhookEvent: vi.fn(),
  retrieveCompletedCheckoutSession: vi.fn(),
  retrieveSubscription: vi.fn(),
}

/**
 * "own.refresh" は本人（userId 1）、"other.refresh" は他人（userId 2）の token として検証できる。それ以外は検証失敗
 */
const verifier = (token: string): { jti: string; userId: number } | null => {
  if (token === "own.refresh") return { jti: "own-jti", userId: 1 }
  if (token === "other.refresh") return { jti: "other-jti", userId: 2 }
  return null
}

const DEPS = { refreshVerifier: verifier, stripeBillingClient: mockStripeBillingClient }

/**
 * ID 1 のユーザー（Asia/Tokyo）を作る
 */
const buildUser = (overrides?: Partial<User>): User => ({
  id: 1,
  avatarUrl: null,
  email: "test@example.com",
  name: "Test User",
  timezone: "Asia/Tokyo",
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
})

describe("deleteUser", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDeleteById.mockResolvedValue(undefined)
    mockLockUser.mockResolvedValue(true)
    mockRefreshTokenDelete.mockResolvedValue(undefined)
    mockStripeCustomerRepository.findByUserId.mockResolvedValue(null)
    mockCancelUnfinishedSubscriptions.mockResolvedValue(undefined)
    mockExpireOpenCheckoutSessions.mockResolvedValue(undefined)
  })

  describe("正常系", () => {
    it("ユーザーがいれば deleteById を呼び、本人の refresh token の jti を失効させる", async () => {
      mockFindById.mockResolvedValue(buildUser())

      const result = await deleteUser({ refreshToken: "own.refresh", userId: 1 }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(mockDeleteById).toHaveBeenCalledWith(1, TX)
      expect(mockRefreshTokenDelete).toHaveBeenCalledWith("own-jti")
    })

    it("ユーザーが既に無い場合、deleteById を呼ばずに成功し、jti は失効させる", async () => {
      mockFindById.mockResolvedValue(null)

      const result = await deleteUser({ refreshToken: "own.refresh", userId: 1 }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(mockDeleteById).not.toHaveBeenCalled()
      expect(mockRefreshTokenDelete).toHaveBeenCalledWith("own-jti")
    })

    it.each([
      ["他人の refresh token", "other.refresh"],
      ["検証できない refresh token", "broken.refresh"],
    ])("%sは失効させずに成功する", async (_label, refreshToken) => {
      mockFindById.mockResolvedValue(buildUser())

      const result = await deleteUser({ refreshToken, userId: 1 }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(mockDeleteById).toHaveBeenCalledWith(1, TX)
      expect(mockRefreshTokenDelete).not.toHaveBeenCalled()
    })

    it("Stripe の顧客があれば、削除の前に、開いている申し込みを閉じてから、その顧客の終わっていない購読を即時に解約する", async () => {
      mockFindById.mockResolvedValue(buildUser())
      mockStripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer({ stripeCustomerId: "cus_target", userId: 1 }))

      const result = await deleteUser({ userId: 1 }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(mockTransactionRunner.run).toHaveBeenCalledWith(expect.any(Function), { lockTimeoutMs: 5_000 })
      expect(mockLockUser).toHaveBeenCalledWith(1, TX)
      expect(mockStripeCustomerRepository.findByUserId).toHaveBeenCalledWith(1, { tx: TX })
      expect(mockExpireOpenCheckoutSessions).toHaveBeenCalledWith("cus_target")
      expect(mockCancelUnfinishedSubscriptions).toHaveBeenCalledWith("cus_target")
      expect(mockExpireOpenCheckoutSessions.mock.invocationCallOrder[0]).toBeLessThan(mockCancelUnfinishedSubscriptions.mock.invocationCallOrder[0])
      expect(mockDeleteById).toHaveBeenCalledWith(1, TX)
      expect(mockCancelUnfinishedSubscriptions.mock.invocationCallOrder[0]).toBeLessThan(mockDeleteById.mock.invocationCallOrder[0])
      expect(mockDeleteById).toHaveBeenCalledWith(1, TX)
    })

    it("Stripe の顧客が無ければ、Stripe を呼ばずに削除する（決済をつないでいない環境でも）", async () => {
      mockFindById.mockResolvedValue(buildUser())

      const result = await deleteUser({ userId: 1 }, repo, { ...DEPS, stripeBillingClient: null })

      expect(result).toEqual({ ok: true, value: undefined })
      expect(mockExpireOpenCheckoutSessions).not.toHaveBeenCalled()
      expect(mockCancelUnfinishedSubscriptions).not.toHaveBeenCalled()
      expect(mockDeleteById).toHaveBeenCalledWith(1, TX)
    })

    it("ロックの中でユーザーが消えていたら（同時の退会）、Stripe を呼ばずに成功にする", async () => {
      mockFindById.mockResolvedValue(buildUser())
      mockLockUser.mockResolvedValue(false)
      mockStripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer({ userId: 1 }))

      const result = await deleteUser({ userId: 1 }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(mockExpireOpenCheckoutSessions).not.toHaveBeenCalled()
      expect(mockDeleteById).not.toHaveBeenCalled()
    })

    it("refreshToken を省略しても成功する", async () => {
      mockFindById.mockResolvedValue(buildUser())

      const result = await deleteUser({ userId: 1 }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(mockDeleteById).toHaveBeenCalledWith(1, TX)
      expect(mockRefreshTokenDelete).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("Stripe の解約に失敗した場合、例外が伝播し、ユーザーを削除せず jti も失効させない", async () => {
      mockFindById.mockResolvedValue(buildUser())
      mockStripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer({ userId: 1 }))
      mockCancelUnfinishedSubscriptions.mockRejectedValue(new Error("Stripe is unavailable"))

      await expect(deleteUser({ refreshToken: "own.refresh", userId: 1 }, repo, DEPS)).rejects.toThrow()
      expect(mockDeleteById).not.toHaveBeenCalled()
      expect(mockRefreshTokenDelete).not.toHaveBeenCalled()
    })

    it("開いている申し込みを閉じられなかった場合、例外が伝播し、購読を解約せずユーザーも削除しない", async () => {
      mockFindById.mockResolvedValue(buildUser())
      mockStripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer({ userId: 1 }))
      mockExpireOpenCheckoutSessions.mockRejectedValue(new Error("Stripe is unavailable"))

      await expect(deleteUser({ userId: 1 }, repo, DEPS)).rejects.toThrow()
      expect(mockCancelUnfinishedSubscriptions).not.toHaveBeenCalled()
      expect(mockDeleteById).not.toHaveBeenCalled()
    })

    it("Stripe の顧客があるのに決済をつないでいない場合、503 を返しユーザーを削除しない", async () => {
      mockFindById.mockResolvedValue(buildUser())
      mockStripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer({ userId: 1 }))

      const result = await deleteUser({ userId: 1 }, repo, { ...DEPS, stripeBillingClient: null })

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 503, type: "SERVICE_UNAVAILABLE" }), ok: false })
      expect(mockDeleteById).not.toHaveBeenCalled()
    })

    it("DB の削除に失敗した場合、例外が伝播し jti は失効させない", async () => {
      mockFindById.mockResolvedValue(buildUser())
      mockDeleteById.mockRejectedValue(new Error("Database connection failed"))

      await expect(deleteUser({ refreshToken: "own.refresh", userId: 1 }, repo, DEPS)).rejects.toThrow()
      expect(mockRefreshTokenDelete).not.toHaveBeenCalled()
    })
  })
})
