import { filterVisibleGrammarCatalog, STUDY_WEEKDAYS, type StudySchedule } from "@repo/domain"

import { recordWeeklyMission } from "../../../src/service/learning-activity-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildStreakRescue, createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import { buildWeeklyMission, createMockWeeklyMissionRepository } from "../../fixture/weekly-mission-repository-mock"
import { buildUserGoal } from "../goal-service/fixtures"
import { buildProgress, createMockGrammarProgressRepository, TX } from "../grammar-progress-service/fixtures"
import { createMockUserGoalRepository } from "../learning-record-service/fixtures"
import { buildUserSubscription, createMockUserSubscriptionRepository } from "../plan-service/fixtures"

import { createMockLearningRecordRepository, createMockUserRepository, USER } from "./fixtures"

/**
 * 2026-12-10 は木曜で、週は 2026-12-07（月）〜 2026-12-13（日）
 */
const TODAY = "2026-12-10"

const WEEK_START = "2026-12-07"

const NOW = new Date("2026-12-10T03:00:00.000Z")

const ACTIVITY = { attemptId: 301, kind: "reading_submission" } as const

const INPUT = { activity: ACTIVITY, now: NOW, today: TODAY, tx: TX, userId: USER.id }

const DEPS = { promoProUntil: null }

/**
 * 毎日 10 分（週 70 分で段 2。課題は読解 2 問・単語 20 枚・文法 2 つ）
 */
const EVERY_DAY_10_MINUTES: StudySchedule = { dailyMinutes: 10, weekdays: [...STUDY_WEEKDAYS] }

/**
 * 公開した章が Pro の章 alpha だけの目録（下書きの章は除く）
 */
const PRO_ALPHA_CATALOG = filterVisibleGrammarCatalog(buildGrammarCatalogFixture({ alphaRequiredPlan: "pro" }), { includeDrafts: false })

/**
 * 段 2 の課題に届いた今週の数
 */
const REACHED_COUNTS = { grammar: 2, reading: 2, vocabulary: 20 }

/**
 * 週のミッションの達成のイベントを作る。rescueEarned は救済が増えたか
 */
const buildCompletedEvent = (rescueEarned: boolean) => ({
  name: "weekly_mission_completed",
  properties: { rescue_earned: rescueEarned ? 1 : 0, week_start: WEEK_START },
  source: "api",
  userId: USER.id,
})

/**
 * recordWeeklyMission に渡す repo の mock を作る。ユーザーのロックを取れ、予定は schedule（null なら予定なし）で、今週の数は counts。
 * 文法の目録は fixture（公開した章 alpha の節 2 つと章末テスト）で、Free
 */
const setup = ({
  counts = { grammar: 0, reading: 0, vocabulary: 0 },
  schedule = EVERY_DAY_10_MINUTES,
}: { counts?: { grammar: number; reading: number; vocabulary: number }; schedule?: StudySchedule | null } = {}) => {
  const learningRecordRepository = createMockLearningRecordRepository()
  learningRecordRepository.countWeeklyMissionActivities.mockResolvedValue(counts)
  const userGoalRepository = createMockUserGoalRepository()
  userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studySchedule: schedule }))
  return {
    grammarContentRepository: createMockGrammarContentRepository(),
    grammarProgressRepository: createMockGrammarProgressRepository(),
    learningRecordRepository,
    streakRescueRepository: createMockStreakRescueRepository(),
    userGoalRepository,
    userRepository: createMockUserRepository(),
    userSubscriptionRepository: createMockUserSubscriptionRepository(),
    weeklyMissionRepository: createMockWeeklyMissionRepository(),
  }
}

