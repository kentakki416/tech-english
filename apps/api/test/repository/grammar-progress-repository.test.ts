import { and, eq, grammarSectionProgress } from "@repo/db"

import type { InsertGrammarActivityInput } from "../../src/repository"
import { DrizzleGrammarProgressRepository } from "../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertGrammarActivity, insertGrammarAnswer, insertGrammarProgress } from "../fixture/grammar-progress"
import { insertAttemptUser } from "../fixture/passage"

const grammarProgressRepository = new DrizzleGrammarProgressRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

/**
 * ISO 8601 の文字列を Date にする
 */
const parseIsoDate = (iso: string): Date => new Date(iso)

/**
 * トランザクションの中の読み取りを確かめた後に投げて、書いた行を巻き戻すエラー
 */
class RollbackForTest extends Error {}

/**
 * 文法の活動の答え（kind = answer）を 1 つ書く入力を作る。clientActivityId は毎回別の UUID
 */
const buildAnswerInput = (userId: number, overrides: Partial<InsertGrammarActivityInput> = {}): InsertGrammarActivityInput => ({
  activeSeconds: 42,
  answer: { choiceIndex: 1, type: "choice" },
  clientActivityId: crypto.randomUUID(),
  correctCount: null,
  exerciseCount: null,
  exerciseKey: "alpha-choice",
  isCorrect: false,
  kind: "answer",
  sectionKey: "alpha.one",
  studyDate: "2026-10-07",
  userId,
  createdAt: parseIsoDate("2026-10-07T03:00:00.000Z"),
  ...overrides,
})

/**
 * 文法の活動をトランザクションの中で 1 行書き、書いた活動を返す
 */
const insertInTransaction = async (input: InsertGrammarActivityInput) =>
  transactionRunner.run(async (tx) => grammarProgressRepository.insertActivity(input, tx))

/**
 * ユーザーの節の進み具合の行を、DB から直接読んで返す。無ければ undefined
 */
