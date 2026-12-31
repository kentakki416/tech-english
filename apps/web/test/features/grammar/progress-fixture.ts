import type { GetGrammarProgressResponse } from "@repo/api-schema"

type GrammarTestRow = GetGrammarProgressResponse["tests"][number]

/**
 * 自分の文法の進み（api の返事の形）を作る。completed は完了した節、started は 1 問以上答えて完了していない節、
 * tests は章末テストを受けた章（既定は 9 問中 7 問で合格）、locked は今のプランで問題に鍵のかかる章
 */
export const buildGrammarProgress = ({
  completed = [],
  locked = [],
  started = [],
  tests = [],
}: {
  completed?: string[]
  locked?: string[]
  started?: string[]
  tests?: (Partial<GrammarTestRow> & Pick<GrammarTestRow, "chapter_key">)[]
}): GetGrammarProgressResponse => ({
  locked_chapter_keys: locked,
  sections: [
    ...completed.map(sectionKey => ({ completed_at: "2026-12-10T03:12:40.512Z", correct_count: 3, exercise_count: 3, section_key: sectionKey })),
    ...started.map(sectionKey => ({ completed_at: null, correct_count: null, exercise_count: 3, section_key: sectionKey })),
  ],
  tests: tests.map(test => ({
    best_correct_count: 7,
    completed_at: "2026-12-11T11:02:00.000Z",
    exercise_count: 9,
    is_passed: true,
    submission_count: 1,
    ...test,
  })),
})
