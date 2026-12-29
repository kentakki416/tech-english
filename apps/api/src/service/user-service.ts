import { User } from "@repo/domain"
import { err, ok, Result, serviceUnavailableError, unauthorizedError } from "@repo/errors"
import { logger } from "@repo/logger"

import type { IStripeBillingClient } from "../client/stripe-billing"
import { BILLING_USER_LOCK_TIMEOUT_MS } from "../const"
import { RefreshTokenRepository, StripeCustomerRepository, TransactionRunner, UserRepository } from "../repository"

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
    return err(unauthorizedError("User not found"))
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
  input: { timezone: string; userId: number },
  repo: { userRepository: UserRepository }
): Promise<Result<User>> => {
  /**
   * 削除済みユーザーの access token が残っている場合（access token は JWT なので最長 15 分は失効させられない）
   */
  const user = await repo.userRepository.findById(input.userId)
  if (!user) {
    logger.debug("UserService: User not found", {
      userId: input.userId,
    })
    return err(unauthorizedError("User not found"))
  }

  const updatedUser = await repo.userRepository.updateTimezone(input.userId, input.timezone)
  logger.info("UserService: Timezone updated", {
    userId: input.userId,
  })
  return ok(updatedUser)
}

/**
 * ユーザーを削除し、渡された refresh token が本人のものなら失効させる。既に無いユーザーでも成功を返す。
 * ユーザーの行をロックした中で、Stripe の顧客があれば、削除の前に開いている申し込み（Checkout）を閉じ、終わっていない購読をすべて即時に解約する。
 * Stripe の呼び出しに失敗したら throw して削除しない。顧客があるのに決済をつないでいない（解約できない）環境では 503 を返して削除しない
 */
export const deleteUser = async (
  input: { refreshToken?: string; userId: number },
  repo: {
    refreshTokenRepository: RefreshTokenRepository
    stripeCustomerRepository: StripeCustomerRepository
    transactionRunner: TransactionRunner
    userRepository: UserRepository
  },
  deps: { refreshVerifier: RefreshVerifier; stripeBillingClient: IStripeBillingClient | null },
): Promise<Result<void>> => {
  const { userId } = input
  /**
   * 既に無いユーザーでも成功にする（二重送信・削除済みの端末から呼ばれても同じ結果になる）。
   * DB の削除を先に行う。Redis の失敗で 500 になっても、再送すれば（ユーザーは消えているので）jti の失効だけが行われる
   */
  const user = await repo.userRepository.findById(userId)
  if (user) {
    const deleted = await repo.transactionRunner.run(async (tx): Promise<Result<void>> => {
      /**
       * 同じユーザーの申し込み（Checkout）と 1 つずつ進め、Checkout を閉じた後に新しい Checkout が開かないようにする
       */
      if (!(await repo.userRepository.lockUser(userId, tx))) return ok(undefined)
      /**
       * 先に消すと、Stripe の請求だけが続き、利用者は解約の画面にも入れなくなる
       */
      const customer = await repo.stripeCustomerRepository.findByUserId(userId, { tx })
      if (customer !== null) {
        if (deps.stripeBillingClient === null) return err(serviceUnavailableError("Billing is not configured"))
        /**
         * 先に閉じるのは、解約した後に開いていた Checkout が完了して、顧客の行の無い購読（請求だけが続く）ができないようにするため
         */
        await deps.stripeBillingClient.expireOpenCheckoutSessions(customer.stripeCustomerId)
        await deps.stripeBillingClient.cancelUnfinishedSubscriptions(customer.stripeCustomerId)
      }
      await repo.userRepository.deleteById(userId, tx)
      return ok(undefined)
    }, { lockTimeoutMs: BILLING_USER_LOCK_TIMEOUT_MS })
    if (!deleted.ok) return deleted
  }

  /**
   * 他人の refresh token を消させないよう、本人のものだけ失効させる
   */
  const refreshTokenPayload = input.refreshToken ? deps.refreshVerifier(input.refreshToken) : null
  if (refreshTokenPayload && refreshTokenPayload.userId === userId) {
    await repo.refreshTokenRepository.delete(refreshTokenPayload.jti)
  }

  logger.info("UserService: User deleted", {
    userId,
  })
  return ok(undefined)
}