const selectProgress = async (userId: number, sectionKey: string) => {
  const [row] = await testDb
    .select()
    .from(grammarSectionProgress)
    .where(and(eq(grammarSectionProgress.userId, userId), eq(grammarSectionProgress.sectionKey, sectionKey)))
  return row
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GrammarProgressRepository", () => {
  describe("insertActivity", () => {
    describe("正常系", () => {
      it("答え・節の完了・章末テストの採点の 3 つの kind を入れ、created_at には渡した createdAt を入れる", async () => {
        const user = await insertAttemptUser()
        const answer = buildAnswerInput(user.id)

        const inserted = await insertInTransaction(answer)
        const completed = await insertInTransaction(buildAnswerInput(user.id, {
          answer: null,
          createdAt: parseIsoDate("2026-10-07T03:05:00.000Z"),
          exerciseKey: null,
          isCorrect: null,
          kind: "complete",
        }))
        const tested = await insertInTransaction(buildAnswerInput(user.id, {
          answer: { items: [{ answer: { choiceIndex: 0, type: "choice" }, exerciseKey: "q-1", isCorrect: true }] },
          correctCount: 1,
          exerciseCount: 1,
          exerciseKey: null,
          isCorrect: null,
          kind: "test",
          sectionKey: "alpha.test",
        }))

        expect(inserted).toEqual({ ...answer, id: expect.any(Number), updatedAt: expect.any(Date) })
        expect(completed).toMatchObject({ createdAt: parseIsoDate("2026-10-07T03:05:00.000Z"), kind: "complete" })
        expect(tested).toMatchObject({ correctCount: 1, exerciseCount: 1, kind: "test", sectionKey: "alpha.test" })
      })
    })

    describe("異常系", () => {
      it("同じユーザーの同じ client_activity_id は一意の索引で入らない（ほかのユーザーなら入る）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        const clientActivityId = crypto.randomUUID()
        await insertInTransaction(buildAnswerInput(user.id, { clientActivityId }))

        await expect(insertInTransaction(buildAnswerInput(user.id, { clientActivityId }))).rejects.toThrow()
        await expect(insertInTransaction(buildAnswerInput(other.id, { clientActivityId }))).resolves.toMatchObject({ clientActivityId })
      })

      it.each([
        ["答えに is_correct が無い", { isCorrect: null }],
        ["節の完了に答えがある", { kind: "complete" as const, exerciseKey: null, isCorrect: null }],
        ["章末テストの採点に正答数が無い", { exerciseKey: null, isCorrect: null, kind: "test" as const }],
      ])("kind ごとの列の決まり（%s）は CHECK 制約で入らない", async (_label, overrides) => {
        const user = await insertAttemptUser()

        await expect(insertInTransaction(buildAnswerInput(user.id, overrides))).rejects.toThrow()
      })

      it("章末テストの採点の正答数は 0〜問題の数で、超えると CHECK 制約で入らない（境界値）", async () => {
        const user = await insertAttemptUser()
        /**
         * 章末テストの採点（kind = test）の活動を書く入力を、正答数を correctCount にして作る
         */
        const buildTestActivityInput = (correctCount: number) => buildAnswerInput(user.id, {
          answer: { items: [] },
          correctCount,
          exerciseCount: 3,
          exerciseKey: null,
          isCorrect: null,
          kind: "test",
          sectionKey: "alpha.test",
        })

        await expect(insertInTransaction(buildTestActivityInput(3))).resolves.toMatchObject({ correctCount: 3 })
        await expect(insertInTransaction(buildTestActivityInput(4))).rejects.toThrow()
      })

      it("active_seconds が 1,800 を超えると CHECK 制約で入らない（境界値）", async () => {
        const user = await insertAttemptUser()

        await expect(insertInTransaction(buildAnswerInput(user.id, { activeSeconds: 1800 }))).resolves.toMatchObject({ activeSeconds: 1800 })
        await expect(insertInTransaction(buildAnswerInput(user.id, { activeSeconds: 1801 }))).rejects.toThrow()
      })
    })
  })

  describe("findSectionAnswers", () => {
    describe("正常系", () => {
      it("その節の答えだけを id の順に返す（created_at が id と逆でも id の順）", async () => {
        const user = await insertAttemptUser()
        const first = await insertGrammarAnswer(user.id, { createdAt: parseIsoDate("2026-10-07T03:10:00.000Z"), isCorrect: false })
        const second = await insertGrammarAnswer(user.id, { answer: { text: "is called", type: "fill_blank" }, createdAt: parseIsoDate("2026-10-07T03:00:00.000Z"), exerciseKey: "alpha-fill" })

        expect(await grammarProgressRepository.findSectionAnswers(user.id, "alpha.one")).toEqual([
          { id: first.id, answer: { choiceIndex: 0, type: "choice" }, exerciseKey: "alpha-choice", isCorrect: false, createdAt: parseIsoDate("2026-10-07T03:10:00.000Z") },
          { id: second.id, answer: { text: "is called", type: "fill_blank" }, exerciseKey: "alpha-fill", isCorrect: true, createdAt: parseIsoDate("2026-10-07T03:00:00.000Z") },
        ])
      })

      it("tx を渡すと、同じトランザクションで入れたまだコミットしていない答えも見える", async () => {
        const user = await insertAttemptUser()
        let seen: string[] = []

        await expect(transactionRunner.run(async (tx) => {
          await grammarProgressRepository.insertActivity(buildAnswerInput(user.id), tx)
          seen = (await grammarProgressRepository.findSectionAnswers(user.id, "alpha.one", { tx })).map((answer) => answer.exerciseKey)
          throw new RollbackForTest()
        })).rejects.toThrow(RollbackForTest)

        expect(seen).toEqual(["alpha-choice"])
        expect(await grammarProgressRepository.findSectionAnswers(user.id, "alpha.one")).toEqual([])
      })
    })

    describe("異常系", () => {
      it("ほかの節・ほかのユーザーの答えと、節の完了の行は返さない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarAnswer(user.id, { exerciseKey: "alpha-two-1", sectionKey: "alpha.two" })
        await insertGrammarAnswer(other.id)
        await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07" })

        expect(await grammarProgressRepository.findSectionAnswers(user.id, "alpha.one")).toEqual([])
      })
    })
  })

  describe("findActivityByClientId", () => {
    describe("正常系", () => {
      it("そのユーザーの client_activity_id の活動を返す", async () => {
        const user = await insertAttemptUser()
        const row = await insertGrammarAnswer(user.id)

        const found = await transactionRunner.run(async (tx) => grammarProgressRepository.findActivityByClientId(user.id, row.clientActivityId, tx))

        expect(found).toMatchObject({ id: row.id, exerciseKey: "alpha-choice", kind: "answer" })
      })
    })

    describe("異常系", () => {
      it("ほかのユーザーの client_activity_id なら null", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        const row = await insertGrammarAnswer(other.id)

        expect(await transactionRunner.run(async (tx) => grammarProgressRepository.findActivityByClientId(user.id, row.clientActivityId, tx))).toBeNull()
      })
    })
  })

  describe("findLatestActivityCreatedAt", () => {
    describe("正常系", () => {
      it("kind を問わず、そのユーザーの活動の created_at の最大を返す（後に入れた行ではなく時刻の最大。ほかのユーザーの行は見ない）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarAnswer(user.id, { createdAt: parseIsoDate("2026-10-07T03:00:00.005Z") })
        await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07", createdAt: parseIsoDate("2026-10-07T03:00:00.004Z") })
        await insertGrammarActivity(other.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07", createdAt: parseIsoDate("2026-10-07T03:00:00.009Z") })

        const latest = await transactionRunner.run(async (tx) => grammarProgressRepository.findLatestActivityCreatedAt(user.id, tx))

        expect(latest).toEqual(parseIsoDate("2026-10-07T03:00:00.005Z"))
      })
    })

    describe("異常系", () => {
      it("活動が無ければ null", async () => {
        const user = await insertAttemptUser()

        expect(await transactionRunner.run(async (tx) => grammarProgressRepository.findLatestActivityCreatedAt(user.id, tx))).toBeNull()
      })
    })
  })

  describe("insertProgressIfAbsent", () => {
    describe("正常系", () => {
      it("行が無ければ途中の行を作り、2 回呼んでも 1 行のまま（後の設問の数で上書きしない）", async () => {
        const user = await insertAttemptUser()

        await transactionRunner.run(async (tx) => grammarProgressRepository.insertProgressIfAbsent({ exerciseCount: 3, sectionKey: "alpha.one", userId: user.id }, tx))
        await transactionRunner.run(async (tx) => grammarProgressRepository.insertProgressIfAbsent({ exerciseCount: 4, sectionKey: "alpha.one", userId: user.id }, tx))

        expect(await testDb.$count(grammarSectionProgress, eq(grammarSectionProgress.userId, user.id))).toBe(1)
        expect(await selectProgress(user.id, "alpha.one")).toMatchObject({ completedAt: null, exerciseCount: 3 })
      })
    })
  })

  describe("markCompleted", () => {
    /**
     * 節 alpha.one を完了にする入力を、完了させた活動を activityId にして作る
     */
    const buildMarkCompletedInput = (userId: number, activityId: number) => ({
      activityId,
      completedAt: parseIsoDate("2026-10-07T03:30:00.000Z"),
      completedStudyDate: "2026-10-07",
      correctCount: 2,
      exerciseCount: 3,
      sectionKey: "alpha.one",
      userId,
    })

    describe("正常系", () => {
      it("途中の行を完了にして true", async () => {
        const user = await insertAttemptUser()
        await insertGrammarProgress(user.id, { sectionKey: "alpha.one" })

        const isUpdated = await transactionRunner.run(async (tx) => grammarProgressRepository.markCompleted(buildMarkCompletedInput(user.id, 77), tx))

        expect(isUpdated).toBe(true)
        expect(await selectProgress(user.id, "alpha.one")).toMatchObject({
          completedActivityId: 77,
          completedAt: parseIsoDate("2026-10-07T03:30:00.000Z"),
          completedStudyDate: "2026-10-07",
          correctCount: 2,
          exerciseCount: 3,
        })
      })

      it("行が無ければ完了の状態で作って true", async () => {
        const user = await insertAttemptUser()

        const isUpdated = await transactionRunner.run(async (tx) => grammarProgressRepository.markCompleted(buildMarkCompletedInput(user.id, 77), tx))

        expect(isUpdated).toBe(true)
        expect(await selectProgress(user.id, "alpha.one")).toMatchObject({ completedActivityId: 77, correctCount: 2 })
      })
    })

    describe("異常系", () => {
      it("完了済みの行は変えずに false（2 つの完了が同時に届いても 1 つだけが完了させる）", async () => {
        const user = await insertAttemptUser()
        await transactionRunner.run(async (tx) => grammarProgressRepository.markCompleted(buildMarkCompletedInput(user.id, 77), tx))

        const isUpdated = await transactionRunner.run(async (tx) => grammarProgressRepository.markCompleted({ ...buildMarkCompletedInput(user.id, 88), correctCount: 3 }, tx))

        expect(isUpdated).toBe(false)
        expect(await selectProgress(user.id, "alpha.one")).toMatchObject({ completedActivityId: 77, correctCount: 2 })
      })
    })
  })

  describe("grammar_section_progress の CHECK 制約", () => {
    describe("正常系", () => {
      it("完了の列が全部そろい、1 回目の正解の数が設問の数ちょうどなら入る（境界値）", async () => {
        const user = await insertAttemptUser()

        await expect(insertGrammarProgress(user.id, {
          completedActivityId: 1,
          completedAt: parseIsoDate("2026-10-07T03:30:00.000Z"),
          completedStudyDate: "2026-10-07",
          correctCount: 3,
          exerciseCount: 3,
          sectionKey: "alpha.one",
        })).resolves.toMatchObject({ correctCount: 3 })
      })
    })

    describe("異常系", () => {
      it.each([
        ["完了の時刻だけがある", { completedAt: parseIsoDate("2026-10-07T03:30:00.000Z") }],
        ["1 回目の正解の数だけがある", { correctCount: 1 }],
        ["完了の列のうち活動の ID が無い", { completedAt: parseIsoDate("2026-10-07T03:30:00.000Z"), completedStudyDate: "2026-10-07", correctCount: 1 }],
      ])("完了の列がそろっていない（%s）と入らない", async (_label, values) => {
        const user = await insertAttemptUser()

        await expect(insertGrammarProgress(user.id, { ...values, sectionKey: "alpha.one" })).rejects.toThrow()
      })

      it("1 回目の正解の数が設問の数を超えると入らない（境界値）", async () => {
        const user = await insertAttemptUser()

        await expect(insertGrammarProgress(user.id, {
          completedActivityId: 1,
          completedAt: parseIsoDate("2026-10-07T03:30:00.000Z"),
          completedStudyDate: "2026-10-07",
          correctCount: 4,
          exerciseCount: 3,
          sectionKey: "alpha.one",
        })).rejects.toThrow()
      })
    })
  })

  describe("findProgress・findProgressList", () => {
    describe("正常系", () => {
      it("そのユーザーの行を section_key の順に返し、1 つの節の行も引ける", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarProgress(user.id, { sectionKey: "alpha.two" })
        await insertGrammarProgress(user.id, { completedActivityId: 5, completedAt: parseIsoDate("2026-10-07T03:30:00.000Z"), completedStudyDate: "2026-10-07", correctCount: 3, sectionKey: "alpha.one" })
        await insertGrammarProgress(other.id, { sectionKey: "alpha.one" })

        expect((await grammarProgressRepository.findProgressList(user.id)).map((progress) => progress.sectionKey)).toEqual(["alpha.one", "alpha.two"])
        expect(await grammarProgressRepository.findProgress(user.id, "alpha.one")).toEqual({
          id: expect.any(Number),
          completedActivityId: 5,
          completedAt: parseIsoDate("2026-10-07T03:30:00.000Z"),
          completedStudyDate: "2026-10-07",
          correctCount: 3,
          exerciseCount: 3,
          sectionKey: "alpha.one",
          userId: user.id,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
      })
    })

    describe("異常系", () => {
      it("行が無ければ null・空", async () => {
        const user = await insertAttemptUser()

        expect(await grammarProgressRepository.findProgress(user.id, "alpha.one")).toBeNull()
        expect(await grammarProgressRepository.findProgressList(user.id)).toEqual([])
      })
    })
  })

  describe("countTestSubmissions", () => {
    describe("正常系", () => {
      it("章末テストの採点の行を章末テストごとに数える（答え・完了とほかのユーザーの行は数えない）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarActivity(user.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-08" })
        await insertGrammarActivity(user.id, { kind: "test", sectionKey: "beta.test", studyDate: "2026-10-08" })
        await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-08" })
        await insertGrammarAnswer(user.id)
        await insertGrammarActivity(other.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-08" })

        expect(await grammarProgressRepository.countTestSubmissions(user.id)).toEqual([
          { sectionKey: "alpha.test", submissionCount: 2 },
          { sectionKey: "beta.test", submissionCount: 1 },
        ])
      })
    })
  })

  describe("findTestSubmissions", () => {
    /**
     * 章 alpha の章末テストの採点（kind = test。2 問のうち 1 問正解）の活動を書く入力を作る
     */
    const buildTestInput = (userId: number, overrides: Partial<InsertGrammarActivityInput> = {}) => buildAnswerInput(userId, {
      answer: { items: [{ answer: { choiceIndex: 0, type: "choice" }, exerciseKey: "q-1", isCorrect: true }, { answer: { text: "calls", type: "fill_blank" }, exerciseKey: "q-2", isCorrect: false }] },
      correctCount: 1,
      exerciseCount: 2,
      exerciseKey: null,
      isCorrect: null,
      kind: "test",
      sectionKey: "alpha.test",
      ...overrides,
    })

    describe("正常系", () => {
      it("insertActivity で入れた採点の行を、答えの items・正答数・問題の数を持つ形で id の順に返す（created_at が id と逆でも id の順）", async () => {
        const user = await insertAttemptUser()
        const first = await insertInTransaction(buildTestInput(user.id, { createdAt: parseIsoDate("2026-10-07T03:00:01.000Z") }))
        const second = await insertInTransaction(buildTestInput(user.id, { correctCount: 2, createdAt: parseIsoDate("2026-10-07T03:00:00.000Z") }))

        const submissions = await grammarProgressRepository.findTestSubmissions(user.id, "alpha.test")

        expect(submissions.map((submission) => submission.id)).toEqual([first.id, second.id])
        expect(submissions[0]).toEqual({
          id: first.id,
          answerItems: [
            { answer: { choiceIndex: 0, type: "choice" }, exerciseKey: "q-1", isCorrect: true },
            { answer: { text: "calls", type: "fill_blank" }, exerciseKey: "q-2", isCorrect: false },
          ],
          clientActivityId: first.clientActivityId,
          correctCount: 1,
          exerciseCount: 2,
          sectionKey: "alpha.test",
          studyDate: "2026-10-07",
          createdAt: parseIsoDate("2026-10-07T03:00:01.000Z"),
        })
      })
    })

    describe("異常系", () => {
      it("ほかの章・ほかのユーザーの採点と、答え・完了の行は返さない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarActivity(user.id, { kind: "test", sectionKey: "beta.test", studyDate: "2026-10-07" })
        await insertGrammarActivity(other.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.test", studyDate: "2026-10-07" })
        await insertGrammarAnswer(user.id, { sectionKey: "alpha.test" })

        expect(await grammarProgressRepository.findTestSubmissions(user.id, "alpha.test")).toEqual([])
      })
    })
  })

  describe("saveTestProgress", () => {
    /**
     * 章末テスト alpha.test の採点を節の進み具合に書く入力を作る。問題の数は 3
     */
    const buildSaveTestProgressInput = (userId: number, overrides: { activityId: number; bestCorrectCount: number; completedAt: Date; studyDate: string }) => ({
      bestExerciseCount: 3,
      sectionKey: "alpha.test",
      userId,
      ...overrides,
    })

    describe("正常系", () => {
      it("初めては完了の行として入れ、2 回目は完了の列を変えずに最高点と問題の数だけを変える", async () => {
        const user = await insertAttemptUser()

        await transactionRunner.run(async (tx) => grammarProgressRepository.saveTestProgress(
          buildSaveTestProgressInput(user.id, { activityId: 11, bestCorrectCount: 2, completedAt: parseIsoDate("2026-10-07T03:00:00.000Z"), studyDate: "2026-10-07" }),
          tx,
        ))
        expect(await selectProgress(user.id, "alpha.test")).toMatchObject({
          completedActivityId: 11,
          completedAt: parseIsoDate("2026-10-07T03:00:00.000Z"),
          completedStudyDate: "2026-10-07",
          correctCount: 2,
          exerciseCount: 3,
        })

        await transactionRunner.run(async (tx) => grammarProgressRepository.saveTestProgress(
          { ...buildSaveTestProgressInput(user.id, { activityId: 12, bestCorrectCount: 4, completedAt: parseIsoDate("2026-10-08T03:00:00.000Z"), studyDate: "2026-10-08" }), bestExerciseCount: 4 },
          tx,
        ))
        expect(await selectProgress(user.id, "alpha.test")).toMatchObject({
          completedActivityId: 11,
          completedAt: parseIsoDate("2026-10-07T03:00:00.000Z"),
          completedStudyDate: "2026-10-07",
          correctCount: 4,
          exerciseCount: 4,
        })
      })
    })
  })
})
