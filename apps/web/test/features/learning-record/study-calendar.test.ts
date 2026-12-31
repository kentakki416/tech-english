import { buildMonthHeadings } from "@/features/learning-record/study-calendar"

/**
 * from から to までの日を、月曜始まりの 7 日の列に並べる（from の前の曜日は null）
 */
const buildWeeks = (from: string, to: string): ({ date: string } | null)[][] => {
  const cells: ({ date: string } | null)[] = Array.from({ length: (new Date(`${from}T00:00:00Z`).getUTCDay() + 6) % 7 }, () => null)
  for (let time = Date.parse(`${from}T00:00:00Z`); time <= Date.parse(`${to}T00:00:00Z`); time += 24 * 60 * 60 * 1000) {
    cells.push({ date: new Date(time).toISOString().slice(0, 10) })
  }
  return Array.from({ length: Math.ceil(cells.length / 7) }, (_, index) => cells.slice(index * 7, index * 7 + 7))
}

describe("buildMonthHeadings", () => {
  describe("正常系", () => {
    it("1 日を含む列に、その月を付ける", () => {
      expect(buildMonthHeadings(buildWeeks("2026-10-26", "2026-12-09"))).toEqual(["2026-11", null, null, null, null, "2026-12", null])
    })

    it("先頭の列は、続く 3 列に 1 日の列が無ければ、空きを飛ばした最初の日の月を付ける", () => {
      expect(buildMonthHeadings(buildWeeks("2026-03-03", "2026-04-12"))).toEqual(["2026-03", null, null, null, "2026-04", null])
    })

    it("先頭の列は、続く 3 列に 1 日の列があれば付けない", () => {
      expect(buildMonthHeadings(buildWeeks("2026-03-10", "2026-04-12"))).toEqual([null, null, null, "2026-04", null])
    })
  })
})
