import {
  calculateStreakWithRescues,
  canEarnStreakRescue,
  findRescuedDatesBefore,
  findStreakMilestone,
  listStreakMilestoneStatuses,
  planStreakRescue,
  shouldEarnStreakRescue,
} from "../../src/rules/streak-rescue"
import type { StreakRescue } from "../../src/types/streak-rescue"

const TODAY = "2026-12-10"

/**
 * 2026-12-01 に増えた未使用の救済を作り、overrides の項目で上書きする
 */
const buildRescue = (overrides: Partial<StreakRescue> = {}): StreakRescue => ({
  id: 1,
  earnedOn: "2026-12-01",
  reason: "streak",
  usedOn: null,
  userId: 7,
  createdAt: new Date("2026-12-01T03:00:00.000Z"),
  updatedAt: new Date("2026-12-01T03:00:00.000Z"),
  ...overrides,
})

describe("planStreakRescue", () => {
  describe("正常系", () => {
    it("昨日を休み、救済が 1 つなら昨日にその救済を当てる", () => {
      expect(planStreakRescue({ rescues: [buildRescue()], studyDates: ["2026-12-07", "2026-12-08"], today: TODAY }))
        .toEqual([{ id: 1, usedOn: "2026-12-09" }])
    })

    it("2 日休み、救済が 2 つなら増えた日の古い救済から、日の古い順に当てる", () => {
      const rescues = [buildRescue({ id: 2, earnedOn: "2026-12-03" }), buildRescue({ id: 1, earnedOn: "2026-12-01" })]
      expect(planStreakRescue({ rescues, studyDates: ["2026-12-07"], today: TODAY }))
        .toEqual([{ id: 1, usedOn: "2026-12-08" }, { id: 2, usedOn: "2026-12-09" }])
    })

    it("今日の活動が入っていても、今日より前の空きに当てる（書くとき）", () => {
      expect(planStreakRescue({ rescues: [buildRescue()], studyDates: ["2026-12-08", TODAY], today: TODAY }))
        .toEqual([{ id: 1, usedOn: "2026-12-09" }])
    })

    it("前に使った救済の日の後の空きだけに当てる", () => {
      const rescues = [buildRescue({ id: 1, usedOn: "2026-12-08" }), buildRescue({ id: 2, earnedOn: "2026-12-02" })]
      expect(planStreakRescue({ rescues, studyDates: ["2026-12-07"], today: TODAY })).toEqual([{ id: 2, usedOn: "2026-12-09" }])
    })

    it("月をまたぐ空き", () => {
      expect(planStreakRescue({ rescues: [buildRescue({ earnedOn: "2026-11-20" })], studyDates: ["2026-11-30"], today: "2026-12-02" }))
        .toEqual([{ id: 1, usedOn: "2026-12-01" }])
    })

    it("年をまたぐ空き", () => {
      expect(planStreakRescue({ rescues: [buildRescue({ earnedOn: "2026-12-20" })], studyDates: ["2026-12-30"], today: "2027-01-01" }))
        .toEqual([{ id: 1, usedOn: "2026-12-31" }])
    })
  })

  describe("異常系", () => {
    it("昨日学んでいれば空き無し", () => {
      expect(planStreakRescue({ rescues: [buildRescue(), buildRescue({ id: 2 })], studyDates: ["2026-12-09"], today: TODAY })).toEqual([])
    })

    it("空きが使える数より長ければ使わない（1 つで 2 日・2 つで 3 日）", () => {
      expect(planStreakRescue({ rescues: [buildRescue()], studyDates: ["2026-12-07"], today: TODAY })).toEqual([])
      expect(planStreakRescue({ rescues: [buildRescue(), buildRescue({ id: 2 })], studyDates: ["2026-12-06"], today: TODAY })).toEqual([])
    })

    it("救済が無い・使用済みだけなら使わない", () => {
      expect(planStreakRescue({ rescues: [], studyDates: ["2026-12-08"], today: TODAY })).toEqual([])
      expect(planStreakRescue({ rescues: [buildRescue({ usedOn: "2026-12-05" })], studyDates: ["2026-12-08"], today: TODAY })).toEqual([])
    })

    it("学んだ日が無ければ使わない", () => {
      expect(planStreakRescue({ rescues: [buildRescue(), buildRescue({ id: 2 })], studyDates: [], today: TODAY })).toEqual([])
    })

    it("今日より後の日付（タイムゾーンを西に変えた直後）は見ない", () => {
      expect(planStreakRescue({ rescues: [buildRescue()], studyDates: ["2026-12-08", "2026-12-11"], today: TODAY }))
        .toEqual([{ id: 1, usedOn: "2026-12-09" }])
    })

    it("今日増えた救済は昨日の空きに使わない", () => {
      expect(planStreakRescue({ rescues: [buildRescue({ earnedOn: TODAY })], studyDates: ["2026-12-08", TODAY], today: TODAY })).toEqual([])
    })

    it("空きの前の救済の日から学んだ日までたどれなければ使わない（学んだ日の行が消えたとき）", () => {
      const rescues = [buildRescue({ id: 1, earnedOn: "2026-11-20", usedOn: "2026-12-08" }), buildRescue({ id: 2, earnedOn: "2026-11-27" })]
      expect(planStreakRescue({ rescues, studyDates: ["2026-12-06"], today: TODAY })).toEqual([])
    })

    it("空きの最初の日かそれより後に増えた救済は使わない（学んだ日の行が消えたとき）", () => {
      const rescues = [buildRescue({ id: 1, earnedOn: "2026-12-01" }), buildRescue({ id: 2, earnedOn: "2026-12-08" })]
      expect(planStreakRescue({ rescues, studyDates: ["2026-12-07"], today: TODAY })).toEqual([])
    })
  })
})

