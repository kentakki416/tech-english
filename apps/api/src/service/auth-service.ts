import { User } from "@repo/domain"
import { err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { EventTracker } from "@repo/events"
import { logger } from "@repo/logger"

import { type IGitHubOAuthClient } from "../client/github-oauth"
import { type IGoogleOAuthClient, GoogleUserInfo } from "../client/google-oauth"
import {
  AuthAccountRepository,
  RefreshTokenRepository,
  type TransactionRunner,
  UserRepository,
} from "../repository"

export type AuthenticateWithGoogleSuccess = {
  accessToken: string
  isNewUser: boolean
  refreshToken: string
  user: User
}

export type TokenGenerators = {
  generateAccessToken: (userId: number) => string
  generateRefreshToken: (userId: number) => { jti: string; token: string }
}

export const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 7

/**
 * ユーザーの access token と refresh token を発行し、refresh token の jti を有効期限（REFRESH_TTL_SECONDS）付きで保存する
 */
const issueTokens = async (
  userId: number,
  repo: { refreshTokenRepository: RefreshTokenRepository },
  deps: { tokenGenerators: TokenGenerators }
): Promise<{ accessToken: string; refreshToken: string }> => {
  const accessToken = deps.tokenGenerators.generateAccessToken(userId)
  const { jti, token: refreshToken } = deps.tokenGenerators.generateRefreshToken(userId)
  await repo.refreshTokenRepository.save(jti, userId, REFRESH_TTL_SECONDS)

  logger.debug("AuthService: Tokens issued", { userId })

  return { accessToken, refreshToken }
}

/**
 * 一般ユーザーがログインできたことを、行動イベント user_logged_in として送る。provider はログインに使ったサービス（`auth_accounts` テーブルの `provider` カラムと同じ値）
 */
const trackUserLoggedIn = (
  input: { provider: "github" | "google"; userId: number },
  deps: { eventTracker: EventTracker },
): void => {
  deps.eventTracker.track({ name: "user_logged_in", properties: { provider: input.provider }, source: "api", userId: input.userId })
}

/**
 * Google の認可コードでユーザーをログインさせ、user_logged_in を送って、トークンとユーザーを返す。
 * その Google のアカウントでログインしたことが無ければ、ユーザーとログイン方法を作る（isNewUser: true）
 */
export const authenticateWithGoogle = async (
  input: { code: string; redirectUri: string },
  repo: {
    authAccountRepository: AuthAccountRepository
    refreshTokenRepository: RefreshTokenRepository
    transactionRunner: TransactionRunner
    userRepository: UserRepository
  },
  deps: { eventTracker: EventTracker; googleOAuthClient: IGoogleOAuthClient; tokenGenerators: TokenGenerators }
): Promise<Result<AuthenticateWithGoogleSuccess>> => {
  logger.info("AuthService: Starting Google authentication")

  const googleUser: GoogleUserInfo = await deps.googleOAuthClient.getUserInfo(input.code, input.redirectUri)
  /**
   * email (PII) はログに残さず、突合に必要な googleId のみ出力する。
   */
  logger.debug("AuthService: Retrieved Google user info", {
    googleId: googleUser.id,
  })

  const existingAccount = await repo.authAccountRepository.findByProvider("google", googleUser.id)

  let user: User
  let isNewUser = false

  if (existingAccount) {
    logger.info("AuthService: Existing user found", { userId: existingAccount.user.id })
    user = existingAccount.user
  } else {
    isNewUser = true
    logger.info("AuthService: Creating new user")
    /**
     * User と AuthAccount を 1 トランザクションで作成。どちらか片方だけが残る不整合を防ぐ。
     */
    user = await repo.transactionRunner.run(async (tx) => {
      const newUser = await repo.userRepository.create(
        {
          avatarUrl: googleUser.picture,
          email: googleUser.email,
          name: googleUser.name,
        },
        tx,
      )
      await repo.authAccountRepository.create(
        {
          provider: "google",
          providerAccountId: googleUser.id,
          userId: newUser.id,
        },
        tx,
      )
      return newUser
    })
    logger.info("AuthService: New user created", { userId: user.id })
  }

  const { accessToken, refreshToken } = await issueTokens(
    user.id,
    { refreshTokenRepository: repo.refreshTokenRepository },
    { tokenGenerators: deps.tokenGenerators },
  )
  trackUserLoggedIn({ provider: "google", userId: user.id }, { eventTracker: deps.eventTracker })

  return ok({
    accessToken,
    isNewUser,
    refreshToken,
    user,
  })
}

export type AuthenticateWithGitHubSuccess = {
  accessToken: string
  isNewUser: boolean
  refreshToken: string
  user: User
}

/**
 * GitHub の認可コードでユーザーをログインさせ、user_logged_in を送って、トークンとユーザーを返す。登録済みならプロフィール（表示名・アイコン）を GitHub の今の値に更新し、
 * 未登録ならユーザーとログイン方法を作る（isNewUser: true）。認可コードが無効なら 401
 */
export const authenticateWithGitHub = async (
  input: { code: string; codeVerifier: string; redirectUri: string; timezone?: string },
  repo: {
    authAccountRepository: AuthAccountRepository
    refreshTokenRepository: RefreshTokenRepository
    transactionRunner: TransactionRunner
    userRepository: UserRepository
  },
  deps: { eventTracker: EventTracker; gitHubOAuthClient: IGitHubOAuthClient; tokenGenerators: TokenGenerators }
): Promise<Result<AuthenticateWithGitHubSuccess>> => {
  logger.info("AuthService: Starting GitHub authentication")

  const gitHubUser = await deps.gitHubOAuthClient.getUserInfo({
    code: input.code,
    codeVerifier: input.codeVerifier,
    redirectUri: input.redirectUri,
  })
  if (!gitHubUser) {
    return err(unauthorizedError("GitHub authorization code is invalid"))
  }
  /**
   * email (PII) はログに残さず、突合に必要な githubId のみ出力する。
   */
  logger.debug("AuthService: Retrieved GitHub user info", {
    githubId: gitHubUser.id,
  })

  /**
   * 表示名は name、未設定なら login。ログインのたびに最新化する
   */
  const name = gitHubUser.name ?? gitHubUser.login
  const existingAccount = await repo.authAccountRepository.findByProvider("github", gitHubUser.id)

  if (existingAccount) {
    logger.info("AuthService: Existing user found", { userId: existingAccount.user.id })
    const user = await repo.userRepository.updateProfile(existingAccount.user.id, {
      avatarUrl: gitHubUser.avatarUrl,
      name,
    })
    const { accessToken, refreshToken } = await issueTokens(
      user.id,
      { refreshTokenRepository: repo.refreshTokenRepository },
      { tokenGenerators: deps.tokenGenerators },
    )
    trackUserLoggedIn({ provider: "github", userId: user.id }, { eventTracker: deps.eventTracker })
    return ok({ accessToken, isNewUser: false, refreshToken, user })
  }

  logger.info("AuthService: Creating new user")
  /**
   * メールが一致しても既存ユーザーに紐づけない（メール一致での自動統合はアカウント乗っ取りの経路になるため）。
   * users.email の unique 衝突だけを避け、衝突する場合は email を持たないユーザーとして作る
   */
  const emailOwner = gitHubUser.email ? await repo.userRepository.findByEmail(gitHubUser.email) : null
  /**
   * User と AuthAccount を 1 トランザクションで作成。どちらか片方だけが残る不整合を防ぐ。
   */
  const user = await repo.transactionRunner.run(async (tx) => {
    const newUser = await repo.userRepository.create(
      {
        avatarUrl: gitHubUser.avatarUrl ?? undefined,
        email: emailOwner ? undefined : gitHubUser.email ?? undefined,
        name,
        timezone: input.timezone,
      },
      tx,
    )
    await repo.authAccountRepository.create(
      {
        provider: "github",
        providerAccountId: gitHubUser.id,
        userId: newUser.id,
      },
      tx,
    )
    return newUser
  })
  logger.info("AuthService: New user created", { userId: user.id })

  const { accessToken, refreshToken } = await issueTokens(
    user.id,
    { refreshTokenRepository: repo.refreshTokenRepository },
    { tokenGenerators: deps.tokenGenerators },
  )
  trackUserLoggedIn({ provider: "github", userId: user.id }, { eventTracker: deps.eventTracker })
  return ok({ accessToken, isNewUser: true, refreshToken, user })
}

export type LoginAsDevUserSuccess = {
  accessToken: string
  refreshToken: string
  user: User
}

/**
 * email のユーザーに OAuth を通さずにログインし、トークンとユーザーを返す。ユーザーが居なければ 404
 */
export const loginAsDevUser = async (
  input: { email: string },
  repo: { refreshTokenRepository: RefreshTokenRepository; userRepository: UserRepository },
  deps: { tokenGenerators: TokenGenerators }
): Promise<Result<LoginAsDevUserSuccess>> => {
  /**
   * dev-login は dev 専用（seed 済みテストユーザー）だが、email を既定の info
   * レベルには残さず debug に下げる。
   */
  logger.debug("AuthService: dev-login attempt", { email: input.email })

  const user = await repo.userRepository.findByEmail(input.email)
  if (!user) {
    return err(notFoundError("Dev user not found"))
  }

  const accessToken = deps.tokenGenerators.generateAccessToken(user.id)
  const { jti, token: refreshToken } = deps.tokenGenerators.generateRefreshToken(user.id)
  await repo.refreshTokenRepository.save(jti, user.id, REFRESH_TTL_SECONDS)

  logger.info("AuthService: dev-login success", { userId: user.id })

  return ok({ accessToken, refreshToken, user })
}

export type RefreshTokensSuccess = {
  accessToken: string
  refreshToken: string
}

export type RefreshVerifier = (token: string) => { jti: string; userId: number } | null

/**
 * 持ち主がまだ居るかを確かめるのに findById だけを使う。
 * 一般ユーザーは UserRepository、admin は AdminRepository を渡し、admin の refresh でも同じ持ち主の確かめと猶予を使う
 */
export type TokenOwnerRepository = {
  /**
   * refresh token の持ち主（ユーザーか admin）を ID で引く。居なければ null
   */
  findById(id: number): Promise<{ id: number } | null>
}

/**
 * ローテーションした旧 refresh token に、発行済みの同じペアを返し続ける時間（秒）
 */
const ROTATION_GRACE_SECONDS = 30

/**
 * ローテーション済みの旧 refresh token に、猶予の間だけ、そのときに発行したペア（access token と refresh token）を返す。新しくは発行しない。
 * 猶予の記録が無い（猶予を過ぎた・ローテーションしていない）、発行したペアが失効した（ログアウト）、ユーザーが削除済みはすべて 401
 */
const reuseRotatedTokens = async (
  payload: { jti: string; userId: number },
  repo: { refreshTokenRepository: RefreshTokenRepository; tokenOwnerRepository: TokenOwnerRepository },
  deps: { refreshVerifier: RefreshVerifier }
): Promise<Result<RefreshTokensSuccess>> => {
  const rotatedTokens = await repo.refreshTokenRepository.findRotatedTokens(payload.jti)
  if (!rotatedTokens) {
    return err(unauthorizedError("Refresh token has been revoked"))
  }

  const rotatedPayload = deps.refreshVerifier(rotatedTokens.refreshToken)
  const rotatedUserId = rotatedPayload ? await repo.refreshTokenRepository.findUserId(rotatedPayload.jti) : null
  if (rotatedUserId === null || rotatedUserId !== payload.userId) {
    return err(unauthorizedError("Refresh token has been revoked"))
  }

  const user = await repo.tokenOwnerRepository.findById(payload.userId)
  if (!user) {
    return err(unauthorizedError("User not found"))
  }

  logger.debug("AuthService: Rotated tokens reused within grace period", { userId: payload.userId })

  return ok({ accessToken: rotatedTokens.accessToken, refreshToken: rotatedTokens.refreshToken })
}

/**
 * refresh token を検証して新しい access token と refresh token を発行し、古い refresh token を失効させる（ローテーション）。
 * ローテーション済みの古い token には、猶予の間だけそのときに発行したペアを返す。token が無効・失効済み・持ち主が居なければ 401
 */
export const refreshTokens = async (
  input: { refreshToken: string },
  repo: { refreshTokenRepository: RefreshTokenRepository; tokenOwnerRepository: TokenOwnerRepository },
  deps: { refreshVerifier: RefreshVerifier; tokenGenerators: TokenGenerators }
): Promise<Result<RefreshTokensSuccess>> => {
  logger.info("AuthService: Starting refresh token rotation")

  const payload = deps.refreshVerifier(input.refreshToken)
  if (!payload) {
    return err(unauthorizedError("Invalid refresh token"))
  }

  const userId = await repo.refreshTokenRepository.findUserId(payload.jti)
  /**
   * 猶予の間に、ローテーション済みの旧 refresh token がもう一度来たときは、新しく発行せず、発行済みの同じペアを返す。
   *
   * 次の場合に、2 回目の更新が 401 になってログアウトさせないため:
   * - 応答を受け取れなかったクライアント（web の timeout・通信断）。api はローテーションを終えているが、クライアントには旧 token が残る
   * - 同じ token での同時の更新（ページと prefetch など）
   * - web を複数台にしたとき（web のプロセス内のまとめ役は台をまたがない）
   */
  if (userId === null) {
    return reuseRotatedTokens(payload, repo, { refreshVerifier: deps.refreshVerifier })
  }
  if (userId !== payload.userId) {
    return err(unauthorizedError("Refresh token has been revoked"))
  }

  /**
   * 削除済みユーザーの端末に残った refresh token。jti を消してから 401 にする
   * （jti はユーザー単位で一括削除できないため、使われたときに消す）
   */
  const user = await repo.tokenOwnerRepository.findById(userId)
  if (!user) {
    await repo.refreshTokenRepository.delete(payload.jti)
    return err(unauthorizedError("User not found"))
  }

  const accessToken = deps.tokenGenerators.generateAccessToken(userId)
  const { jti, token: refreshToken } = deps.tokenGenerators.generateRefreshToken(userId)
  await repo.refreshTokenRepository.save(jti, userId, REFRESH_TTL_SECONDS)

  /**
   * 先に残すので、旧 jti が消えて見えるリクエストは（猶予の間なら）必ず猶予の記録を見つける
   */
  await repo.refreshTokenRepository.saveRotatedTokens(payload.jti, { accessToken, refreshToken }, ROTATION_GRACE_SECONDS)
  await repo.refreshTokenRepository.delete(payload.jti)

  logger.debug("AuthService: Tokens rotated", { userId })

  return ok({ accessToken, refreshToken })
}

/**
 * refresh token を失効させる。token が無効でも成功を返す
 */
export const logout = async (
  input: { refreshToken: string },
  repo: { refreshTokenRepository: RefreshTokenRepository },
  deps: { refreshVerifier: RefreshVerifier }
): Promise<Result<{ ok: true }>> => {
  logger.info("AuthService: Logout")

  const payload = deps.refreshVerifier(input.refreshToken)
  if (!payload) {
    /**
     * 無効なトークンでも成功扱いにして冪等性を保つ
     */
    return ok({ ok: true })
  }
  await repo.refreshTokenRepository.delete(payload.jti)
  return ok({ ok: true })
}
