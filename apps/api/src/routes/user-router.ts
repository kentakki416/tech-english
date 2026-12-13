import { Router } from "express"

import { UserAnalyticsController } from "../controller/user/analytics"
import { UserAttemptsController } from "../controller/user/attempts"
import { UserCalendarController } from "../controller/user/calendar"
import { UserDeleteController } from "../controller/user/delete"
import { UserGetController } from "../controller/user/get"
import { UserGetGoalController } from "../controller/user/get-goal"
import { UserGetPlanController } from "../controller/user/get-plan"
import { UserGetReminderController } from "../controller/user/get-reminder"
import { UserHistoryController } from "../controller/user/history"
import { UserProgressController } from "../controller/user/progress"
import { UserPutGoalController } from "../controller/user/put-goal"
import { UserPutReminderController } from "../controller/user/put-reminder"
import { UserStatsController } from "../controller/user/stats"
import { UserUpdateController } from "../controller/user/update"

type UserRouterControllers = {
  analytics?: UserAnalyticsController
  attempts?: UserAttemptsController
  calendar?: UserCalendarController
  delete?: UserDeleteController
  get?: UserGetController
  getGoal?: UserGetGoalController
  getPlan?: UserGetPlanController
  getReminder?: UserGetReminderController
  history?: UserHistoryController
  progress?: UserProgressController
  putGoal?: UserPutGoalController
  putReminder?: UserPutReminderController
  stats?: UserStatsController
  update?: UserUpdateController
}

/**
 * ログイン中のユーザー自身の API（プロフィール・退会・学習の成績と記録と分析・目標・プラン・リマインダー）の router を作る。渡された Controller のルートだけを登録する
 */
export const userRouter = (controllers: UserRouterControllers): Router => {
  const router = Router()

  if (controllers.get) {
    const controller = controllers.get
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.update) {
    const controller = controllers.update
    router.patch("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.delete) {
    const controller = controllers.delete
    router.delete("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.stats) {
    const controller = controllers.stats
    router.get("/stats", async (req, res) => controller.execute(req, res))
  }

  if (controllers.progress) {
    const controller = controllers.progress
    router.get("/progress", async (req, res) => controller.execute(req, res))
  }

  if (controllers.analytics) {
    const controller = controllers.analytics
    router.get("/analytics", async (req, res) => controller.execute(req, res))
  }

  if (controllers.calendar) {
    const controller = controllers.calendar
    router.get("/calendar", async (req, res) => controller.execute(req, res))
  }

  if (controllers.attempts) {
    const controller = controllers.attempts
    router.get("/attempts", async (req, res) => controller.execute(req, res))
  }

  if (controllers.history) {
    const controller = controllers.history
    router.get("/history", async (req, res) => controller.execute(req, res))
  }

  if (controllers.getGoal) {
    const controller = controllers.getGoal
    router.get("/goal", async (req, res) => controller.execute(req, res))
  }

  if (controllers.putGoal) {
    const controller = controllers.putGoal
    router.put("/goal", async (req, res) => controller.execute(req, res))
  }

  if (controllers.getPlan) {
    const controller = controllers.getPlan
    router.get("/plan", async (req, res) => controller.execute(req, res))
  }

  if (controllers.getReminder) {
    const controller = controllers.getReminder
    router.get("/reminder", async (req, res) => controller.execute(req, res))
  }

  if (controllers.putReminder) {
    const controller = controllers.putReminder
    router.put("/reminder", async (req, res) => controller.execute(req, res))
  }

  return router
}
