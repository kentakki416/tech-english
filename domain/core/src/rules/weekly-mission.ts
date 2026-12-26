import {
  WEEKLY_MISSION_KINDS,
  WEEKLY_MISSION_MAX_LEVEL,
  WEEKLY_MISSION_MINUTES_PER_LEVEL,
  WEEKLY_MISSION_VOCABULARY_CARDS_PER_LEVEL,
} from "../const/weekly-mission"
import type { PathUnitDefinition } from "../types/learning-path"
import type { StudySchedule } from "../types/study-schedule"
import type { WeeklyMissionCounts, WeeklyMissionItem } from "../types/weekly-mission"

import { buildGrammarTestKey } from "./grammar"
import { calculateWeeklyStudyMinutes } from "./study-schedule"

/**
 * 予定の 1 週間の分数から、週のミッションの段（1〜WEEKLY_MISSION_MAX_LEVEL）を返す。WEEKLY_MISSION_MINUTES_PER_LEVEL 分ごとに 1 段上がる
 */
export const calculateWeeklyMissionLevel = (schedule: StudySchedule): number =>
  Math.min(Math.max(Math.ceil(calculateWeeklyStudyMinutes(schedule) / WEEKLY_MISSION_MINUTES_PER_LEVEL), 1), WEEKLY_MISSION_MAX_LEVEL)

/**
 * 学習パスのユニット（units）の節と章末テストのうち、鍵のかかる章（lockedChapterKeys）を除いて、まだ終えていない（completedProgressKeys に無い）ものの数を返す。
 * completedProgressKeys は節のキーと章末テストのキー（`{章のキー}.test`）
 */
export const countRemainingGrammarItems = ({
  completedProgressKeys,
  lockedChapterKeys,
  units,
}: {
  completedProgressKeys: ReadonlySet<string>
  lockedChapterKeys: ReadonlySet<string>
  units: readonly PathUnitDefinition[]
}): number =>
  units
    .filter((unit) => !lockedChapterKeys.has(unit.chapterKey))
    .flatMap((unit) => unit.tiles)
    .filter((tile) => !completedProgressKeys.has(tile.kind === "grammar_section" ? tile.sectionKey : buildGrammarTestKey(tile.chapterKey)))
    .length

/**
 * 予定（schedule）から週のミッションの課題の数を決める。読解は段の数、単語は段 × WEEKLY_MISSION_VOCABULARY_CARDS_PER_LEVEL 枚、
 * 文法は段の数と「今週終えた数（completedGrammarCount）+ 文法の残り（remainingGrammarCount）」の小さい方（0 なら文法の課題は無い）
 */
export const buildWeeklyMissionTargets = ({
  completedGrammarCount,
  remainingGrammarCount,
  schedule,
}: {
  completedGrammarCount: number
  remainingGrammarCount: number
  schedule: StudySchedule
}): WeeklyMissionCounts => {
  const level = calculateWeeklyMissionLevel(schedule)
  return {
    grammar: Math.min(level, completedGrammarCount + remainingGrammarCount),
    reading: level,
    vocabulary: level * WEEKLY_MISSION_VOCABULARY_CARDS_PER_LEVEL,
  }
}

/**
 * 課題の数（targets）と今週の数（counts）から、課題ごとの進みを WEEKLY_MISSION_KINDS の順に返す。進みは課題の数で止め、課題の数が 0 の種類は返さない
 */
export const listWeeklyMissionItems = (targets: WeeklyMissionCounts, counts: WeeklyMissionCounts): WeeklyMissionItem[] =>
  WEEKLY_MISSION_KINDS
    .filter((kind) => targets[kind] > 0)
    .map((kind) => ({ kind, progress: Math.min(counts[kind], targets[kind]), target: targets[kind] }))

/**
 * 今週の数（counts）が、課題の数（targets）に全部の種類で届いたかを判定する
 */
export const isWeeklyMissionCompleted = (targets: WeeklyMissionCounts, counts: WeeklyMissionCounts): boolean =>
  WEEKLY_MISSION_KINDS.every((kind) => counts[kind] >= targets[kind])
