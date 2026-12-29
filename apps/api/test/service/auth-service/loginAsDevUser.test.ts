import { User } from "@repo/domain"

import { RefreshTokenRepository, UserRepository } from "../../../src/repository"
import { loginAsDevUser, REFRESH_TTL_SECONDS } from "../../../src/service/auth-service"

const mockFindByEmail = vi.fn<(_0: string) => Promise<User | null>>()
const mockUserRepository: UserRepository = {
  create: vi.fn(),
  deleteById: vi.fn(),
  findByEmail: mockFindByEmail,
  findById: vi.fn(),
  findForAdmin: vi.fn(),
  lockUser: vi.fn(),
  updateProfile: vi.fn(),
  updateTimezone: vi.fn(),
}

const mockSave = vi.fn<(_0: string, _1: number, _2: number) => Promise<void>>()
const mockRefreshTokenRepository: RefreshTokenRepository = {
  delete: vi.fn(),
  findRotatedTokens: vi.fn(),
  findUserId: vi.fn(),
  save: mockSave,
  saveRotatedTokens: vi.fn(),
}

const mockGenerators = {
  generateAccessToken: vi.fn((_userId: number) => "dev.access"),
  generateRefreshToken: vi.fn((_userId: number) => ({ jti: "dev-jti", token: "dev.refresh" })),
}

const devUser: User = {
  id: 1,
  avatarUrl: null,
  email: "test@example.com",
  name: "Test User",
  timezone: "Asia/Tokyo",
  createdAt: new Date("2026-10-01T00:00:00Z"),
  updatedAt: new Date("2026-10-01T00:00:00Z"),
}

const repo = { refreshTokenRepository: mockRefreshTokenRepository, userRepository: mockUserRepository }

describe("loginAsDevUser", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("正常系", () => {
    it("email のユーザーが居れば、トークンを発行して refresh token の jti を有効期限付きで保存し、トークンとユーザーを返す", async () => {
      mockFindByEmail.mockResolvedValue(devUser)

      const result = await loginAsDevUser({ email: "test@example.com" }, repo, { tokenGenerators: mockGenerators })

      expect(result).toEqual({
        ok: true,
        value: { accessToken: "dev.access", refreshToken: "dev.refresh", user: devUser },
      })
      expect(mockFindByEmail).toHaveBeenCalledWith("test@example.com")
      expect(mockGenerators.generateAccessToken).toHaveBeenCalledWith(1)
      expect(mockGenerators.generateRefreshToken).toHaveBeenCalledWith(1)
      expect(mockSave).toHaveBeenCalledWith("dev-jti", 1, REFRESH_TTL_SECONDS)
    })
  })

  describe("異常系", () => {
    it("email のユーザーが居なければ、404 を返し、トークンを保存しない", async () => {
      mockFindByEmail.mockResolvedValue(null)

      const result = await loginAsDevUser({ email: "missing@example.com" }, repo, { tokenGenerators: mockGenerators })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(404)
        expect(result.error.type).toBe("NOT_FOUND")
      }
      expect(mockSave).not.toHaveBeenCalled()
    })

    it("refresh token の jti の保存が throw したら、そのまま伝わる", async () => {
      mockFindByEmail.mockResolvedValue(devUser)
      mockSave.mockRejectedValueOnce(new Error("Redis connection failed"))

      await expect(loginAsDevUser({ email: "test@example.com" }, repo, { tokenGenerators: mockGenerators })).rejects.toThrow(
        "Redis connection failed",
      )
    })
  })
})
