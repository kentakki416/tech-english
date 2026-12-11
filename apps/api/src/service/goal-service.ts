import type { UserGoal } from "@repo/domain"
import { err, ok, Result, createUnauthorizedError } from "@repo/errors"
import { logger } from "@repo/logger"

import type { UpsertUserGoalInput, UserGoalRepository, UserRepository } from "../repository"

type GoalRepo = { userGoalRepository: UserGoalRepository; userRepository: UserRepository }

/**
 * ユーザーの週の目標を返す。目標を決めていなければ null
 */
export const getUserGoal = async (
  userId: number,
  repo: { userGoalRepository: UserGoalRepository },
): Promise<Result<UserGoal | null>> =>
  /**
   * 読み取りなのでユーザーの存在は確かめない（削除済みなら行が無く null になる）
   */
  ok(await repo.userGoalRepository.findByUserId(userId))

/**
 * ユーザーの週の目標を作るか上書きして、保存した目標を返す。ユーザーが居なければ 401。指標と値の組み合わせは検証しない
 */
export const saveUserGoal = async (
  userId: number,
  data: UpsertUserGoalInput,
  repo: GoalRepo,
): Promise<Result<UserGoal>> => {
  /**
   * 削除済みユーザーの access token（JWT なので最長 15 分は残る）で書き込まれないよう、先にユーザーの存在を確かめて 401 にする
   * （外部キー違反の 500 にしない）
   */
  const user = await repo.userRepository.findById(userId)
  if (!user) {
    logger.debug("GoalService: User not found", {
      userId,
    })
    return err(createUnauthorizedError("User not found"))
  }

  const goal = await repo.userGoalRepository.upsertByUserId(userId, data)
  logger.info("GoalService: Goal saved", {
    userId,
  })
  return ok(goal)
}
