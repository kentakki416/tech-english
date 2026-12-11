import { Admin, normalizeEmail } from "@repo/domain"
import { err, createForbiddenError, createNotFoundError, ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"

import { type IGoogleOAuthClient } from "../client/google-oauth"
import { AdminRepository, RefreshTokenRepository } from "../repository"

import { REFRESH_TTL_SECONDS, type TokenGenerators } from "./auth-service"

export type AuthenticateAdminSuccess = {
  accessToken: string
  admin: Admin
  refreshToken: string
}

const DEV_ADMIN_EMAIL_DOMAIN = "@dev.local"

type Repositories = {
  adminRepository: AdminRepository
  refreshTokenRepository: RefreshTokenRepository
}

/**
 * admin の access token と refresh token を発行し、refresh token の jti を有効期限（REFRESH_TTL_SECONDS）付きで保存する
 */
const issueAdminTokens = async (
  adminId: number,
  repo: { refreshTokenRepository: RefreshTokenRepository },
  tokenGenerators: TokenGenerators,
): Promise<{ accessToken: string; refreshToken: string }> => {
  const accessToken = tokenGenerators.generateAccessToken(adminId)
  const { jti, token: refreshToken } = tokenGenerators.generateRefreshToken(adminId)
  await repo.refreshTokenRepository.save(jti, adminId, REFRESH_TTL_SECONDS)
  return { accessToken, refreshToken }
}

/**
 * Google の認可コードで admin をログインさせ、ログインの日時と Google のプロフィール（名前・アイコン）を記録して、トークンと admin を返す。
 * email が Google で未確認か、admins に登録されていなければ 403 で、admins の行は作らない
 */
export const authenticateAdminWithGoogle = async (
  input: { code: string; redirectUri: string },
  repo: Repositories,
  googleAuthClient: IGoogleOAuthClient,
  tokenGenerators: TokenGenerators,
): Promise<Result<AuthenticateAdminSuccess>> => {
  logger.info("AdminAuthService: Starting Google authentication")

  const googleUser = await googleAuthClient.getUserInfo(input.code, input.redirectUri)
  if (!googleUser.emailVerified) {
    /**
     * email は PII なのでログに出さず、googleId だけを出す
     */
    logger.info("AdminAuthService: Google email is not verified", { googleId: googleUser.id })
    return err(createForbiddenError("Google email is not verified"))
  }

  const admin = await repo.adminRepository.findByEmail(normalizeEmail(googleUser.email))
  /**
   * admin は事前登録制（admin:create コマンドで作る）なので、ここでは admins の行を作らない
   */
  if (!admin) {
    logger.info("AdminAuthService: Google account is not an admin", { googleId: googleUser.id })
    return err(createForbiddenError("Not an admin"))
  }

  const signedInAdmin = await repo.adminRepository.recordSignIn(admin.id, {
    profile: { avatarUrl: googleUser.picture ?? null, name: googleUser.name },
    signedInAt: new Date(),
  })
  const tokens = await issueAdminTokens(admin.id, repo, tokenGenerators)

  logger.info("AdminAuthService: Admin signed in", { adminId: admin.id })

  return ok({ ...tokens, admin: signedInAdmin })
}

/**
 * email のドメインが @dev.local の admin に Google を通さずにログインし、ログインの日時を記録して、トークンと admin を返す。
 * email が @dev.local で終わらないか、admins に登録されていなければ 404
 */
export const loginAsDevAdmin = async (
  input: { email: string },
  repo: Repositories,
  tokenGenerators: TokenGenerators,
): Promise<Result<AuthenticateAdminSuccess>> => {
  const email = normalizeEmail(input.email)
  /**
   * production 以外でも、@dev.local 以外の admin（admin:create で登録した実在の人）には Google を通さずにはなれない
   */
  if (!email.endsWith(DEV_ADMIN_EMAIL_DOMAIN)) {
    return err(createNotFoundError("Dev admin not found"))
  }

  const admin = await repo.adminRepository.findByEmail(email)
  if (!admin) {
    return err(createNotFoundError("Dev admin not found"))
  }

  const signedInAdmin = await repo.adminRepository.recordSignIn(admin.id, { signedInAt: new Date() })
  const tokens = await issueAdminTokens(admin.id, repo, tokenGenerators)

  logger.info("AdminAuthService: dev-login success", { adminId: admin.id })

  return ok({ ...tokens, admin: signedInAdmin })
}
