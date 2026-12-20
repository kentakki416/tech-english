import type { GetUserStatsResponse } from "@repo/api-schema"

export type WeeklyMission = NonNullable<GetUserStatsResponse["weekly_mission"]>

export type WeeklyMissionItem = WeeklyMission["missions"][number]

const MISSION_TEXT_BUILDERS: Record<WeeklyMissionItem["kind"], (target: number) => string> = {
  grammar: target => `文法の節かテストを ${target} つ終える`,
  reading: target => `読解を ${target} 問解く`,
  vocabulary: target => `単語カードに ${target} 枚答える`,
}

/**
 * 週のミッションの課題 1 つを、種類と数から「読解を 2 問解く」のような文にする
 */
export const describeWeeklyMissionItem = (item: WeeklyMissionItem): string =>
  MISSION_TEXT_BUILDERS[item.kind](item.target)

/**
 * 課題 1 つが、今週の数（progress）で課題の数（target）に届いたかを判定する
 */
export const isWeeklyMissionItemReached = (item: WeeklyMissionItem): boolean => item.progress >= item.target

/**
 * 週のミッションの札の文を作る。達成していれば救済が増えたか、全部の課題に届いていてまだ達成になっていなければ次の学習で達成になること、
 * それ以外は達成で救済が増えるか（救済が上限なら増えないこと）を言う
 */
export const describeWeeklyMissionReward = ({
  mission,
  rescuesAvailable,
  rescuesMax,
}: {
  mission: WeeklyMission
  rescuesAvailable: number
  rescuesMax: number
}): string => {
  if (mission.is_completed) return mission.rescue_earned ? "救済 +1 を受け取りました" : "達成しました"
  /**
   * 達成は活動を記録したときに決まるので、今週の課題が決まる前（予定を決める前）の学習で届いた週は、次の学習まで達成にならない
   */
  if (mission.missions.every(isWeeklyMissionItemReached)) return "次の学習で達成"
  return rescuesAvailable >= rescuesMax ? `救済は ${rescuesMax} つまで` : "達成で救済 +1"
}