describe("canEarnStreakRescue", () => {
  describe("正常系", () => {
    it.each([0, 1])("持っている数 %d ならもう 1 つ持てる", (availableCount) => {
      expect(canEarnStreakRescue(availableCount)).toBe(true)
    })
  })

  describe("異常系", () => {
    it("持っている数 2（上限）なら持てない", () => {
      expect(canEarnStreakRescue(2)).toBe(false)
    })
  })
})

describe("shouldEarnStreakRescue", () => {
  describe("正常系", () => {
    it.each([
      [7, 0, true],
      [14, 1, true],
      [70, 0, true],
    ])("連続 %d 日・持っている数 %d なら %s", (current, availableCount, expected) => {
      expect(shouldEarnStreakRescue({ availableCount, current })).toBe(expected)
    })
  })

  describe("異常系", () => {
    it.each([
      [7, 2, false],
      [6, 0, false],
      [8, 0, false],
      [0, 0, false],
    ])("連続 %d 日・持っている数 %d なら %s", (current, availableCount, expected) => {
      expect(shouldEarnStreakRescue({ availableCount, current })).toBe(expected)
    })
  })
})

describe("findStreakMilestone", () => {
  describe("正常系", () => {
    it.each([7, 30, 100, 365])("%d 日は節目", (current) => {
      expect(findStreakMilestone(current)).toBe(current)
    })
  })

  describe("異常系", () => {
    it.each([0, 6, 8, 14, 366])("%d 日は節目でない", (current) => {
      expect(findStreakMilestone(current)).toBeNull()
    })
  })
})

