import { Router } from "express"

import { AuthDevLoginController } from "../controller/auth/dev-login"
import { AuthGitHubController } from "../controller/auth/github"
import { AuthGoogleController } from "../controller/auth/google"
import { AuthLogoutController } from "../controller/auth/logout"
import { AuthRefreshController } from "../controller/auth/refresh"

type AuthRouterControllers = {
  devLogin?: AuthDevLoginController
  github?: AuthGitHubController
  google?: AuthGoogleController
  logout?: AuthLogoutController
  refresh?: AuthRefreshController
}

/**
 * ユーザーのログイン（GitHub・Google・開発用）・token の更新・ログアウトの API の router を作る。渡された Controller のルートだけを登録する
 */
export const createAuthRouter = (controllers: AuthRouterControllers): Router => {
  const router = Router()

  if (controllers.github) {
    const controller = controllers.github
    router.post("/github", async (req, res) => controller.execute(req, res))
  }

  if (controllers.google) {
    const controller = controllers.google
    router.post("/google", async (req, res) => controller.execute(req, res))
  }

  if (controllers.devLogin) {
    const controller = controllers.devLogin
    router.post("/dev-login", async (req, res) => controller.execute(req, res))
  }

  if (controllers.refresh) {
    const controller = controllers.refresh
    router.post("/refresh", async (req, res) => controller.execute(req, res))
  }

  if (controllers.logout) {
    const controller = controllers.logout
    router.post("/logout", async (req, res) => controller.execute(req, res))
  }

  return router
}
