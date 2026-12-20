import { asc, eq, weeklyMissions } from "@repo/db"

import { testDb } from "../controller/setup"

/**
 * ユーザーの週のミッションの行（`weekly_missions` テーブル）を、週の古い順に読む
 */
export const selectWeeklyMissions = async (userId: number) =>
  testDb.select().from(weeklyMissions).where(eq(weeklyMissions.userId, userId)).orderBy(asc(weeklyMissions.weekStart))

/**
 * weekStart の週の、未達成の週のミッションの行を入れる。課題の数の既定は読解 1・単語 1・文法 0
 */
export const insertWeeklyMission = async (
  userId: number,
  weekStart: string,
  targets: { grammar: number; reading: number; vocabulary: number } = { grammar: 0, reading: 1, vocabulary: 1 },
) => {
  await testDb.insert(weeklyMissions).values({
    grammarTarget: targets.grammar,
    readingTarget: targets.reading,
    userId,
    vocabularyTarget: targets.vocabulary,
    weekStart,
  })
}