describe("recordWeeklyMission", () => {
  describe("正常系", () => {
    it("最初に users の行をロックし、今週の行と今週の数をトランザクションの中で読む（先週の行は見ない）", async () => {
      const repo = setup()

      await recordWeeklyMission(INPUT, repo, DEPS)

      expect(repo.userRepository.lockUser).toHaveBeenCalledWith(USER.id, TX)
      expect(repo.weeklyMissionRepository.findByWeek).toHaveBeenCalledWith(USER.id, WEEK_START, { tx: TX })
      expect(repo.learningRecordRepository.countWeeklyMissionActivities).toHaveBeenCalledWith(USER.id, { from: WEEK_START, to: "2026-12-13" }, { tx: TX })
      expect(repo.userRepository.lockUser.mock.invocationCallOrder[0])
        .toBeLessThan(repo.weeklyMissionRepository.findByWeek.mock.invocationCallOrder[0])
    })

    it("今週の行が無ければ、その時の予定と文法の残りから課題の数を決めて行を作る（未達成ならイベントなし）", async () => {
      const repo = setup()

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [] })
      expect(repo.weeklyMissionRepository.insertIfAbsent).toHaveBeenCalledWith(
        { targets: { grammar: 2, reading: 2, vocabulary: 20 }, userId: USER.id, weekStart: WEEK_START },
        TX,
      )
      expect(repo.userGoalRepository.findByUserId).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(repo.grammarProgressRepository.findProgressList).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(repo.weeklyMissionRepository.markCompleted).not.toHaveBeenCalled()
    })

    it("文法の残り（終えていない節と章末テスト）に今週終えた数を足す（週の最初の活動で最後の節を終えたら、残り 0・今週 1 で文法の課題は 1）", async () => {
      const repo = setup({ counts: { grammar: 1, reading: 0, vocabulary: 0 } })
      repo.grammarProgressRepository.findProgressList.mockResolvedValue([
        buildProgress({ completedAt: NOW, completedStudyDate: TODAY, sectionKey: "alpha.one" }),
        buildProgress({ completedAt: NOW, completedStudyDate: "2026-11-30", sectionKey: "alpha.test" }),
        buildProgress({ completedAt: NOW, completedStudyDate: "2026-11-30", sectionKey: "alpha.two" }),
      ])

      await recordWeeklyMission(INPUT, repo, DEPS)

      expect(repo.weeklyMissionRepository.insertIfAbsent).toHaveBeenCalledWith(
        { targets: { grammar: 1, reading: 2, vocabulary: 20 }, userId: USER.id, weekStart: WEEK_START },
        TX,
      )
    })

    it("答えただけで完了していない節は、文法の残りに数える", async () => {
      const repo = setup()
      repo.grammarProgressRepository.findProgressList.mockResolvedValue([
        buildProgress({ completedAt: NOW, completedStudyDate: "2026-11-30", sectionKey: "alpha.one" }),
        buildProgress({ completedAt: NOW, completedStudyDate: "2026-11-30", sectionKey: "alpha.test" }),
        buildProgress({ sectionKey: "alpha.two" }),
      ])

      await recordWeeklyMission(INPUT, repo, DEPS)

      expect(repo.weeklyMissionRepository.insertIfAbsent).toHaveBeenCalledWith(
        { targets: { grammar: 1, reading: 2, vocabulary: 20 }, userId: USER.id, weekStart: WEEK_START },
        TX,
      )
    })

    it("Pro の購読があれば Pro の章を鍵にせず、文法の残りに数える", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(PRO_ALPHA_CATALOG)
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription())

      await recordWeeklyMission(INPUT, repo, DEPS)

      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(repo.weeklyMissionRepository.insertIfAbsent).toHaveBeenCalledWith(
        { targets: { grammar: 2, reading: 2, vocabulary: 20 }, userId: USER.id, weekStart: WEEK_START },
        TX,
      )
    })

    it("文法の章が今のプランで鍵なら、文法の課題は 0（課題なし）", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(PRO_ALPHA_CATALOG)

      await recordWeeklyMission(INPUT, repo, DEPS)

      expect(repo.weeklyMissionRepository.insertIfAbsent).toHaveBeenCalledWith(
        { targets: { grammar: 0, reading: 2, vocabulary: 20 }, userId: USER.id, weekStart: WEEK_START },
        TX,
      )
    })

    it("今週の行があれば、予定を変えていても行の課題の数で判定し、予定を読まない", async () => {
      const repo = setup({ counts: { grammar: 2, reading: 2, vocabulary: 20 }, schedule: { dailyMinutes: 30, weekdays: [...STUDY_WEEKDAYS] } })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission())

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [buildCompletedEvent(true)] })
      expect(repo.userGoalRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.insertIfAbsent).not.toHaveBeenCalled()
    })

    it("全部の課題に届いたら、活動の日に weekly_mission の救済を 1 つ増やし、活動のキーと時刻で達成を書いてイベントを返す", async () => {
      const repo = setup({ counts: { grammar: 3, reading: 2, vocabulary: 25 } })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({ id: 5 }))
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ usedOn: "2026-12-01" })])

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [buildCompletedEvent(true)] })
      expect(repo.streakRescueRepository.findByUserId).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(repo.streakRescueRepository.insertEarned).toHaveBeenCalledWith(USER.id, TODAY, "weekly_mission", TX)
      expect(repo.weeklyMissionRepository.markCompleted).toHaveBeenCalledWith(
        5,
        { completedActivityKey: "reading_submission:301", completedAt: NOW, rescueEarned: true },
        TX,
      )
    })

    it("最初の活動で全部に届いても（文法の課題 0）、行を作った同じ活動で達成する", async () => {
      const repo = setup({ counts: { grammar: 0, reading: 2, vocabulary: 20 } })
      repo.grammarProgressRepository.findProgressList.mockResolvedValue(
        ["alpha.one", "alpha.two", "alpha.test"].map((sectionKey) => buildProgress({ completedAt: NOW, completedStudyDate: "2026-11-30", sectionKey })),
      )

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [buildCompletedEvent(true)] })
      expect(repo.weeklyMissionRepository.insertIfAbsent).toHaveBeenCalledWith(
        { targets: { grammar: 0, reading: 2, vocabulary: 20 }, userId: USER.id, weekStart: WEEK_START },
        TX,
      )
      expect(repo.weeklyMissionRepository.markCompleted).toHaveBeenCalledWith(
        1,
        { completedActivityKey: "reading_submission:301", completedAt: NOW, rescueEarned: true },
        TX,
      )
    })

    it.each([
      ["単語帳の答え", { clientReviewId: "7f1c1f9e-3c1f-4b8a-9d55-0a4c1d2e3f40", kind: "vocabulary_review" } as const, "vocabulary_review:7f1c1f9e-3c1f-4b8a-9d55-0a4c1d2e3f40"],
      ["文法の節の完了", { clientActivityId: "0d6e0f3a-6c1c-4d5e-9f0e-7a3a9a1b2c3d", kind: "grammar_section_completion" } as const, "grammar_section_completion:0d6e0f3a-6c1c-4d5e-9f0e-7a3a9a1b2c3d"],
      ["章末テストの採点", { clientActivityId: "0d6e0f3a-6c1c-4d5e-9f0e-7a3a9a1b2c3d", kind: "grammar_test_submission" } as const, "grammar_test_submission:0d6e0f3a-6c1c-4d5e-9f0e-7a3a9a1b2c3d"],
    ])("%s で達成したら、その活動のキーで達成を書く", async (_label, activity, expectedKey) => {
      const repo = setup({ counts: REACHED_COUNTS })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission())

      await recordWeeklyMission({ ...INPUT, activity }, repo, DEPS)

      expect(repo.weeklyMissionRepository.markCompleted).toHaveBeenCalledWith(1, expect.objectContaining({ completedActivityKey: expectedKey }), TX)
    })
  })

  describe("異常系", () => {
    it("行の無い週に予定が無ければ、今週の数を数えず行も作らず、何も返さない", async () => {
      const repo = setup({ counts: REACHED_COUNTS, schedule: null })

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [] })
      expect(repo.learningRecordRepository.countWeeklyMissionActivities).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.insertIfAbsent).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
    })

    it("目標の行が無いユーザーも、今週の数を数えず行を作らない", async () => {
      const repo = setup({ counts: REACHED_COUNTS })
      repo.userGoalRepository.findByUserId.mockResolvedValue(null)

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [] })
      expect(repo.learningRecordRepository.countWeeklyMissionActivities).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.insertIfAbsent).not.toHaveBeenCalled()
    })

    it("1 つでも課題に届いていなければ達成しない（境界値：単語が 1 枚足りない）", async () => {
      const repo = setup({ counts: { grammar: 2, reading: 2, vocabulary: 19 } })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission())

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [] })
      expect(repo.streakRescueRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.markCompleted).not.toHaveBeenCalled()
    })

    it("達成した週の次の活動では、今週の数を数えず何もしない（同じ週に 2 回達成しない）", async () => {
      const repo = setup({ counts: REACHED_COUNTS })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({
        completedActivityKey: "vocabulary_review:x",
        completedAt: new Date("2026-12-09T03:00:00.000Z"),
        rescueEarned: true,
      }))

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [] })
      expect(repo.learningRecordRepository.countWeeklyMissionActivities).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.markCompleted).not.toHaveBeenCalled()
    })

    it("救済を上限の 2 つ持っていれば、達成を書いても救済は増やさない（rescue_earned は false）", async () => {
      const repo = setup({ counts: REACHED_COUNTS })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission())
      repo.streakRescueRepository.findByUserId.mockResolvedValue([
        buildStreakRescue({ id: 1, earnedOn: "2026-11-20" }),
        buildStreakRescue({ id: 2, earnedOn: "2026-11-27" }),
      ])

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [buildCompletedEvent(false)] })
      expect(repo.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.markCompleted).toHaveBeenCalledWith(
        1,
        { completedActivityKey: "reading_submission:301", completedAt: NOW, rescueEarned: false },
        TX,
      )
    })

    it("同じ日に 7 日ごとの救済が増えていると、一意に当たってミッションの救済は入らず、rescue_earned は false", async () => {
      const repo = setup({ counts: REACHED_COUNTS })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission())
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ earnedOn: TODAY })])
      repo.streakRescueRepository.insertEarned.mockResolvedValue(false)

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [buildCompletedEvent(false)] })
      expect(repo.streakRescueRepository.insertEarned).toHaveBeenCalledWith(USER.id, TODAY, "weekly_mission", TX)
      expect(repo.weeklyMissionRepository.markCompleted).toHaveBeenCalledWith(1, expect.objectContaining({ rescueEarned: false }), TX)
    })

    it("ロックでユーザーが見つからなければ（その間に削除された）何も読まず何もしない", async () => {
      const repo = setup({ counts: REACHED_COUNTS })
      repo.userRepository.lockUser.mockResolvedValue(false)

      const result = await recordWeeklyMission(INPUT, repo, DEPS)

      expect(result).toEqual({ events: [] })
      expect(repo.weeklyMissionRepository.findByWeek).not.toHaveBeenCalled()
    })

    it("救済の行の書き込みに失敗したら throw し、達成を書かない", async () => {
      const repo = setup({ counts: REACHED_COUNTS })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission())
      repo.streakRescueRepository.insertEarned.mockRejectedValue(new Error("db down"))

      await expect(recordWeeklyMission(INPUT, repo, DEPS)).rejects.toThrow("db down")
      expect(repo.weeklyMissionRepository.markCompleted).not.toHaveBeenCalled()
    })
  })
})
