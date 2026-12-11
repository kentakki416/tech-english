import { grammarActivities, grammarSectionProgress } from "@repo/db"

import { testDb } from "../controller/setup"

type GrammarActivityInsert = typeof grammarActivities.$inferInsert

type GrammarSectionProgressInsert = typeof grammarSectionProgress.$inferInsert

/**
 * 文法の答え（kind = 'answer'）を入れる。既定は節 alpha.one の 4 択に 1 回目で正解した答え
 */
export const insertGrammarAnswer = async (userId: number, overrides: Partial<GrammarActivityInsert> = {}) => {
  const [row] = await testDb
    .insert(grammarActivities)
    .values({
      activeSeconds: 30,
      answer: { choiceIndex: 0, type: "choice" },
      clientActivityId: crypto.randomUUID(),
      exerciseKey: "alpha-choice",
      isCorrect: true,
      kind: "answer",
      sectionKey: "alpha.one",
      studyDate: "2026-10-07",
      userId,
      ...overrides,
    })
    .returning()
  return row
}

/**
 * 節の完了（kind = 'complete'）か章末テストの採点（kind = 'test'）の活動を入れ、入れた行を返す。
 * test のときは、CHECK が求める採点の列（answer・correctCount・exerciseCount）を渡されなければ 0 問の採点で埋める
 */
export const insertGrammarActivity = async (userId: number, values: Pick<GrammarActivityInsert, "kind" | "sectionKey" | "studyDate"> & Partial<GrammarActivityInsert>) => {
  const testColumns = values.kind === "test" ? { answer: { items: [] }, correctCount: 0, exerciseCount: 0 } : {}
  const [row] = await testDb
    .insert(grammarActivities)
    .values({ activeSeconds: 30, clientActivityId: crypto.randomUUID(), userId, ...testColumns, ...values })
    .returning()
  return row
}

/**
 * 節の進み（`grammar_section_progress` テーブルの行）を入れ、入れた行を返す。exerciseCount の既定は 3。
 * completedAt を渡すと完了の行になる（CHECK があるので、完了の列はまとめて渡す）
 */
export const insertGrammarProgress = async (
  userId: number,
  values: Pick<GrammarSectionProgressInsert, "sectionKey"> & Partial<GrammarSectionProgressInsert>,
) => {
  const [row] = await testDb.insert(grammarSectionProgress).values({ exerciseCount: 3, userId, ...values }).returning()
  return row
}
