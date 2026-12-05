import { completeGrammarSection } from "../../../src/service/grammar-progress-service"

import { buildAnswer, buildGrammarActivity, buildProgress, CLIENT_ACTIVITY_ID, createGrammarProgressRepo, FIXED_NOW, TODAY, TX, USER } from "./fixtures"

const DEPS = { now: FIXED_NOW }

const INPUT = { activeSeconds: 35, clientActivityId: CLIENT_ACTIVITY_ID }

/**
 * alpha.one の 3 問のうち、alpha-choice は 1 回目に間違えて解き直し済み、残り 2 問は 1 回目で正解
 */
const READY_ANSWERS = [
  buildAnswer("alpha-choice", false, 1),
  buildAnswer("alpha-reorder", true, 2),
  buildAnswer("alpha-fill", true, 3),
  buildAnswer("alpha-choice", true, 4),
]

describe("completeGrammarSection", () => {
  describe("正常系", () => {
    it("条件を満たした初めての完了は、now の createdAt で活動を入れ、1 回目の正解の数で節を完了にし、同じ tx で現在地のマスを活動で埋める", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)

      const result = await completeGrammarSection(USER.id, "alpha.one", INPUT, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: true } })
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(
        {
          activeSeconds: 35,
          answer: null,
          clientActivityId: CLIENT_ACTIVITY_ID,
          correctCount: null,
          exerciseCount: null,
          exerciseKey: null,
          isCorrect: null,
          kind: "complete",
          sectionKey: "alpha.one",
          studyDate: TODAY,
          userId: USER.id,
          createdAt: FIXED_NOW,
        },
        TX,
      )
      expect(repo.grammarProgressRepository.markCompleted).toHaveBeenCalledWith(
        {
          activityId: 200,
          completedAt: FIXED_NOW,
          completedStudyDate: TODAY,
          correctCount: 2,
          exerciseCount: 3,
          sectionKey: "alpha.one",
          userId: USER.id,
        },
        TX,
      )
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith(
        [{ completedAt: FIXED_NOW, grammarActivityId: 200, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id }],
        TX,
      )
    })

    it("完了済みの節は条件を見ずに活動（学習時間）だけ記録し、isFirstCompletion は false", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findProgress.mockResolvedValue(
        buildProgress({ completedActivityId: 50, completedAt: FIXED_NOW, completedStudyDate: TODAY, correctCount: 2 }),
      )

      const result = await completeGrammarSection(USER.id, "alpha.one", INPUT, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: false } })
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledTimes(1)
      expect(repo.grammarProgressRepository.markCompleted).not.toHaveBeenCalled()
    })

    it.each([
      ["この活動が完了させた", 100, true],
      ["別の活動が完了させた（復習の完了の再送）", 50, false],
    ])("同じ client_activity_id の再送は記録しなおさず（パスのマスも埋めない）、%s なら isFirstCompletion は %s", async (_label, completedActivityId, isFirstCompletion) => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(
        buildGrammarActivity({ id: 100, answer: null, exerciseKey: null, isCorrect: null, kind: "complete" }),
      )
      repo.grammarProgressRepository.findProgress.mockResolvedValue(buildProgress({ completedActivityId, completedAt: FIXED_NOW, completedStudyDate: TODAY, correctCount: 2 }))

      const result = await completeGrammarSection(USER.id, "alpha.one", INPUT, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion } })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.markCompleted).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
    })

    it("同時に別の完了が先に完了させていたら（markCompleted が false）、isFirstCompletion は false", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)
      repo.grammarProgressRepository.markCompleted.mockResolvedValue(false)

      const result = await completeGrammarSection(USER.id, "alpha.one", INPUT, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: false } })
    })
  })

  describe("異常系", () => {
    it.each([
      ["未回答の設問がある", READY_ANSWERS.slice(0, 2)],
      ["1 回目に間違えた設問を解き直していない（境界値）", READY_ANSWERS.slice(0, 3)],
    ])("%s なら CONFLICT（409）で、何も記録しない（パスのマスも埋めない）", async (_label, answers) => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(answers)

      const result = await completeGrammarSection(USER.id, "alpha.one", INPUT, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 409, type: "CONFLICT" }, ok: false })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.markCompleted).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
    })

    it("節が無ければ NOT_FOUND（404）", async () => {
      const repo = createGrammarProgressRepo()

      const result = await completeGrammarSection(USER.id, "beta.one", INPUT, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
      expect(repo.transactionRunner.run).not.toHaveBeenCalled()
    })

    it.each([
      ["答え", buildGrammarActivity()],
      ["別の節の完了", buildGrammarActivity({ answer: null, exerciseKey: null, isCorrect: null, kind: "complete", sectionKey: "alpha.two" })],
    ])("同じ client_activity_id が %s に使われていれば CONFLICT（409）", async (_label, existing) => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(existing)

      const result = await completeGrammarSection(USER.id, "alpha.one", INPUT, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 409, type: "CONFLICT" }, ok: false })
    })

    it("ユーザーが無ければ UNAUTHORIZED（401）", async () => {
      const repo = createGrammarProgressRepo()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await completeGrammarSection(USER.id, "alpha.one", INPUT, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
    })
  })
})
