import {
  describeWeeklyMissionItem,
  describeWeeklyMissionReward,
  isWeeklyMissionItemReached,
  type WeeklyMission,
} from "@/features/weekly-mission/weekly-mission"

/**
 * 段 2（読解 2 問・単語 20 枚・文法 2 つ）の、まだ達成していない週のミッションを作る。override で項目を差し替える
 */
const buildMission = (override: Partial<WeeklyMission> = {}): WeeklyMission => ({
  is_completed: false,
  is_reached: false,
  missions: [
    { kind: "reading", progress: 1, target: 2 },
    { kind: "vocabulary", progress: 20, target: 20 },
    { kind: "grammar", progress: 0, target: 2 },
  ],
  rescue_earned: false,
  ...override,
})

describe("describeWeeklyMissionItem", () => {
  describe("正常系", () => {
    it("3 種類の課題を、数を入れた文にする", () => {
      expect(describeWeeklyMissionItem({ kind: "reading", progress: 0, target: 2 })).toBe("読解を 2 問解く")
      expect(describeWeeklyMissionItem({ kind: "vocabulary", progress: 0, target: 20 })).toBe("単語カードに 20 枚答える")
      expect(describeWeeklyMissionItem({ kind: "grammar", progress: 0, target: 1 })).toBe("文法の節かテストを 1 つ終える")
    })
  })
})

describe("isWeeklyMissionItemReached", () => {
  describe("正常系", () => {
    it("進みが課題の数に届いたら true", () => {
      expect(isWeeklyMissionItemReached({ kind: "vocabulary", progress: 20, target: 20 })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("届いていなければ false", () => {
      expect(isWeeklyMissionItemReached({ kind: "reading", progress: 1, target: 2 })).toBe(false)
    })
  })
})

describe("describeWeeklyMissionReward", () => {
  describe("正常系", () => {
    it("未達成で救済が上限より少なければ、達成で救済が増えると言う", () => {
      expect(describeWeeklyMissionReward({ mission: buildMission(), rescuesAvailable: 1, rescuesMax: 2 })).toBe("達成で救済 +1")
    })

    it("達成して救済が増えたら、救済が増えたと言う", () => {
      expect(describeWeeklyMissionReward({ mission: buildMission({ is_completed: true, is_reached: true, rescue_earned: true }), rescuesAvailable: 2, rescuesMax: 2 })).toBe("救済が 1 つ増えました")
    })
  })

  describe("異常系", () => {
    it("未達成で救済が上限なら、達成しても増えないので上限を言う", () => {
      expect(describeWeeklyMissionReward({ mission: buildMission(), rescuesAvailable: 2, rescuesMax: 2 })).toBe("救済は 2 つまで")
    })

    it("達成して救済が増えなかったら（上限だった）、達成だけを言う", () => {
      expect(describeWeeklyMissionReward({ mission: buildMission({ is_completed: true, is_reached: true, rescue_earned: false }), rescuesAvailable: 2, rescuesMax: 2 })).toBe("達成しました")
    })

    it("全部の課題に届いていても達成になっていなければ（今週の課題が決まる前の学習で届いた）、今週中の学習で達成になると言う", () => {
      const mission = buildMission({
        is_reached: true,
        missions: [
          { kind: "reading", progress: 2, target: 2 },
          { kind: "vocabulary", progress: 20, target: 20 },
          { kind: "grammar", progress: 2, target: 2 },
        ],
      })

      expect(describeWeeklyMissionReward({ mission, rescuesAvailable: 0, rescuesMax: 2 })).toBe("今週中の学習で達成")
    })

    it("全部の課題に届いたかを返さない古い api の返事では、達成で救済が増えるかだけを言う", () => {
      const mission = buildMission({
        missions: [
          { kind: "reading", progress: 2, target: 2 },
          { kind: "vocabulary", progress: 20, target: 20 },
          { kind: "grammar", progress: 2, target: 2 },
        ],
      })

      expect(describeWeeklyMissionReward({ mission, rescuesAvailable: 0, rescuesMax: 2 })).toBe("達成で救済 +1")
    })
  })
})
