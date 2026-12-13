import { PUBLIC_PATHS } from "../../src/const"
import { TrialGradeController } from "../../src/controller/trial/grade"
import { TrialPassageController } from "../../src/controller/trial/passage"
import { trialRouter } from "../../src/routes/trial-router"
import { createMockPassageRepository } from "../fixture/passage-repository-mock"

describe("trialRouter", () => {
  describe("正常系", () => {
    it("PUBLIC_PATHS で token が無くても通るので、試せる問題を読む GET と採点の POST だけを登録する", () => {
      const passageRepository = createMockPassageRepository()
      /**
       * router が受ける controller を全部渡す（キーを足すと型エラーになり、足したルートもここで確かめることになる）
       */
      const controllers: Required<Parameters<typeof trialRouter>[0]> = {
        grade: new TrialGradeController(passageRepository),
        passage: new TrialPassageController(passageRepository),
      }
      const router = trialRouter(controllers)

      const routes = router.stack.map((layer) => ({ methods: layer.route?.stack.map((handler) => handler.method), path: layer.route?.path }))

      expect(routes).toEqual([
        { methods: ["get"], path: "/passage" },
        { methods: ["post"], path: "/passage/:id/grade" },
      ])
      expect(PUBLIC_PATHS).toContain("/api/trial")
    })
  })
})
