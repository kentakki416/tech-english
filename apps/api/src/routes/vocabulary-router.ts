import { Router } from "express"

import { VocabularyReviewController } from "../controller/vocabulary/review"
import { VocabularySessionController } from "../controller/vocabulary/session"
import { VocabularySummaryController } from "../controller/vocabulary/summary"
import { VocabularyWordsController } from "../controller/vocabulary/words"

type VocabularyRouterControllers = {
  review?: VocabularyReviewController
  session?: VocabularySessionController
  summary?: VocabularySummaryController
  words?: VocabularyWordsController
}

/**
 * 単語の復習の API（復習の答え・今日のカード・カードの数のまとめ・単語の一覧）の router を作る。渡された Controller のルートだけを登録する。
 * 認証必須（PUBLIC_PATHS に入れない）
 */
export const vocabularyRouter = (controllers: VocabularyRouterControllers): Router => {
  const router = Router()

  if (controllers.review) {
    const controller = controllers.review
    router.post("/review", async (req, res) => controller.execute(req, res))
  }

  if (controllers.session) {
    const controller = controllers.session
    router.get("/session", async (req, res) => controller.execute(req, res))
  }

  if (controllers.summary) {
    const controller = controllers.summary
    router.get("/summary", async (req, res) => controller.execute(req, res))
  }

  if (controllers.words) {
    const controller = controllers.words
    router.get("/words", async (req, res) => controller.execute(req, res))
  }

  return router
}
