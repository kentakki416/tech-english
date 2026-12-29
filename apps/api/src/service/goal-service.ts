import { sortStudyWeekdays, type UserGoal } from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"
import { logger } from "@repo/logger"

import type { UserGoalRepository, UserRepository } from "../repository"

export type SaveUserGoalInput = Pick<UserGoal, "goalText" | "studySchedule" | "targetDate">

/**
 * ユーザーの目標を返す。目標を決めていなければ null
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
 * ユーザーの目標を作るか上書きして、保存した目標を返す。予定の曜日は月曜からの順に並べて保存する。ユーザーが居なければ 401
 */
export const saveUserGoal = async (
  input: { data: SaveUserGoalInput; userId: number },
  repo: { userGoalRepository: UserGoalRepository; userRepository: UserRepository },
): Promise<Result<UserGoal>> => {
  const { data, userId } = input
  /**
   * 削除済みユーザーの access token（JWT なので最長 15 分は残る）で書き込まれないよう、先にユーザーの存在を確かめて 401 にする
   * （外部キー違反の 500 にしない）
   */
  const user = await repo.userRepository.findById(userId)
  if (!user) {
    logger.debug("GoalService: User not found", {
      userId,
    })
    return err(unauthorizedError("User not found"))
  }

  const goal = await repo.userGoalRepository.upsertByUserId(userId, {
    goalText: data.goalText,
    studySchedule: data.studySchedule && { ...data.studySchedule, weekdays: sortStudyWeekdays(data.studySchedule.weekdays) },
    targetDate: data.targetDate,
  })
  logger.info("GoalService: Goal saved", {
    userId,
  })
  return ok(goal)
}
