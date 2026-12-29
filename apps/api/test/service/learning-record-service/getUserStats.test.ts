import { filterVisibleGrammarCatalog, STUDY_WEEKDAYS, type StudySchedule } from "@repo/domain"

import { getUserStats } from "../../../src/service/learning-record-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildStreakRescue, createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import { buildWeeklyMission, createMockWeeklyMissionRepository } from "../../fixture/weekly-mission-repository-mock"
import { buildProgress, createMockGrammarProgressRepository } from "../grammar-progress-service/fixtures"
import { createMockUserSubscriptionRepository } from "../plan-service/fixtures"

import {
  buildSubmittedAttempt,
  buildUserGoal,
  createMockLearningRecordRepository,
  createMockUserGoalRepository,
  createMockUserRepository,
  FIXED_NOW,
  USER,
} from "./fixtures"

/**
 * getUserStats に渡す repo の mock を作る。ユーザーは居る
 */
const setup = () => {
  const learningRecordRepository = createMockLearningRecordRepository()
  const userGoalRepository = createMockUserGoalRepository()
  const userRepository = createMockUserRepository()
  userRepository.findById.mockResolvedValue(USER)
  return {
    grammarContentRepository: createMockGrammarContentRepository(),
    grammarProgressRepository: createMockGrammarProgressRepository(),
    learningRecordRepository,
    streakRescueRepository: createMockStreakRescueRepository(),
    userGoalRepository,
    userRepository,
    userSubscriptionRepository: createMockUserSubscriptionRepository(),
    weeklyMissionRepository: createMockWeeklyMissionRepository(),
  }
}

/**
 * 2026-10-05（月）〜 2026-10-11（日）の週の日ごとの集計
 */
const buildWeekDay = (date: string, attemptCount: number, studySeconds: number, cardCount = 0) => ({
  attemptCount,
  cardCount,
  correctCount: attemptCount * 3,
  date,
  grammarSectionCount: 0,
  grammarTestCount: 0,
  questionCount: attemptCount * 4,
  rememberedCount: cardCount,
  studySeconds,
})