describe("listStreakMilestoneStatuses", () => {
  /**
   * 最長と今の連続日数がどちらも longest 日のときに、取った節目の日数だけを並べる
   */
  const listAchievedDays = (longest: number) =>
    listStreakMilestoneStatuses({ current: longest, longest }).filter((status) => status.isAchieved).map((status) => status.days)

  describe("正常系", () => {
    it.each([
      { achieved: [], longest: 6 },
      { achieved: [7], longest: 7 },
      { achieved: [7], longest: 29 },
      { achieved: [7, 30], longest: 30 },
    ])("最長 $longest 日で取った節目は $achieved", ({ achieved, longest }) => {
      expect(listAchievedDays(longest)).toEqual(achieved)
    })

    it("0 日なら 4 つとも取っておらず、残りは節目の日数そのもの（STREAK_MILESTONES の順）", () => {
      expect(listStreakMilestoneStatuses({ current: 0, longest: 0 })).toEqual([
        { days: 7, isAchieved: false, remainingDays: 7 },
        { days: 30, isAchieved: false, remainingDays: 30 },
        { days: 100, isAchieved: false, remainingDays: 100 },
        { days: 365, isAchieved: false, remainingDays: 365 },
      ])
    })

    it("連続が切れても（最長 12・今 2）7 日は取ったまま、まだの節目の残りは今の連続から数える", () => {
      expect(listStreakMilestoneStatuses({ current: 2, longest: 12 })).toEqual([
        { days: 7, isAchieved: true, remainingDays: 0 },
        { days: 30, isAchieved: false, remainingDays: 28 },
        { days: 100, isAchieved: false, remainingDays: 98 },
        { days: 365, isAchieved: false, remainingDays: 363 },
      ])
    })

    it("365 日を超えたら 4 つとも取って、残りは 0", () => {
      expect(listStreakMilestoneStatuses({ current: 400, longest: 400 }).every((status) => status.isAchieved && status.remainingDays === 0)).toBe(true)
    })
  })

  describe("異常系", () => {
    it("6 日目は 7 日の節目まであと 1 日で、まだ取っていない", () => {
      expect(listStreakMilestoneStatuses({ current: 6, longest: 6 })[0]).toEqual({ days: 7, isAchieved: false, remainingDays: 1 })
    })
  })
})

describe("findRescuedDatesBefore", () => {
  describe("正常系", () => {
    it("その日の直前に続く救済の日を古い順に返す", () => {
      expect(findRescuedDatesBefore(TODAY, ["2026-12-03", "2026-12-08", "2026-12-09"])).toEqual(["2026-12-08", "2026-12-09"])
    })
  })

  describe("異常系", () => {
    it("直前が救済の日でなければ空", () => {
      expect(findRescuedDatesBefore(TODAY, ["2026-12-08"])).toEqual([])
    })
  })
})

describe("calculateStreakWithRescues", () => {
  describe("正常系", () => {
    it("昨日の空きを見込みで救済の日にし、使える数から引く", () => {
      const summary = calculateStreakWithRescues({ rescues: [buildRescue()], studyDates: ["2026-12-07", "2026-12-08"], today: TODAY })
      expect(summary).toEqual({ availableRescueCount: 0, current: 2, longest: 2, rescuedDates: ["2026-12-09"] })
    })

    it("使った日と見込みの日を合わせる", () => {
      const summary = calculateStreakWithRescues({
        rescues: [buildRescue({ id: 1, usedOn: "2026-12-06" }), buildRescue({ id: 2, earnedOn: "2026-12-03" })],
        studyDates: ["2026-12-05", "2026-12-07", "2026-12-08"],
        today: TODAY,
      })
      expect(summary).toEqual({ availableRescueCount: 0, current: 3, longest: 3, rescuedDates: ["2026-12-06", "2026-12-09"] })
    })

    it("今日学んだ後は、記録した救済の日で連続をつなぐ", () => {
      const summary = calculateStreakWithRescues({
        rescues: [buildRescue({ usedOn: "2026-12-09" })],
        studyDates: ["2026-12-07", "2026-12-08", TODAY],
        today: TODAY,
      })
      expect(summary).toEqual({ availableRescueCount: 0, current: 3, longest: 3, rescuedDates: ["2026-12-09"] })
    })
  })

  describe("異常系", () => {
    it("今日増えた救済は昨日の空きに使わず、使える数には入る", () => {
      const summary = calculateStreakWithRescues({ rescues: [buildRescue({ earnedOn: TODAY })], studyDates: ["2026-12-08", TODAY], today: TODAY })
      expect(summary).toEqual({ availableRescueCount: 1, current: 1, longest: 1, rescuedDates: [] })
    })

    it("救済が無く昨日を休めば切れる", () => {
      expect(calculateStreakWithRescues({ rescues: [], studyDates: ["2026-12-08"], today: TODAY }))
        .toEqual({ availableRescueCount: 0, current: 0, longest: 1, rescuedDates: [] })
    })

    it("空きが使える数より長ければ見込みにせず、使える数は減らない", () => {
      expect(calculateStreakWithRescues({ rescues: [buildRescue()], studyDates: ["2026-12-07"], today: TODAY }))
        .toEqual({ availableRescueCount: 1, current: 0, longest: 1, rescuedDates: [] })
    })
  })
})
