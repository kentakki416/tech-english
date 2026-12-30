import { filterVisibleGrammarCatalog, type LearningPathCompletion } from "@repo/domain"

import { getGrammarPathActivityRewards } from "../../../src/service/learning-activity-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"
import { createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import { buildWeeklyMission, createMockWeeklyMissionRepository } from "../../fixture/weekly-mission-repository-mock"

import { createMockLearningRecordRepository, createMockUserRepository, FIXED_NOW, TODAY, USER } from "./fixtures"

const SECTION_COMPLETION = { clientActivityId: "5b1f2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f", kind: "grammar_section_completion" } as const

const TEST_SUBMISSION = { clientActivityId: "7c2d3e4f-2b3c-4d5e-9f0a-1b2c3d4e5f60", kind: "grammar_test_submission" } as const

const ACTIVITY_AT = new Date("2026-12-04T02:00:00.000Z")

const EARLIER = new Date("2026-12-01T00:00:00.000Z")

const EARLIER_ACTIVITY_AT = new Date("2026-12-03T02:00:00.000Z")

const LATER = new Date("2026-12-05T02:00:00.000Z")

const ACTIVITY_ID = 31

const SECTION_XP = [
  { amount: 5, count: 1, kind: "grammar_section_completed" },
  { amount: 6, count: 3, kind: "grammar_section_correct_answers" },
]

const UNIT_XP = { amount: 20, count: 1, kind: "unit_completed" }

/**
 * 章 alpha の学習パスのマスを、キー・見出しと、そのマスでユニットを終えたか・活動の前は取り残しだったかを指定して作る
 */
const buildTile = (key: string, title: string, { isUnitCompleted = false, wasStranded = false } = {}) => ({
  isUnitCompleted,
  key,
  title,
  unitTitle: "alpha の章",
  wasStranded,
})

/**
 * 学習パスの埋まったマスを作る。キーが .test で終われば章末テストのマス、ほかは節のマスにする
 */
const buildCompletion = (tileKey: string, grammarActivityId: number | null, completedAt: Date, id: number): LearningPathCompletion =>
  buildPathCompletion({ id, completedAt, grammarActivityId, tileKey, tileKind: tileKey.endsWith(".test") ? "grammar_test" : "grammar_section" })

/**
 * getGrammarPathActivityRewards に渡す repo の mock を、埋まったマスを completions にして作る。カタログは fixture の章 alpha（alpha.one → alpha.two → alpha.test）で、
 * 活動は ACTIVITY_AT に保存した節の完了（ID 31・初めての完了で 3 問正解）
 */
const setup = (completions: LearningPathCompletion[] = []) => {
  const learningRecordRepository = createMockLearningRecordRepository()
  learningRecordRepository.findGrammarActivityFacts.mockResolvedValue({
    activityId: ACTIVITY_ID,
    completedCorrectCount: 3,
    kind: "complete",
    sectionKey: "alpha.one",
    studyDate: TODAY,
    createdAt: ACTIVITY_AT,
  })
  learningRecordRepository.findStudyDates.mockResolvedValue([TODAY])
  const userRepository = createMockUserRepository()
  userRepository.findById.mockResolvedValue(USER)
  const learningPathRepository = createMockLearningPathRepository()
  learningPathRepository.findCompletions.mockResolvedValue(completions)
  return {
    grammarContentRepository: createMockGrammarContentRepository(),
    learningPathRepository,
    learningRecordRepository,
    streakRescueRepository: createMockStreakRescueRepository(),
    userRepository,
    weeklyMissionRepository: createMockWeeklyMissionRepository(),
  }
}

describe("getGrammarPathActivityRewards", () => {
  describe("正常系", () => {
    it("活動で埋めたマスが 1 つなら、そのマスを返し、XP は getLearningActivityRewards のまま。マスを primary から読む", async () => {
      const repo = setup([buildCompletion("alpha.one", ACTIVITY_ID, ACTIVITY_AT, 1)])

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          levelUp: null,
          path: { completedTiles: [buildTile("alpha.one", "alpha.one の名前")] },
          streak: { current: 1, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] },
          weeklyMission: null,
          xp: { breakdown: SECTION_XP, earned: 11 },
        },
      })
      expect(repo.learningPathRepository.findCompletions).toHaveBeenCalledWith(USER.id, { fromPrimary: true })
      expect(repo.learningRecordRepository.findGrammarActivityFacts).toHaveBeenCalledWith(USER.id, SECTION_COMPLETION.clientActivityId, { fromPrimary: true })
    })

    it("活動のマスの前に同じ completed_at で続けて埋めたマスがあれば、ユニットとマスの順に両方を返す", async () => {
      const repo = setup([
        buildCompletion("alpha.one", null, ACTIVITY_AT, 1),
        buildCompletion("alpha.two", ACTIVITY_ID, ACTIVITY_AT, 2),
      ])

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles).toEqual([buildTile("alpha.one", "alpha.one の名前"), buildTile("alpha.two", "alpha.two の名前")])
    })

    it("活動のマスが無くても、活動の created_at に続けて埋めたマスを返す", async () => {
      const repo = setup([buildCompletion("alpha.one", null, ACTIVITY_AT, 1)])

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles).toEqual([buildTile("alpha.one", "alpha.one の名前")])
    })

    it("章末テストのマスでユニットが終わったら、そのマスに isUnitCompleted を付け、XP の内訳の最後に unit_completed を足す", async () => {
      const repo = setup([
        buildCompletion("alpha.one", 10, EARLIER, 1),
        buildCompletion("alpha.two", 11, EARLIER, 2),
        buildCompletion("alpha.test", 41, ACTIVITY_AT, 3),
      ])
      repo.learningRecordRepository.findGrammarActivityFacts.mockResolvedValue({
        activityId: 41,
        completedCorrectCount: null,
        kind: "test",
        sectionKey: "alpha.test",
        studyDate: TODAY,
        createdAt: ACTIVITY_AT,
      })
      repo.learningRecordRepository.findGrammarTestSubmissionFacts.mockResolvedValue({
        activityId: 41,
        correctCount: 3,
        isFirstSubmission: true,
        previousBestCorrectCount: null,
        studyDate: TODAY,
        createdAt: ACTIVITY_AT,
      })

      const result = await getGrammarPathActivityRewards({ activity: TEST_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          levelUp: null,
          path: { completedTiles: [buildTile("alpha.test", "章末テスト：alpha", { isUnitCompleted: true })] },
          streak: { current: 1, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] },
          weeklyMission: null,
          xp: {
            breakdown: [
              { amount: 10, count: 1, kind: "grammar_test_completed" },
              { amount: 6, count: 3, kind: "grammar_test_correct_answers" },
              UNIT_XP,
            ],
            earned: 36,
          },
        },
      })
    })

    it("1 つの活動でユニットの全部のマスを埋めたら、最後のマスだけ isUnitCompleted で、unit_completed は 1 つ", async () => {
      const repo = setup([
        buildCompletion("alpha.one", ACTIVITY_ID, ACTIVITY_AT, 1),
        buildCompletion("alpha.two", null, ACTIVITY_AT, 2),
        buildCompletion("alpha.test", null, ACTIVITY_AT, 3),
      ])

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value).toMatchObject({
        path: {
          completedTiles: [
            buildTile("alpha.one", "alpha.one の名前"),
            buildTile("alpha.two", "alpha.two の名前"),
            buildTile("alpha.test", "章末テスト：alpha", { isUnitCompleted: true }),
          ],
        },
        xp: { breakdown: [...SECTION_XP, UNIT_XP], earned: 31 },
      })
    })

    it("活動の前に後ろのマスが埋まっていたマス（取り残し）は wasStranded", async () => {
      const repo = setup([
        buildCompletion("alpha.two", 10, EARLIER, 1),
        buildCompletion("alpha.one", ACTIVITY_ID, ACTIVITY_AT, 2),
      ])

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles).toEqual([buildTile("alpha.one", "alpha.one の名前", { wasStranded: true })])
    })

    it("後の活動で後ろのマスが埋まっていても、この活動で現在地から埋めたマスは wasStranded にしない", async () => {
      const repo = setup([
        buildCompletion("alpha.one", ACTIVITY_ID, ACTIVITY_AT, 1),
        buildCompletion("alpha.two", 12, LATER, 2),
      ])

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles).toEqual([buildTile("alpha.one", "alpha.one の名前")])
    })

    it("飛ばした章の取り残しの章末テストのマスを先に埋めたときはユニットを終えず、後で最後の取り残しの節のマスを埋めたときにユニットを終える", async () => {
      const repo = setup([
        buildCompletion("beta.one", 10, EARLIER, 1),
        buildCompletion("alpha.two", 11, EARLIER, 2),
        buildCompletion("alpha.test", 41, EARLIER_ACTIVITY_AT, 3),
        buildCompletion("alpha.one", ACTIVITY_ID, ACTIVITY_AT, 4),
      ])
      // 下書きの章 beta も出し、alpha を飛ばして beta を進めた後の学習パスにする
      repo.grammarContentRepository.getCatalog.mockResolvedValue(filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: true }))
      repo.learningRecordRepository.findGrammarActivityFacts.mockResolvedValueOnce({
        activityId: 41,
        completedCorrectCount: null,
        kind: "test",
        sectionKey: "alpha.test",
        studyDate: TODAY,
        createdAt: EARLIER_ACTIVITY_AT,
      })
      repo.learningRecordRepository.findGrammarTestSubmissionFacts.mockResolvedValue({
        activityId: 41,
        correctCount: 3,
        isFirstSubmission: true,
        previousBestCorrectCount: null,
        studyDate: TODAY,
        createdAt: EARLIER_ACTIVITY_AT,
      })

      const testResult = await getGrammarPathActivityRewards({ activity: TEST_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })
      const sectionResult = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(testResult.ok && testResult.value).toMatchObject({
        path: { completedTiles: [buildTile("alpha.test", "章末テスト：alpha", { wasStranded: true })] },
        xp: { breakdown: [{ kind: "grammar_test_completed" }, { kind: "grammar_test_correct_answers" }] },
      })
      expect(sectionResult.ok && sectionResult.value).toMatchObject({
        path: { completedTiles: [buildTile("alpha.one", "alpha.one の名前", { isUnitCompleted: true, wasStranded: true })] },
        xp: { breakdown: [...SECTION_XP, UNIT_XP], earned: 31 },
      })
    })

    it("この節の完了で週のミッションを達成していれば、weeklyMission を getLearningActivityRewards のまま返す", async () => {
      const repo = setup([buildCompletion("alpha.one", ACTIVITY_ID, ACTIVITY_AT, 1)])
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({
        completedActivityKey: `grammar_section_completion:${SECTION_COMPLETION.clientActivityId}`,
        completedAt: ACTIVITY_AT,
        rescueEarned: true,
      }))

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.weeklyMission).toEqual({ rescueEarned: true })
    })

    it("ユニットの完了の XP を足して境目をまたいだら、上がった先のレベル（2 つ上がったら上の方）を返す", async () => {
      const completions = [
        buildCompletion("alpha.one", 10, EARLIER, 1),
        buildCompletion("alpha.two", 11, EARLIER, 2),
        buildCompletion("alpha.test", 41, ACTIVITY_AT, 3),
      ]
      const repo = setup(completions)
      repo.learningRecordRepository.findGrammarActivityFacts.mockResolvedValue({
        activityId: 41,
        completedCorrectCount: null,
        kind: "test",
        sectionKey: "alpha.test",
        studyDate: TODAY,
        createdAt: ACTIVITY_AT,
      })
      repo.learningRecordRepository.findGrammarTestSubmissionFacts.mockResolvedValue({
        activityId: 41,
        correctCount: 3,
        isFirstSubmission: true,
        previousBestCorrectCount: null,
        studyDate: TODAY,
        createdAt: ACTIVITY_AT,
      })
      repo.learningRecordRepository.countXpActivitiesUntil.mockResolvedValue({
        grammarSections: { completedCount: 2, firstCorrectCount: 4 },
        grammarTests: { completedCount: 1, gainedCorrectCount: 3 },
        readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
        readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
        vocabularyReviewCount: 0,
      })
      repo.learningRecordRepository.findPathCompletions.mockResolvedValue(completions)

      const result = await getGrammarPathActivityRewards({ activity: TEST_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      // 累計は節 18 + 章末テスト 16 + ユニット 20 = 54 XP（Lv 3）。この活動の XP（36）はユニットの完了を含むので、活動の前は 18 XP（Lv 1）で、2 つ上がる
      expect(result.ok && result.value).toMatchObject({ levelUp: 3, xp: { earned: 36 } })
      expect(repo.learningRecordRepository.countXpActivitiesUntil).toHaveBeenCalledWith(USER.id, ACTIVITY_AT, { fromPrimary: true })
    })
  })

  describe("異常系", () => {
    it("ほかの活動で埋めたマスと、ほかの時刻に活動なしで埋めたマスは返さない", async () => {
      const repo = setup([
        buildCompletion("alpha.one", null, EARLIER, 1),
        buildCompletion("alpha.two", 99, ACTIVITY_AT, 2),
      ])

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles).toEqual([])
    })

    it("今のユニットに無いキーのマスは返さず、ユニットの完了も付けない", async () => {
      const repo = setup([buildCompletion("removed.section", ACTIVITY_ID, ACTIVITY_AT, 1)])

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value).toMatchObject({ path: { completedTiles: [] }, xp: { breakdown: SECTION_XP, earned: 11 } })
    })

    it.each([
      ["ユーザーが削除されていれば UNAUTHORIZED（401）", (repo: ReturnType<typeof setup>) => repo.userRepository.findById.mockResolvedValue(null), 401],
      ["活動が見つからなければ NOT_FOUND（404）", (repo: ReturnType<typeof setup>) => repo.learningRecordRepository.findGrammarActivityFacts.mockResolvedValue(null), 404],
    ])("%s を返し、マスを読まない", async (_label, arrange, statusCode) => {
      const repo = setup([buildCompletion("alpha.one", ACTIVITY_ID, ACTIVITY_AT, 1)])
      arrange(repo)

      const result = await getGrammarPathActivityRewards({ activity: SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({ error: { statusCode }, ok: false })
      expect(repo.learningPathRepository.findCompletions).not.toHaveBeenCalled()
    })
  })
})