describe("getUserStats", () => {
  describe("正常系", () => {
    it("now = 2026-10-10T15:30:00Z・Asia/Tokyo のとき今日は 2026-10-11（日曜）で、週は 2026-10-05〜2026-10-11 で集計する", async () => {
      const repo = setup()

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value.today).toBe("2026-10-11")
      }
      expect(repo.learningRecordRepository.summarizeByDate).toHaveBeenCalledWith(USER.id, { from: "2026-10-05", to: "2026-10-11" })
      expect(repo.learningRecordRepository.findSubmittedAttempts).toHaveBeenCalledWith(USER.id, { limit: 5 })
      expect(repo.userGoalRepository.findByUserId).toHaveBeenCalledWith(USER.id)
    })

    it("同じ時刻でも UTC のユーザーは今日が 2026-10-10（土曜）", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone: "UTC" })

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.today).toBe("2026-10-10")
      expect(repo.learningRecordRepository.summarizeByDate).toHaveBeenCalledWith(USER.id, { from: "2026-10-05", to: "2026-10-11" })
    })

    it("集計から連続学習日数・直近 14 日・目標の進捗・今週の予定と実績・累計・種類別の正答率・最近の挑戦を組み立てる", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue([
        "2026-09-01",
        "2026-09-02",
        "2026-09-03",
        "2026-09-04",
        "2026-10-01",
        "2026-10-09",
        "2026-10-10",
        "2026-10-11",
      ])
      repo.learningRecordRepository.summarizeByDate.mockResolvedValue([
        buildWeekDay("2026-10-09", 1, 300),
        buildWeekDay("2026-10-10", 2, 600),
      ])
      repo.learningRecordRepository.summarizeTotals.mockResolvedValue({
        attemptCount: 63,
        correctCount: 197,
        passageCount: 48,
        questionCount: 252,
        studySeconds: 33_120,
      })
      repo.learningRecordRepository.summarizeNoAssistAccuracy.mockResolvedValue({ correctCount: 71, questionCount: 100 })
      repo.learningRecordRepository.summarizeAccuracyByQuestionType.mockResolvedValue([
        { correctCount: 43, questionCount: 50, type: "main_idea" },
        { correctCount: 31, questionCount: 50, type: "inference" },
      ])
      repo.learningRecordRepository.findSubmittedAttempts.mockResolvedValue([
        buildSubmittedAttempt({ id: 302, studyDate: "2026-10-11", submittedAt: new Date("2026-10-10T15:05:00.000Z"), wordLookupCount: 2 }),
        buildSubmittedAttempt({ id: 301 }),
      ])
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal())

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result).toEqual({
        ok: true,
        value: {
          goal: {
            daysLeft: 171,
            goalText: "英語の公式ドキュメントを辞書なしで読めるようになる",
            isWeeklyAchieved: false,
            targetDate: "2027-03-31",
            weeklyMetric: "minutes",
            weeklyProgress: 15,
            weeklyTarget: 90,
          },
          hasStudyRecord: true,
          noAssist: { accuracyPercent: 71, correctCount: 71, questionCount: 100 },
          recentAttempts: [
            {
              id: 302,
              correctCount: 3,
              elapsedSeconds: 312,
              isOvertime: false,
              passageId: 11,
              questionCount: 4,
              studyDate: "2026-10-11",
              submittedAt: new Date("2026-10-10T15:05:00.000Z"),
              submittedTime: "00:05",
              title: "Synchronizing with Effects",
              usedAssist: true,
            },
            {
              id: 301,
              correctCount: 3,
              elapsedSeconds: 312,
              isOvertime: false,
              passageId: 11,
              questionCount: 4,
              studyDate: "2026-10-10",
              submittedAt: new Date("2026-10-09T23:14:00.000Z"),
              submittedTime: "08:14",
              title: "Synchronizing with Effects",
              usedAssist: false,
            },
          ],
          streak: {
            current: 3,
            longest: 4,
            milestones: [
              { days: 7, isAchieved: false, remainingDays: 4 },
              { days: 30, isAchieved: false, remainingDays: 27 },
              { days: 100, isAchieved: false, remainingDays: 97 },
              { days: 365, isAchieved: false, remainingDays: 362 },
            ],
            recentDays: [
              { date: "2026-09-28", hasStudied: false, isRescued: false },
              { date: "2026-09-29", hasStudied: false, isRescued: false },
              { date: "2026-09-30", hasStudied: false, isRescued: false },
              { date: "2026-10-01", hasStudied: true, isRescued: false },
              { date: "2026-10-02", hasStudied: false, isRescued: false },
              { date: "2026-10-03", hasStudied: false, isRescued: false },
              { date: "2026-10-04", hasStudied: false, isRescued: false },
              { date: "2026-10-05", hasStudied: false, isRescued: false },
              { date: "2026-10-06", hasStudied: false, isRescued: false },
              { date: "2026-10-07", hasStudied: false, isRescued: false },
              { date: "2026-10-08", hasStudied: false, isRescued: false },
              { date: "2026-10-09", hasStudied: true, isRescued: false },
              { date: "2026-10-10", hasStudied: true, isRescued: false },
              { date: "2026-10-11", hasStudied: true, isRescued: false },
            ],
            rescueEarnIntervalDays: 7,
            rescuesAvailable: 0,
            rescuesMax: 2,
          },
          today: "2026-10-11",
          totals: {
            accuracyPercent: 78,
            attemptCount: 63,
            correctCount: 197,
            passageCount: 48,
            questionCount: 252,
            studySeconds: 33_120,
          },
          typeAccuracy: [
            { accuracyPercent: 86, correctCount: 43, questionCount: 50, type: "main_idea" },
            { accuracyPercent: null, correctCount: 0, questionCount: 0, type: "detail" },
            { accuracyPercent: null, correctCount: 0, questionCount: 0, type: "vocabulary" },
            { accuracyPercent: 62, correctCount: 31, questionCount: 50, type: "inference" },
            { accuracyPercent: null, correctCount: 0, questionCount: 0, type: "purpose" },
          ],
          weakestQuestionType: "inference",
          /**
           * 今週の行は無いので、今の予定（週 90 分で段 2）から課題を出す。文法は残りが 3 つ（節 2 つと章末テスト）なので段の数
           */
          weeklyMission: {
            isCompleted: false,
            isReached: false,
            missions: [
              { kind: "reading", progress: 0, target: 2 },
              { kind: "vocabulary", progress: 0, target: 20 },
              { kind: "grammar", progress: 0, target: 2 },
            ],
            rescueEarned: false,
          },
          /**
           * 予定は月・水・金に 30 分ずつ。土曜は予定していない日に学んだ日
           */
          weeklyPlan: {
            dailyMinutes: 30,
            days: [
              { date: "2026-10-05", hasStudied: false, isPlanned: true, isReached: false, studyMinutes: 0 },
              { date: "2026-10-06", hasStudied: false, isPlanned: false, isReached: false, studyMinutes: 0 },
              { date: "2026-10-07", hasStudied: false, isPlanned: true, isReached: false, studyMinutes: 0 },
              { date: "2026-10-08", hasStudied: false, isPlanned: false, isReached: false, studyMinutes: 0 },
              { date: "2026-10-09", hasStudied: true, isPlanned: true, isReached: false, studyMinutes: 5 },
              { date: "2026-10-10", hasStudied: true, isPlanned: false, isReached: false, studyMinutes: 10 },
              { date: "2026-10-11", hasStudied: false, isPlanned: false, isReached: false, studyMinutes: 0 },
            ],
          },
          xp: { levelProgress: { level: 1, progressXp: 0, remainingXp: 20 }, thisWeek: 0, total: 0 },
        },
      })
    })

    it("学習した日が無ければ学習したことが無く、累計 0・正答率 null・一番苦手な種類 null・連続日数 0・目標と今週の予定 null", async () => {
      const repo = setup()

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toMatchObject({
          goal: null,
          hasStudyRecord: false,
          noAssist: { accuracyPercent: null, correctCount: 0, questionCount: 0 },
          recentAttempts: [],
          streak: { current: 0, longest: 0, rescueEarnIntervalDays: 7, rescuesAvailable: 0, rescuesMax: 2 },
          totals: { accuracyPercent: null, attemptCount: 0, correctCount: 0, passageCount: 0, questionCount: 0, studySeconds: 0 },
          weakestQuestionType: null,
          weeklyMission: null,
          weeklyPlan: null,
          xp: { levelProgress: { level: 1, progressXp: 0, remainingXp: 20 }, thisWeek: 0, total: 0 },
        })
        expect(result.value.streak.recentDays).toHaveLength(14)
        expect(result.value.streak.recentDays.every((day) => !day.hasStudied)).toBe(true)
        expect(result.value.typeAccuracy.every((accuracy) => accuracy.accuracyPercent === null)).toBe(true)
      }
    })

    it("挑戦が 0 件でも、単語帳・文法で学習した日があれば学習したことがある", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-11"])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value).toMatchObject({ hasStudyRecord: true, totals: { attemptCount: 0 } })
    })

    it.each([
      ["目標値ちょうど（3600 秒 = 60 分）は達成", [buildWeekDay("2026-10-05", 1, 1800), buildWeekDay("2026-10-11", 1, 1800)], 60, true],
      ["目標値の 1 秒前（3599 秒 = 59 分の切り捨て）は未達成", [buildWeekDay("2026-10-05", 1, 1800), buildWeekDay("2026-10-11", 1, 1799)], 59, false],
      ["目標値を超えても達成", [buildWeekDay("2026-10-06", 3, 5000)], 83, true],
      ["1 分未満（30 秒）は切り捨てて 0 分で未達成", [buildWeekDay("2026-10-11", 1, 30)], 0, false],
    ])("週の目標は予定の曜日の数 × 1 日の分数（4 日 × 15 分 = 60 分）。進捗は今週の秒の合計 ÷ 60 の切り捨て、達成は秒の合計が目標値 × 60 以上: %s", async (_label, weekDays, progress, achieved) => {
      const repo = setup()
      repo.learningRecordRepository.summarizeByDate.mockResolvedValue(weekDays)
      repo.userGoalRepository.findByUserId.mockResolvedValue(
        buildUserGoal({ studySchedule: { dailyMinutes: 15, weekdays: ["mon", "tue", "wed", "thu"] } }),
      )

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.goal).toMatchObject({
        isWeeklyAchieved: achieved,
        weeklyMetric: "minutes",
        weeklyProgress: progress,
        weeklyTarget: 60,
      })
    })

    it("XP の累計と今週の XP を、全期間と今週（月曜〜日曜）の活動の数（読解・単語帳・文法の節・章末テスト）から求める", async () => {
      const repo = setup()
      repo.learningRecordRepository.countXpActivities.mockImplementation(async (_userId, range) => range
        ? {
          grammarSections: { completedCount: 1, firstCorrectCount: 2 },
          grammarTests: { completedCount: 0, gainedCorrectCount: 1 },
          readingFirstSubmissions: { correctCount: 3, submissionCount: 1 },
          readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
          vocabularyReviewCount: 4,
        }
        : {
          grammarSections: { completedCount: 2, firstCorrectCount: 5 },
          grammarTests: { completedCount: 1, gainedCorrectCount: 8 },
          readingFirstSubmissions: { correctCount: 9, submissionCount: 3 },
          readingRepeatSubmissions: { correctCount: 2, submissionCount: 1 },
          vocabularyReviewCount: 20,
        })

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.xp).toEqual({
        levelProgress: { level: 4, progressXp: 50, remainingXp: 10 },
        thisWeek: 10 + 15 + 4 + 5 + 4 + 2,
        total: 30 + 45 + 5 + 4 + 20 + 10 + 10 + 10 + 16,
      })
      expect(repo.learningRecordRepository.countXpActivities).toHaveBeenCalledWith(USER.id)
      expect(repo.learningRecordRepository.countXpActivities).toHaveBeenCalledWith(USER.id, { from: "2026-10-05", to: "2026-10-11" })
    })

    it.each([
      ["今週の月曜 00:00（Asia/Tokyo）に終わったユニットは今週にも数える", "2026-10-04T15:00:00.000Z", 20],
      ["先週の日曜 23:59:59.999（Asia/Tokyo）に終わったユニットは累計だけに数える", "2026-10-04T14:59:59.999Z", 0],
    ])("カタログから組んだ文法のユニットを終えたら XP に 20 を足す（週の境目）: %s", async (_label, lastCompletedAt, thisWeek) => {
      const repo = setup()
      repo.learningRecordRepository.findPathCompletions.mockResolvedValue([
        { completedAt: new Date("2026-10-01T03:00:00.000Z"), tileKey: "alpha.one" },
        { completedAt: new Date("2026-10-02T03:00:00.000Z"), tileKey: "alpha.two" },
        { completedAt: new Date(lastCompletedAt), tileKey: "alpha.test" },
      ])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.xp).toEqual({ levelProgress: { level: 2, progressXp: 0, remainingXp: 30 }, thisWeek, total: 20 })
      expect(repo.learningRecordRepository.findPathCompletions).toHaveBeenCalledWith(USER.id)
      expect(repo.grammarContentRepository.getCatalog).toHaveBeenCalledTimes(1)
    })

    it("単語帳だけの日（挑戦 0・カード 12 枚）の秒も週の進捗に含める", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeByDate.mockResolvedValue([buildWeekDay("2026-10-06", 1, 600), buildWeekDay("2026-10-07", 0, 180, 12)])
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal())

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.goal).toMatchObject({ weeklyProgress: 13 })
    })

    it("予定のある日に 1 日の分数（30 分 = 1800 秒）に届いたかを秒で判定する", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeByDate.mockResolvedValue([buildWeekDay("2026-10-05", 1, 1800), buildWeekDay("2026-10-07", 1, 1799)])
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal())

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weeklyPlan?.days.slice(0, 3)).toEqual([
        { date: "2026-10-05", hasStudied: true, isPlanned: true, isReached: true, studyMinutes: 30 },
        { date: "2026-10-06", hasStudied: false, isPlanned: false, isReached: false, studyMinutes: 0 },
        { date: "2026-10-07", hasStudied: true, isPlanned: true, isReached: false, studyMinutes: 29 },
      ])
    })

    it("予定が無ければ週の目標と進捗は null で未達成、今週の予定も null。目標日が無ければ残り日数は null", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeByDate.mockResolvedValue([buildWeekDay("2026-10-06", 3, 900)])
      repo.userGoalRepository.findByUserId.mockResolvedValue(
        buildUserGoal({ goalText: "続ける", studySchedule: null, targetDate: null }),
      )

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.goal).toEqual({
        daysLeft: null,
        goalText: "続ける",
        isWeeklyAchieved: false,
        targetDate: null,
        weeklyMetric: null,
        weeklyProgress: null,
        weeklyTarget: null,
      })
      expect(result.ok && result.value.weeklyPlan).toBeNull()
    })

    it.each([
      ["今日なら 0", "2026-10-11", 0],
      ["明日なら 1", "2026-10-12", 1],
      ["過ぎていれば負", "2026-10-01", -10],
    ])("残り日数は目標日 − 今日: %s", async (_label, targetDate, daysLeft) => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ targetDate }))

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.goal?.daysLeft).toBe(daysLeft)
    })

    it("一番苦手な種類は丸める前の比で比べる（丸めると同じ 67% でも 2/3 < 0.67）", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeAccuracyByQuestionType.mockResolvedValue([
        { correctCount: 67, questionCount: 100, type: "main_idea" },
        { correctCount: 2, questionCount: 3, type: "purpose" },
      ])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value.typeAccuracy.map((accuracy) => accuracy.accuracyPercent)).toEqual([67, null, null, null, 67])
        expect(result.value.weakestQuestionType).toBe("purpose")
      }
    })

    it("一番低い比の種類が複数あれば（他に高い種類があるとき）、QUESTION_TYPES の順で先の種類を一番苦手とする", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeAccuracyByQuestionType.mockResolvedValue([
        { correctCount: 1, questionCount: 2, type: "purpose" },
        { correctCount: 2, questionCount: 4, type: "vocabulary" },
        { correctCount: 3, questionCount: 3, type: "detail" },
      ])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weakestQuestionType).toBe("vocabulary")
    })

    it.each([
      [
        "設問のある種類がすべて 100%（初めての 1 問を全問正解）",
        [
          { correctCount: 2, questionCount: 2, type: "main_idea" },
          { correctCount: 1, questionCount: 1, type: "detail" },
          { correctCount: 1, questionCount: 1, type: "inference" },
        ],
      ],
      ["設問のある種類が 1 つだけ", [{ correctCount: 1, questionCount: 4, type: "main_idea" }]],
      [
        "設問のある種類がすべて同率（100% 未満）",
        [
          { correctCount: 1, questionCount: 2, type: "main_idea" },
          { correctCount: 2, questionCount: 4, type: "vocabulary" },
          { correctCount: 3, questionCount: 6, type: "purpose" },
        ],
      ],
    ] as const)("他の種類より低いと言えないので一番苦手な種類は null: %s", async (_label, counts) => {
      const repo = setup()
      repo.learningRecordRepository.summarizeAccuracyByQuestionType.mockResolvedValue([...counts])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weakestQuestionType).toBeNull()
    })
  })

  describe("異常系", () => {
    it("ユニットのマスが 1 つでも埋まっていなければ（今のユニットに無いキーの完了があっても）XP を足さない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findPathCompletions.mockResolvedValue([
        { completedAt: new Date("2026-10-06T03:00:00.000Z"), tileKey: "alpha.one" },
        { completedAt: new Date("2026-10-06T04:00:00.000Z"), tileKey: "alpha.two" },
        { completedAt: new Date("2026-10-07T03:00:00.000Z"), tileKey: "removed.test" },
      ])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.xp).toEqual({ levelProgress: { level: 1, progressXp: 0, remainingXp: 20 }, thisWeek: 0, total: 0 })
    })

    it("見える章が無ければ（本番で全部の章が下書き）、マスの記録があってもユニットの完了の XP を足さない", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue({ parts: [] })
      repo.learningRecordRepository.findPathCompletions.mockResolvedValue([
        { completedAt: new Date("2026-10-06T03:00:00.000Z"), tileKey: "alpha.one" },
        { completedAt: new Date("2026-10-06T04:00:00.000Z"), tileKey: "alpha.two" },
        { completedAt: new Date("2026-10-07T03:00:00.000Z"), tileKey: "alpha.test" },
      ])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.xp).toEqual({ levelProgress: { level: 1, progressXp: 0, remainingXp: 20 }, thisWeek: 0, total: 0 })
    })

    it("ユーザーが存在しなければ UNAUTHORIZED（401）で、集計を読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getUserStats(999, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(401)
        expect(result.error.type).toBe("UNAUTHORIZED")
      }
      expect(repo.learningRecordRepository.findStudyDates).not.toHaveBeenCalled()
      expect(repo.userGoalRepository.findByUserId).not.toHaveBeenCalled()
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeTotals.mockRejectedValue(new Error("Database connection failed"))

      await expect(getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })).rejects.toThrow()
    })
  })
})

