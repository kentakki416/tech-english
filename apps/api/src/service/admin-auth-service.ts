import { Admin, normalizeEmail } from "@repo/domain"
import { err, forbiddenError, notFoundError, ok, Result } from "@repo/errors"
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

/**
 * admin の access token と refresh token を発行し、refresh token の jti を有効期限（REFRESH_TTL_SECONDS）付きで保存する
 */
const issueAdminTokens = async (
  adminId: number,
  repo: { refreshTokenRepository: RefreshTokenRepository },
  deps: { tokenGenerators: TokenGenerators },
): Promise<{ accessToken: string; refreshToken: string }> => {
  const accessToken = deps.tokenGenerators.generateAccessToken(adminId)
  const { jti, token: refreshToken } = deps.tokenGenerators.generateRefreshToken(adminId)
  await repo.refreshTokenRepository.save(jti, adminId, REFRESH_TTL_SECONDS)
  return { accessToken, refreshToken }
}

/**
 * Google の認可コードで admin をログインさせ、ログインの日時と Google のプロフィール（名前・アイコン）を記録して、トークンと admin を返す。
 * email が Google で未確認か、`admins` テーブルに無ければ 403 で、`admins` テーブルの行は作らない
 */
export const authenticateAdminWithGoogle = async (
  input: { code: string; redirectUri: string },
  repo: { adminRepository: AdminRepository; refreshTokenRepository: RefreshTokenRepository },
  deps: { googleOAuthClient: IGoogleOAuthClient; tokenGenerators: TokenGenerators },
): Promise<Result<AuthenticateAdminSuccess>> => {
  logger.info("AdminAuthService: Starting Google authentication")

  const googleUser = await deps.googleOAuthClient.getUserInfo(input.code, input.redirectUri)
  if (!googleUser.emailVerified) {
    /**
     * email は PII なのでログに出さず、googleId だけを出す
     */
    logger.info("AdminAuthService: Google email is not verified", { googleId: googleUser.id })
    return err(forbiddenError("Google email is not verified"))
  }

  const admin = await repo.adminRepository.findByEmail(normalizeEmail(googleUser.email))
  /**
   * admin は事前登録制（admin:create コマンドで作る）なので、ここでは `admins` テーブルの行を作らない
   */
  if (!admin) {
    logger.info("AdminAuthService: Google account is not an admin", { googleId: googleUser.id })
    return err(forbiddenError("Not an admin"))
  }

  const signedInAdmin = await repo.adminRepository.recordSignIn(admin.id, {
    profile: { avatarUrl: googleUser.picture ?? null, name: googleUser.name },
    signedInAt: new Date(),
  })
  const tokens = await issueAdminTokens(
    admin.id,
    { refreshTokenRepository: repo.refreshTokenRepository },
    { tokenGenerators: deps.tokenGenerators },
  )

  logger.info("AdminAuthService: Admin signed in", { adminId: admin.id })

  return ok({ ...tokens, admin: signedInAdmin })
}

/**
 * email のドメインが @dev.local の admin に Google を通さずにログインし、ログインの日時を記録して、トークンと admin を返す。
 * email が @dev.local で終わらないか、`admins` テーブルに無ければ 404
 */
export const loginAsDevAdmin = async (
  input: { email: string },
  repo: { adminRepository: AdminRepository; refreshTokenRepository: RefreshTokenRepository },
  deps: { tokenGenerators: TokenGenerators },
): Promise<Result<AuthenticateAdminSuccess>> => {
  const email = normalizeEmail(input.email)
  /**
   * production 以外でも、@dev.local 以外の admin（admin:create で登録した実在の人）には Google を通さずにはなれない
   */
  if (!email.endsWith(DEV_ADMIN_EMAIL_DOMAIN)) {
    return err(notFoundError("Dev admin not found"))
  }

  const admin = await repo.adminRepository.findByEmail(email)
  if (!admin) {
    return err(notFoundError("Dev admin not found"))
  }

  const signedInAdmin = await repo.adminRepository.recordSignIn(admin.id, { signedInAt: new Date() })
  const tokens = await issueAdminTokens(
    admin.id,
    { refreshTokenRepository: repo.refreshTokenRepository },
    { tokenGenerators: deps.tokenGenerators },
  )

  logger.info("AdminAuthService: dev-login success", { adminId: admin.id })

  return ok({ ...tokens, admin: signedInAdmin })
}
