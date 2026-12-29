import { getUserCalendar } from "../../../src/service/learning-record-service"

import {
  buildUserGoal,
  createMockLearningRecordRepository,
  createMockUserGoalRepository,
  createMockUserRepository,
  FIXED_NOW,
  USER,
} from "./fixtures"

/**
 * LearningRecordRepository・UserGoalRepository・UserRepository の mock を持つ repo を作る。ユーザーは居て、目標は無い
 */
const setup = () => {
  const learningRecordRepository = createMockLearningRecordRepository()
  const userGoalRepository = createMockUserGoalRepository()
  const userRepository = createMockUserRepository()
  userRepository.findById.mockResolvedValue(USER)
  return { learningRecordRepository, userGoalRepository, userRepository }
}

/**
 * Asia/Tokyo で 2026-10-12（月曜）の 00:30
 */
const MONDAY_NOW = new Date("2026-10-11T15:30:00.000Z")

describe("getUserCalendar", () => {
  describe("正常系", () => {
    it("期間を省略すると、今日が日曜なら今日までの 366 日（今日の 365 日前から）", async () => {
      const repo = setup()

      const result = await getUserCalendar({ userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toMatchObject({ from: "2025-10-11", to: "2026-10-11", today: "2026-10-11" })
        expect(result.value.days).toHaveLength(366)
      }
      expect(repo.learningRecordRepository.summarizeByDate).toHaveBeenCalledWith(USER.id, { from: "2025-10-11", to: "2026-10-11" })
    })

    it("期間を省略すると、今日が月曜なら今日までの 365 日（53 列目の月曜の 52 週前の月曜から）", async () => {
      const repo = setup()

      const result = await getUserCalendar({ userId: USER.id }, repo, { now: MONDAY_NOW })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value).toMatchObject({ from: "2025-10-13", to: "2026-10-12", today: "2026-10-12" })
        expect(result.value.days).toHaveLength(365)
      }
    })

    it("from〜to の全日を日付の昇順で返し、学習していない日は 0 で、学習秒数から色の段階を付ける。文法の節と章末テストの数はそのまま返す", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeByDate.mockResolvedValue([
        { attemptCount: 1, cardCount: 0, correctCount: 3, date: "2026-10-06", grammarSectionCount: 0, grammarTestCount: 0, questionCount: 4, rememberedCount: 0, studySeconds: 300 },
        { attemptCount: 2, cardCount: 12, correctCount: 5, date: "2026-10-08", grammarSectionCount: 2, grammarTestCount: 1, questionCount: 8, rememberedCount: 9, studySeconds: 1801 },
      ])

      const result = await getUserCalendar({ from: "2026-10-05", to: "2026-10-08", userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          days: [
            { attemptCount: 0, cardCount: 0, correctCount: 0, date: "2026-10-05", grammarSectionCount: 0, grammarTestCount: 0, isPlanned: false, level: 0, questionCount: 0, rememberedCount: 0, studySeconds: 0 },
            { attemptCount: 1, cardCount: 0, correctCount: 3, date: "2026-10-06", grammarSectionCount: 0, grammarTestCount: 0, isPlanned: false, level: 1, questionCount: 4, rememberedCount: 0, studySeconds: 300 },
            { attemptCount: 0, cardCount: 0, correctCount: 0, date: "2026-10-07", grammarSectionCount: 0, grammarTestCount: 0, isPlanned: false, level: 0, questionCount: 0, rememberedCount: 0, studySeconds: 0 },
            { attemptCount: 2, cardCount: 12, correctCount: 5, date: "2026-10-08", grammarSectionCount: 2, grammarTestCount: 1, isPlanned: false, level: 4, questionCount: 8, rememberedCount: 9, studySeconds: 1801 },
          ],
          from: "2026-10-05",
          to: "2026-10-08",
          today: "2026-10-11",
        },
      })
      expect(repo.learningRecordRepository.summarizeByDate).toHaveBeenCalledWith(USER.id, { from: "2026-10-05", to: "2026-10-08" })
    })

    it("単語帳だけで秒数が 0 の日（1 秒未満ずつ答えた）も、学習した日なので段階 1", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeByDate.mockResolvedValue([
        { attemptCount: 0, cardCount: 3, correctCount: 0, date: "2026-10-06", grammarSectionCount: 0, grammarTestCount: 0, questionCount: 0, rememberedCount: 2, studySeconds: 0 },
      ])

      const result = await getUserCalendar({ from: "2026-10-06", to: "2026-10-06", userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({ ok: true, value: { days: [{ cardCount: 3, date: "2026-10-06", isPlanned: false, level: 1, studySeconds: 0 }] } })
    })

    it("予定があれば、予定を最後に変えた週の月曜から先の予定の曜日（月・水・金）を isPlanned にする。目標を最後に保存した日には依らない", async () => {
      const repo = setup()
      /**
       * Asia/Tokyo では、予定を変えたのが 2026-10-07（水曜）、目標の文を保存したのが 2026-10-10（土曜）
       */
      repo.userGoalRepository.findByUserId.mockResolvedValue(
        buildUserGoal({ studyScheduleUpdatedAt: new Date("2026-10-07T03:00:00.000Z"), updatedAt: new Date("2026-10-10T03:00:00.000Z") }),
      )

      const result = await getUserCalendar({ from: "2026-09-28", to: "2026-10-11", userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value.days.filter((day) => day.isPlanned).map((day) => day.date)).toEqual(["2026-10-05", "2026-10-07", "2026-10-09"])
      }
      expect(repo.userGoalRepository.findByUserId).toHaveBeenCalledWith(USER.id)
    })

    it("予定を変えた日はユーザーのタイムゾーンで決める（UTC の日曜 15:30 は東京の月曜なので、その前の週は予定にしない）", async () => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studyScheduleUpdatedAt: new Date("2026-10-04T15:30:00.000Z") }))

      const result = await getUserCalendar({ from: "2026-09-28", to: "2026-10-05", userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.days.filter((day) => day.isPlanned).map((day) => day.date)).toEqual(["2026-10-05"])
    })

    it("目標に予定が無ければ、どの日も isPlanned は false", async () => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studySchedule: null }))

      const result = await getUserCalendar({ from: "2026-10-05", to: "2026-10-11", userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.days.some((day) => day.isPlanned)).toBe(false)
    })

    it("to が未来の日（月表示の月末）でもその日まで返す", async () => {
      const repo = setup()

      const result = await getUserCalendar({ from: "2026-10-01", to: "2026-10-31", userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value.days).toHaveLength(31)
        expect(result.value.days[30].date).toBe("2026-10-31")
      }
    })

    it.each([
      ["366 日（上限ちょうど）", "2025-10-11", "2026-10-11", 366],
      ["1 日（from と to が同じ日）", "2026-10-11", "2026-10-11", 1],
      ["うるう日を含む 366 日", "2028-01-01", "2028-12-31", 366],
    ])("期間が %s は ok", async (_label, from, to, dayCount) => {
      const repo = setup()

      const result = await getUserCalendar({ from, to, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value.days).toHaveLength(dayCount)
      }
    })
  })

  describe("異常系", () => {
    it.each([
      ["367 日（上限 + 1）", { from: "2025-10-10", to: "2026-10-11" }],
      ["from が to より後", { from: "2026-10-12", to: "2026-10-11" }],
      ["from だけ", { from: "2026-10-01" }],
      ["to だけ", { to: "2026-10-31" }],
    ])("%s は BAD_REQUEST（400）で、集計を読まない", async (_label, range) => {
      const repo = setup()

      const result = await getUserCalendar({ ...range, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(400)
        expect(result.error.type).toBe("BAD_REQUEST")
      }
      expect(repo.learningRecordRepository.summarizeByDate).not.toHaveBeenCalled()
    })

    it("ユーザーが存在しなければ UNAUTHORIZED（401）で、集計を読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getUserCalendar({ userId: 999 }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(401)
        expect(result.error.type).toBe("UNAUTHORIZED")
      }
      expect(repo.learningRecordRepository.summarizeByDate).not.toHaveBeenCalled()
    })
  })
})
