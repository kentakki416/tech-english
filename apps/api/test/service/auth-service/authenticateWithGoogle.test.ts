import { User } from "@repo/domain"

import { GoogleUserInfo, IGoogleOAuthClient } from "../../../src/client/google-oauth"
import {
  AuthAccountRepository,
  type AuthAccountWithUser,
  RefreshTokenRepository,
  type TransactionContext,
  type TransactionRunner,
  UserRepository,
} from "../../../src/repository"
import { authenticateWithGoogle } from "../../../src/service/auth-service"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"

const mockGetUserInfo = vi.fn<(_0: string, _1: string) => Promise<GoogleUserInfo | null>>()
const mockGoogleOAuthClient: IGoogleOAuthClient = {
  getUserInfo: mockGetUserInfo,
}

const mockFindByProvider = vi.fn<(_0: string, _1: string) => Promise<AuthAccountWithUser | null>>()
const mockAuthAccountCreate = vi.fn<(
  _0: Parameters<AuthAccountRepository["create"]>[0],
  _1?: TransactionContext,
) => Promise<unknown>>()
const mockAuthAccountRepository: AuthAccountRepository = {
  create: mockAuthAccountCreate as never,
  findByProvider: mockFindByProvider,
  findProvidersByUserId: vi.fn(),
}

const mockUserCreate = vi.fn<(
  _0: Parameters<UserRepository["create"]>[0],
  _1?: TransactionContext,
) => Promise<User>>()
const mockUserRepository: UserRepository = {
  create: mockUserCreate,
  deleteById: vi.fn(),
  findByEmail: vi.fn(),
  findById: vi.fn(),
  findForAdmin: vi.fn(),
  lockUser: vi.fn(),
  updateProfile: vi.fn(),
  updateTimezone: vi.fn(),
}

const mockRefreshTokenSave = vi.fn<(_0: string, _1: number, _2: number) => Promise<void>>()
const mockRefreshTokenRepository: RefreshTokenRepository = {
  delete: vi.fn(),
  findRotatedTokens: vi.fn(),
  findUserId: vi.fn(),
  save: mockRefreshTokenSave,
  saveRotatedTokens: vi.fn(),
}

/**
 * 単体テストではトランザクションで巻き戻ることは確かめないので、tx に undefined を渡して fn をそのまま動かす
 */
const mockTransactionRunner: TransactionRunner = {
  run: vi.fn(async (fn) => fn(undefined as unknown as TransactionContext)),
}

const mockRepository = {
  authAccountRepository: mockAuthAccountRepository,
  refreshTokenRepository: mockRefreshTokenRepository,
  transactionRunner: mockTransactionRunner,
  userRepository: mockUserRepository,
}

const mockTokenGenerators = {
  generateAccessToken: vi.fn((_userId: number) => "access.jwt"),
  generateRefreshToken: vi.fn((_userId: number) => ({ jti: "uuid-1", token: "refresh.jwt" })),
}

const eventTracker = new FakeEventTracker()

const mockDeps = { eventTracker, googleOAuthClient: mockGoogleOAuthClient, tokenGenerators: mockTokenGenerators }

const REDIRECT_URI = "http://localhost:3000/api/auth/callback/google"

