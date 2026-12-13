import { resolveStudyScheduleFromWeeklyGoal, sortStudyWeekdays, type StudySchedule, type UserGoal, type WeeklyGoal } from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"
import { logger } from "@repo/logger"

import type { UserGoalRepository, UserRepository } from "../repository"

type GoalRepo = { userGoalRepository: UserGoalRepository; userRepository: UserRepository }

/**
 * 保存する予定。予定（studySchedule）か、予定を知らない画面が送る週の目標（weeklyGoal）のどちらかで受ける。どちらも null は予定を消す
 */
export type StudyScheduleInput = { studySchedule: StudySchedule | null } | { weeklyGoal: WeeklyGoal | null }

export type SaveUserGoalInput = Pick<UserGoal, "goalText" | "targetDate"> & StudyScheduleInput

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
 * ユーザーの目標を作るか上書きして、保存した目標を返す。週の目標で受けたときは予定に直して保存する。ユーザーが居なければ 401
 */
export const saveUserGoal = async (
  userId: number,
  data: SaveUserGoalInput,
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
    return err(unauthorizedError("User not found"))
  }

  const studySchedule = "studySchedule" in data
    ? data.studySchedule && { ...data.studySchedule, weekdays: sortStudyWeekdays(data.studySchedule.weekdays) }
    : resolveStudyScheduleFromWeeklyGoal(
      /**
       * 今の予定と比べて残すかを決めるので、read replica の遅れで古い予定と比べて曜日を消さないよう primary から読む
       */
      (await repo.userGoalRepository.findByUserId(userId, { fromPrimary: true }))?.studySchedule ?? null,
      data.weeklyGoal,
    )
  const goal = await repo.userGoalRepository.upsertByUserId(userId, {
    goalText: data.goalText,
    studySchedule,
    targetDate: data.targetDate,
  })
  logger.info("GoalService: Goal saved", {
    userId,
  })
  return ok(goal)
}
