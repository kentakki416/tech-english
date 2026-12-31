import { addDaysToDate } from "@repo/domain"

import { recordStreakRescue } from "../../../src/service/learning-activity-service"
import { buildStreakRescue, createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import { TX } from "../grammar-progress-service/fixtures"

import { createMockLearningRecordRepository, createMockUserRepository, USER } from "./fixtures"

const TODAY = "2026-12-10"

const INPUT = { today: TODAY, tx: TX, userId: USER.id }

/**
 * テストのユーザーが rescuedDate の日に救済を使ったときに送る streak_rescue_used のイベントを作る
 */
const buildUsedEvent = (rescuedDate: string) => ({ name: "streak_rescue_used", properties: { rescued_date: rescuedDate }, source: "api", userId: USER.id })

/**
 * テストのユーザーが救済を得たときに送る streak_rescue_earned のイベントを作る。streak は救済を使った後のその日の連続日数
 */
const buildEarnedEvent = (streak: number) => ({ name: "streak_rescue_earned", properties: { streak }, source: "api", userId: USER.id })

/**
 * from から to までの毎日（両端を含む）の日付を並べて返す
 */
const listDates = (from: string, to: string): string[] => {
  const dates: string[] = []
  for (let date = from; date <= to; date = addDaysToDate(date, 1)) dates.push(date)
  return dates
}

/**
 * 学習した日と救済の行を返し、ユーザーのロックを取れる repo の mock を作る
 */
const setup = ({ rescues = [], studyDates }: { rescues?: ReturnType<typeof buildStreakRescue>[]; studyDates: string[] }) => {
  const learningRecordRepository = createMockLearningRecordRepository()
  learningRecordRepository.findStudyDates.mockResolvedValue(studyDates)
  const streakRescueRepository = createMockStreakRescueRepository()
  streakRescueRepository.findByUserId.mockResolvedValue(rescues)
  const userRepository = createMockUserRepository()
  userRepository.lockUser.mockResolvedValue(true)
  return { learningRecordRepository, streakRescueRepository, userRepository }
}

describe("recordStreakRescue", () => {
  describe("正常系", () => {
    it("最初に users の行をロックし、学習した日と救済の行をトランザクションの中で読む", async () => {
      const repo = setup({ studyDates: [TODAY] })

      await recordStreakRescue(INPUT, repo)

      expect(repo.userRepository.lockUser).toHaveBeenCalledWith(USER.id, TX)
      expect(repo.learningRecordRepository.findStudyDates).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(repo.streakRescueRepository.findByUserId).toHaveBeenCalledWith(USER.id, { tx: TX })
      const lockOrder = repo.userRepository.lockUser.mock.invocationCallOrder[0]
      expect(lockOrder).toBeLessThan(repo.learningRecordRepository.findStudyDates.mock.invocationCallOrder[0])
      expect(lockOrder).toBeLessThan(repo.streakRescueRepository.findByUserId.mock.invocationCallOrder[0])
    })

    it("昨日を休み、救済が 1 つあれば昨日に使う", async () => {
      const repo = setup({ rescues: [buildStreakRescue({ id: 3 })], studyDates: ["2026-12-07", "2026-12-08", TODAY] })

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: false, events: [buildUsedEvent("2026-12-09")], usedDates: ["2026-12-09"] })
      expect(repo.streakRescueRepository.markUsed).toHaveBeenCalledWith([{ id: 3, usedOn: "2026-12-09" }], TX)
      expect(repo.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
    })

    it("今日で連続 7 日・救済 0 なら、今日の日付で 1 つ増やす", async () => {
      const repo = setup({ studyDates: listDates("2026-12-04", TODAY) })

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: true, events: [buildEarnedEvent(7)], usedDates: [] })
      expect(repo.streakRescueRepository.insertEarned).toHaveBeenCalledWith(USER.id, TODAY, "streak", TX)
      expect(repo.streakRescueRepository.markUsed).not.toHaveBeenCalled()
    })

    it("救済を使ってから増やす：2 つ持って昨日に 1 つ使い、連続 14 日になれば残り 1 なので増える", async () => {
      const repo = setup({
        rescues: [buildStreakRescue({ id: 1, earnedOn: "2026-11-20" }), buildStreakRescue({ id: 2, earnedOn: "2026-11-27" })],
        studyDates: [...listDates("2026-11-26", "2026-12-08"), TODAY],
      })

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: true, events: [buildUsedEvent("2026-12-09"), buildEarnedEvent(14)], usedDates: ["2026-12-09"] })
      expect(repo.streakRescueRepository.markUsed).toHaveBeenCalledWith([{ id: 1, usedOn: "2026-12-09" }], TX)
      expect(repo.streakRescueRepository.markUsed.mock.invocationCallOrder[0])
        .toBeLessThan(repo.streakRescueRepository.insertEarned.mock.invocationCallOrder[0])
    })

    it("2 日休み、救済が 2 つあれば増えた日の古い救済から 1 日ずつ使う", async () => {
      const repo = setup({
        rescues: [buildStreakRescue({ id: 5, earnedOn: "2026-11-27" }), buildStreakRescue({ id: 4, earnedOn: "2026-11-20" })],
        studyDates: ["2026-12-07", TODAY],
      })

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({
        earned: false,
        events: [buildUsedEvent("2026-12-08"), buildUsedEvent("2026-12-09")],
        usedDates: ["2026-12-08", "2026-12-09"],
      })
      expect(repo.streakRescueRepository.markUsed).toHaveBeenCalledWith(
        [{ id: 4, usedOn: "2026-12-08" }, { id: 5, usedOn: "2026-12-09" }],
        TX,
      )
    })
  })

  describe("異常系", () => {
    it("2 日休み・救済が 1 つなら使わず、連続は切れる（救済は減らない）", async () => {
      const repo = setup({ rescues: [buildStreakRescue()], studyDates: ["2026-12-07", TODAY] })

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: false, events: [], usedDates: [] })
      expect(repo.streakRescueRepository.markUsed).not.toHaveBeenCalled()
    })

    it("連続 7 日でも救済を 2 つ持っていれば増やさない", async () => {
      const repo = setup({
        rescues: [buildStreakRescue({ id: 1 }), buildStreakRescue({ id: 2, earnedOn: "2026-11-27" })],
        studyDates: listDates("2026-12-04", TODAY),
      })

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: false, events: [], usedDates: [] })
      expect(repo.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
    })

    it("今日より後の学習した日（タイムゾーンを西に変えた直後）は増やす条件に数えない", async () => {
      const repo = setup({ studyDates: [...listDates("2026-12-05", TODAY), "2026-12-11"] })

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: false, events: [], usedDates: [] })
      expect(repo.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
    })

    it("連続 6 日・8 日では増やさない", async () => {
      const six = setup({ studyDates: listDates("2026-12-05", TODAY) })
      const eight = setup({ studyDates: listDates("2026-12-03", TODAY) })

      expect(await recordStreakRescue(INPUT, six)).toEqual({ earned: false, events: [], usedDates: [] })
      expect(await recordStreakRescue(INPUT, eight)).toEqual({ earned: false, events: [], usedDates: [] })
      expect(six.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
      expect(eight.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
    })

    it("同じ日の 2 回目の活動（今日の行がもうある）は insertEarned が false で、増えたことにしない", async () => {
      const repo = setup({ studyDates: listDates("2026-12-04", TODAY) })
      repo.streakRescueRepository.insertEarned.mockResolvedValue(false)

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: false, events: [], usedDates: [] })
    })

    it("同じ日の 2 回目の活動（昨日の救済は使用済み）は救済を使わない", async () => {
      const repo = setup({
        rescues: [buildStreakRescue({ id: 1, usedOn: "2026-12-09" }), buildStreakRescue({ id: 2, earnedOn: "2026-11-27" })],
        studyDates: ["2026-12-07", "2026-12-08", TODAY],
      })

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: false, events: [], usedDates: [] })
      expect(repo.streakRescueRepository.markUsed).not.toHaveBeenCalled()
    })

    it("その日にほかの活動の行があれば（2 回目の活動）、学習した日も救済の行も読まずに返す", async () => {
      const repo = setup({ rescues: [buildStreakRescue()], studyDates: ["2026-12-08", TODAY] })
      repo.learningRecordRepository.hasMultipleActivitiesOn.mockResolvedValue(true)

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: false, events: [], usedDates: [] })
      expect(repo.learningRecordRepository.hasMultipleActivitiesOn).toHaveBeenCalledWith(USER.id, TODAY, TX)
      expect(repo.learningRecordRepository.findStudyDates).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.markUsed).not.toHaveBeenCalled()
    })

    it("ユーザーが無ければ（ロックできない）何も読まず、何も書かない", async () => {
      const repo = setup({ rescues: [buildStreakRescue()], studyDates: ["2026-12-08", TODAY] })
      repo.userRepository.lockUser.mockResolvedValue(false)

      const result = await recordStreakRescue(INPUT, repo)

      expect(result).toEqual({ earned: false, events: [], usedDates: [] })
      expect(repo.learningRecordRepository.findStudyDates).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.markUsed).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.insertEarned).not.toHaveBeenCalled()
    })
  })
})