/**
 * FIXED_NOW の今日は、Asia/Tokyo で 2026-10-11、UTC で 2026-10-10
 */
describe("getUserStats（連続日数の救済）", () => {
  /**
   * 直近の日の並びから date の日を返す。無ければ undefined
   */
  const findRecentDay = (days: { date: string; hasStudied: boolean; isRescued: boolean }[], date: string) =>
    days.find((day) => day.date === date)

  describe("正常系", () => {
    it("昨日を休み救済が 1 つあれば、昨日を見込みの救済の日にして連続を切らず、使える数から引く（救済の行は読むだけ）", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-07", "2026-10-08", "2026-10-09"])
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ earnedOn: "2026-10-01" })])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.streak).toMatchObject({ current: 3, longest: 3, rescuesAvailable: 0, rescuesMax: 2 })
      expect(result.value.streak.milestones[0]).toEqual({ days: 7, isAchieved: false, remainingDays: 4 })
      expect(findRecentDay(result.value.streak.recentDays, "2026-10-10")).toEqual({ date: "2026-10-10", hasStudied: false, isRescued: true })
      expect(findRecentDay(result.value.streak.recentDays, "2026-10-11")).toEqual({ date: "2026-10-11", hasStudied: false, isRescued: false })
      expect(repo.streakRescueRepository.findByUserId).toHaveBeenCalledWith(USER.id)
      expect(repo.streakRescueRepository.markUsed).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
    })

    it("取った節目は最長の連続日数から決め、連続が切れても取ったまま。まだの節目の残りは今の連続日数から数える", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue([
        "2026-10-01", "2026-10-02", "2026-10-03", "2026-10-04", "2026-10-05", "2026-10-06", "2026-10-07", "2026-10-10", "2026-10-11",
      ])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.streak).toMatchObject({ current: 2, longest: 7 })
      expect(result.value.streak.milestones).toEqual([
        { days: 7, isAchieved: true, remainingDays: 0 },
        { days: 30, isAchieved: false, remainingDays: 28 },
        { days: 100, isAchieved: false, remainingDays: 98 },
        { days: 365, isAchieved: false, remainingDays: 363 },
      ])
    })

    it("使った救済の日は isRescued、学んだ日は isRescued にしない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-07", "2026-10-09", "2026-10-10", "2026-10-11"])
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ earnedOn: "2026-10-01", usedOn: "2026-10-08" })])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.streak).toMatchObject({ current: 4, longest: 4, rescuesAvailable: 0, rescuesMax: 2 })
      expect(result.value.streak.recentDays.filter((day) => day.isRescued).map((day) => day.date)).toEqual(["2026-10-08"])
    })

    it("今日はユーザーのタイムゾーンで決まる：同じ記録でも、東京では昨日が救済の日、UTC では昨日を学んでいて救済を使わない", async () => {
      const studyDates = ["2026-10-07", "2026-10-08", "2026-10-09"]
      const rescues = [buildStreakRescue({ earnedOn: "2026-10-01" })]
      const tokyo = setup()
      tokyo.learningRecordRepository.findStudyDates.mockResolvedValue(studyDates)
      tokyo.streakRescueRepository.findByUserId.mockResolvedValue(rescues)
      const utc = setup()
      utc.userRepository.findById.mockResolvedValue({ ...USER, timezone: "UTC" })
      utc.learningRecordRepository.findStudyDates.mockResolvedValue(studyDates)
      utc.streakRescueRepository.findByUserId.mockResolvedValue(rescues)

      const tokyoResult = await getUserStats(USER.id, tokyo, { now: FIXED_NOW, promoProUntil: null })
      const utcResult = await getUserStats(USER.id, utc, { now: FIXED_NOW, promoProUntil: null })

      expect(tokyoResult.ok && utcResult.ok).toBe(true)
      if (!tokyoResult.ok || !utcResult.ok) return
      expect(tokyoResult.value.today).toBe("2026-10-11")
      expect(tokyoResult.value.streak).toMatchObject({ current: 3, rescuesAvailable: 0 })
      expect(tokyoResult.value.streak.recentDays.filter((day) => day.isRescued).map((day) => day.date)).toEqual(["2026-10-10"])
      expect(utcResult.value.today).toBe("2026-10-10")
      expect(utcResult.value.streak).toMatchObject({ current: 3, rescuesAvailable: 1 })
      expect(utcResult.value.streak.recentDays.some((day) => day.isRescued)).toBe(false)
    })
  })

  describe("異常系", () => {
    it("2 日休み・救済が 1 つなら連続は 0 で、どの日も isRescued にせず、使える数は減らない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-07", "2026-10-08"])
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ earnedOn: "2026-10-01" })])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.streak).toMatchObject({ current: 0, longest: 2, rescuesAvailable: 1, rescuesMax: 2 })
      expect(result.value.streak.recentDays.some((day) => day.isRescued)).toBe(false)
    })

    it("今日増えた救済は昨日の空きに使わない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-09", "2026-10-11"])
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ earnedOn: "2026-10-11" })])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.streak).toMatchObject({ current: 1, rescuesAvailable: 1 })
      expect(result.value.streak.recentDays.some((day) => day.isRescued)).toBe(false)
    })
  })
})