describe("authenticateWithGoogle", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    eventTracker.inputs.length = 0
  })

  describe("正常系", () => {
    it("既存ユーザーの場合、isNewUser=false で Access/Refresh Token を発行し、provider=google の user_logged_in を 1 回送る", async () => {
      const mockGoogleUser: GoogleUserInfo = {
        email: "test@example.com",
        emailVerified: true,
        id: "google-123",
        name: "Test User",
        picture: "https://example.com/avatar.jpg",
      }

      const mockExistingUser: User = {
        avatarUrl: "https://example.com/avatar.jpg",
        createdAt: new Date(),
        email: "test@example.com",
        id: 1,
        name: "Test User",
        timezone: "Asia/Tokyo",
        updatedAt: new Date(),
      }

      const mockExistingAccount: AuthAccountWithUser = {
        createdAt: new Date(),
        id: 1,
        provider: "google",
        providerAccountId: "google-123",
        updatedAt: new Date(),
        user: mockExistingUser,
        userId: 1,
      }

      mockGetUserInfo.mockResolvedValue(mockGoogleUser)
      mockFindByProvider.mockResolvedValue(mockExistingAccount)

      const result = await authenticateWithGoogle(
        { code: "auth-code", redirectUri: REDIRECT_URI },
        mockRepository,
        mockDeps
      )

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toEqual({
          accessToken: "access.jwt",
          isNewUser: false,
          refreshToken: "refresh.jwt",
          user: mockExistingUser,
        })
      }
      expect(mockGetUserInfo).toHaveBeenCalledWith("auth-code", REDIRECT_URI)
      expect(mockTransactionRunner.run).not.toHaveBeenCalled()
      expect(mockUserCreate).not.toHaveBeenCalled()
      expect(mockAuthAccountCreate).not.toHaveBeenCalled()
      expect(mockRefreshTokenSave).toHaveBeenCalledWith("uuid-1", 1, expect.any(Number))
      expect(eventTracker.inputs).toEqual([
        { name: "user_logged_in", properties: { provider: "google" }, source: "api", userId: 1 },
      ])
    })

    it("新規ユーザーの場合、tx 内で User + AuthAccount を作成し Access/Refresh Token を発行し、provider=google の user_logged_in を 1 回送る", async () => {
      const mockGoogleUser: GoogleUserInfo = {
        email: "newuser@example.com",
        emailVerified: true,
        id: "google-456",
        name: "New User",
        picture: "https://example.com/new-avatar.jpg",
      }

      const mockNewUser: User = {
        avatarUrl: "https://example.com/new-avatar.jpg",
        createdAt: new Date(),
        email: "newuser@example.com",
        id: 2,
        name: "New User",
        timezone: "Asia/Tokyo",
        updatedAt: new Date(),
      }

      mockGetUserInfo.mockResolvedValue(mockGoogleUser)
      mockFindByProvider.mockResolvedValue(null)
      mockUserCreate.mockResolvedValue(mockNewUser)
      mockAuthAccountCreate.mockResolvedValue(undefined)

      const result = await authenticateWithGoogle(
        { code: "auth-code", redirectUri: REDIRECT_URI },
        mockRepository,
        mockDeps
      )

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toEqual({
          accessToken: "access.jwt",
          isNewUser: true,
          refreshToken: "refresh.jwt",
          user: mockNewUser,
        })
      }
      expect(mockTransactionRunner.run).toHaveBeenCalledTimes(1)
      expect(mockUserCreate).toHaveBeenCalledWith(
        {
          avatarUrl: "https://example.com/new-avatar.jpg",
          email: "newuser@example.com",
          name: "New User",
        },
        undefined,
      )
      expect(mockAuthAccountCreate).toHaveBeenCalledWith(
        {
          provider: "google",
          providerAccountId: "google-456",
          userId: 2,
        },
        undefined,
      )
      expect(mockRefreshTokenSave).toHaveBeenCalledWith("uuid-1", 2, expect.any(Number))
      expect(eventTracker.inputs).toEqual([
        { name: "user_logged_in", properties: { provider: "google" }, source: "api", userId: 2 },
      ])
    })
  })

  describe("異常系", () => {
    it("Google が認可 code を拒んだ（getUserInfo が null）とき、401 を返し、アカウントを引かず、トークンを発行せず、user_logged_in を送らない", async () => {
      mockGetUserInfo.mockResolvedValue(null)

      const result = await authenticateWithGoogle(
        { code: "expired", redirectUri: REDIRECT_URI },
        mockRepository,
        mockDeps
      )

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(401)
        expect(result.error.type).toBe("UNAUTHORIZED")
      }
      expect(mockFindByProvider).not.toHaveBeenCalled()
      expect(mockTokenGenerators.generateAccessToken).not.toHaveBeenCalled()
      expect(mockRefreshTokenSave).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toHaveLength(0)
    })

    it("Google 認証エラー時に例外が伝播し、user_logged_in を送らない", async () => {
      mockGetUserInfo.mockRejectedValue(new Error("network"))

      await expect(
        authenticateWithGoogle(
          { code: "invalid", redirectUri: REDIRECT_URI },
          mockRepository,
          mockDeps
        )
      ).rejects.toThrow()
      expect(eventTracker.inputs).toHaveLength(0)
    })

    it("refresh token の保存が失敗した場合、例外が伝播し、user_logged_in を送らない", async () => {
      mockGetUserInfo.mockResolvedValue({
        email: "test@example.com",
        emailVerified: true,
        id: "google-123",
        name: "Test User",
        picture: "https://example.com/avatar.jpg",
      })
      mockFindByProvider.mockResolvedValue({
        createdAt: new Date(),
        id: 1,
        provider: "google",
        providerAccountId: "google-123",
        updatedAt: new Date(),
        user: {
          avatarUrl: "https://example.com/avatar.jpg",
          createdAt: new Date(),
          email: "test@example.com",
          id: 1,
          name: "Test User",
          timezone: "Asia/Tokyo",
          updatedAt: new Date(),
        },
        userId: 1,
      })
      mockRefreshTokenSave.mockRejectedValueOnce(new Error("redis down"))

      await expect(
        authenticateWithGoogle(
          { code: "auth-code", redirectUri: REDIRECT_URI },
          mockRepository,
          mockDeps
        )
      ).rejects.toThrow()
      expect(eventTracker.inputs).toHaveLength(0)
    })
  })
})
