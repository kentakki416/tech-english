import { User } from "@repo/domain"
import { err, ok, Result, createUnauthorizedError } from "@repo/errors"
import { logger } from "@repo/logger"

import { RefreshTokenRepository, UserRepository } from "../repository"

type RefreshVerifier = (token: string) => { jti: string; userId: number } | null

/**
 * ユーザーを ID で読んで返す。居なければ 401
 */
export const getUserById = async (
  userId: number,
  repo: { userRepository: UserRepository }
): Promise<Result<User>> => {
  logger.debug("UserService: Fetching user by ID", {
    userId,
  })
  const user = await repo.userRepository.findById(userId)
  /**
   * access token は JWT なので、アカウント削除後も最長 15 分は残る。そのときは 401 にして、クライアントに refresh とログインをやり直させる
   */
  if (!user) {
    logger.debug("UserService: User not found", {
      userId,
    })
    return err(createUnauthorizedError("User not found"))
  }
  logger.debug("UserService: User found", {
    userId: user.id,
  })
  return ok(user)
}

/**
 * ユーザーのタイムゾーンを変えて、変えた後のユーザーを返す。ユーザーが居なければ 401。タイムゾーン名は検証しない
 */
export const updateUserTimezone = async (
  userId: number,
  input: { timezone: string },
  repo: { userRepository: UserRepository }
): Promise<Result<User>> => {
  /**
   * 削除済みユーザーの access token が残っている場合（access token は JWT なので最長 15 分は失効させられない）
   */
  const user = await repo.userRepository.findById(userId)
  if (!user) {
    logger.debug("UserService: User not found", {
      userId,
    })
    return err(createUnauthorizedError("User not found"))
  }

  const updatedUser = await repo.userRepository.updateTimezone(userId, input.timezone)
  logger.info("UserService: Timezone updated", {
    userId,
  })
  return ok(updatedUser)
}

/**
 * ユーザーを削除し、渡された refresh token が本人のものなら失効させる。既に無いユーザーでも成功を返す
 */
export const deleteUser = async (
  userId: number,
  input: { refreshToken?: string },
  repo: { refreshTokenRepository: RefreshTokenRepository; userRepository: UserRepository },
  verifier: RefreshVerifier
): Promise<Result<void>> => {
  /**
   * 既に無いユーザーでも成功にする（二重送信・削除済みの端末から呼ばれても同じ結果になる）。
   * DB の削除を先に行う。Redis の失敗で 500 になっても、再送すれば（ユーザーは消えているので）jti の失効だけが行われる
   */
  const user = await repo.userRepository.findById(userId)
  if (user) {
    await repo.userRepository.deleteById(userId)
  }

  /**
   * 他人の refresh token を消させないよう、本人のものだけ失効させる
   */
  const refreshTokenPayload = input.refreshToken ? verifier(input.refreshToken) : null
  if (refreshTokenPayload && refreshTokenPayload.userId === userId) {
    await repo.refreshTokenRepository.delete(refreshTokenPayload.jti)
  }

  logger.info("UserService: User deleted", {
    userId,
  })
  return ok(undefined)
}