/**
 * FIXED_NOW の今日は Asia/Tokyo で 2026-10-11（日曜）で、週は 2026-10-05（月）〜 2026-10-11
 */
describe("getUserStats（週のミッション）", () => {
  const WEEK_START = "2026-10-05"

  /**
   * 毎日 10 分（週 70 分で段 2。課題は読解 2 問・単語 20 枚・文法 2 つ）
   */
  const EVERY_DAY_10_MINUTES: StudySchedule = { dailyMinutes: 10, weekdays: [...STUDY_WEEKDAYS] }

  describe("正常系", () => {
    it("今週の行が無ければ、今の予定と文法の残りから課題を出し、進みは今週の数（課題の数で止める）。行は作らない", async () => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studySchedule: EVERY_DAY_10_MINUTES }))
      repo.learningRecordRepository.countWeeklyMissionActivities.mockResolvedValue({ grammar: 1, reading: 1, vocabulary: 25 })

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weeklyMission).toEqual({
        isCompleted: false,
        isReached: false,
        missions: [
          { kind: "reading", progress: 1, target: 2 },
          { kind: "vocabulary", progress: 20, target: 20 },
          { kind: "grammar", progress: 1, target: 2 },
        ],
        rescueEarned: false,
      })
      expect(repo.weeklyMissionRepository.findByWeek).toHaveBeenCalledWith(USER.id, WEEK_START)
      expect(repo.learningRecordRepository.countWeeklyMissionActivities).toHaveBeenCalledWith(USER.id, { from: WEEK_START, to: "2026-10-11" })
      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id)
      expect(repo.weeklyMissionRepository.insertIfAbsent).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.markCompleted).not.toHaveBeenCalled()
    })

    it("今週の行が無い週に全部の課題に届いていれば、isCompleted は false のまま isReached を true で返す", async () => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studySchedule: EVERY_DAY_10_MINUTES }))
      repo.learningRecordRepository.countWeeklyMissionActivities.mockResolvedValue({ grammar: 2, reading: 3, vocabulary: 20 })

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weeklyMission).toEqual({
        isCompleted: false,
        isReached: true,
        missions: [
          { kind: "reading", progress: 2, target: 2 },
          { kind: "vocabulary", progress: 20, target: 20 },
          { kind: "grammar", progress: 2, target: 2 },
        ],
        rescueEarned: false,
      })
      expect(repo.weeklyMissionRepository.markCompleted).not.toHaveBeenCalled()
    })

    it("今週の行があれば、予定を毎日 30 分（段 4）に変えていても行の課題の数で返し、予定・文法の残りから決め直さない", async () => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studySchedule: { dailyMinutes: 30, weekdays: [...STUDY_WEEKDAYS] } }))
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({ targets: { grammar: 1, reading: 1, vocabulary: 10 }, weekStart: WEEK_START }))
      repo.learningRecordRepository.countWeeklyMissionActivities.mockResolvedValue({ grammar: 0, reading: 1, vocabulary: 5 })

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weeklyMission).toEqual({
        isCompleted: false,
        isReached: false,
        missions: [
          { kind: "reading", progress: 1, target: 1 },
          { kind: "vocabulary", progress: 5, target: 10 },
          { kind: "grammar", progress: 0, target: 1 },
        ],
        rescueEarned: false,
      })
      expect(repo.grammarProgressRepository.findProgressList).not.toHaveBeenCalled()
    })

    it("達成した週は isCompleted と、達成で救済が増えたかを返す（予定を消していても今週の行で返す）", async () => {
      const repo = setup()
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({
        completedActivityKey: "reading_submission:301",
        completedAt: new Date("2026-10-09T03:00:00.000Z"),
        rescueEarned: true,
        targets: { grammar: 0, reading: 1, vocabulary: 10 },
        weekStart: WEEK_START,
      }))
      repo.learningRecordRepository.countWeeklyMissionActivities.mockResolvedValue({ grammar: 0, reading: 1, vocabulary: 10 })

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weeklyMission).toEqual({
        isCompleted: true,
        isReached: true,
        missions: [
          { kind: "reading", progress: 1, target: 1 },
          { kind: "vocabulary", progress: 10, target: 10 },
        ],
        rescueEarned: true,
      })
    })

    it("文法の残りが無く今週も終えていなければ、文法の課題を入れない", async () => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studySchedule: EVERY_DAY_10_MINUTES }))
      repo.grammarProgressRepository.findProgressList.mockResolvedValue([
        buildProgress({ completedAt: FIXED_NOW, completedStudyDate: "2026-09-30", sectionKey: "alpha.one" }),
        buildProgress({ completedAt: FIXED_NOW, completedStudyDate: "2026-09-30", sectionKey: "alpha.test" }),
        buildProgress({ completedAt: FIXED_NOW, completedStudyDate: "2026-09-30", sectionKey: "alpha.two" }),
      ])

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weeklyMission?.missions.map((mission) => mission.kind)).toEqual(["reading", "vocabulary"])
    })

    it.each([
      ["全員 Pro の期間なら、Free でも Pro の章を文法の残りに数える", new Date("2026-12-31T00:00:00.000Z"), ["reading", "vocabulary", "grammar"]],
      ["全員 Pro の期間でなければ、Free では Pro の章を数えない", null, ["reading", "vocabulary"]],
    ])("%s", async (_label, promoProUntil, kinds) => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studySchedule: EVERY_DAY_10_MINUTES }))
      repo.grammarContentRepository.getCatalog.mockResolvedValue(
        filterVisibleGrammarCatalog(buildGrammarCatalogFixture({ alphaRequiredPlan: "pro" }), { includeDrafts: false }),
      )

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil })

      expect(result.ok && result.value.weeklyMission?.missions.map((mission) => mission.kind)).toEqual(kinds)
    })
  })

  describe("異常系", () => {
    it.each([
      ["目標の行が無い", null],
      ["目標はあるが予定が無い", buildUserGoal({ studySchedule: null })],
    ])("今週の行が無く、%s なら null で、今週の数を数えない", async (_label, goal) => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(goal)

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value.weeklyMission).toBeNull()
      expect(repo.learningRecordRepository.countWeeklyMissionActivities).not.toHaveBeenCalled()
    })
  })
})
