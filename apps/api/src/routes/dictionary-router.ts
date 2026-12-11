import { Router } from "express"

import { DictionaryLookupController } from "../controller/dictionary/lookup"

type DictionaryRouterControllers = {
  lookup?: DictionaryLookupController
}

/**
 * 英単語を辞書で引く API の router を作る。渡された Controller のルートだけを登録する。
 * 認証必須（PUBLIC_PATHS に入れない）
 */
export const createDictionaryRouter = (controllers: DictionaryRouterControllers): Router => {
  const router = Router()

  if (controllers.lookup) {
    const controller = controllers.lookup
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  return router
}
