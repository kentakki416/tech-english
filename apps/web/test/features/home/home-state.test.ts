import type { GetUserStatsResponse, PassageListItemResponse } from "@repo/api-schema"

import {
  determineHomeState,
  findResumableAttempt,
  resolveHomePrimaryAction,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"

const buildPassage = (id: number, inProgressAttemptId: number | null): PassageListItemResponse => ({
  id,
  difficulty: 1,
  my_status: { attempt_count: 0, best_correct_count: null, in_progress_attempt_id: inProgressAttemptId },
  question_count: 4,
  source: { kind: "github", name: "React", tags: ["react"] },
  time_limit_seconds: 600,
  title: `Passage ${id}`,
  word_count: 300,
})

const buildGoal = (overrides: Partial<NonNullable<GetUserStatsResponse["goal"]>>): GetUserStatsResponse["goal"] => ({
  days_left: null,
  goal_text: null,
  is_weekly_achieved: false,
  target_date: null,
  weekly_metric: "passages",
  weekly_progress: 2,
  weekly_target: 5,
  ...overrides,
})

describe("determineHomeState", () => {
  describe("正常系", () => {
    it("提出が 0 件なら、今日の学習や復習の枚数にかかわらず初めての人", () => {
      expect(determineHomeState({ attemptCount: 0, hasStudiedToday: false, vocabularyDueCount: 0 })).toBe("first_time")
      expect(determineHomeState({ attemptCount: 0, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("first_time")
    })

    it("今日学習し、今日の復習が 0 枚なら今日の分を終えた人", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("finished_today")
    })

    it("今日学習していても、復習が残っていれば学習中", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: true, vocabularyDueCount: 2 })).toBe("studying")
    })

    it("今日まだ学習していなければ、復習が 0 枚でも学習中", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: false, vocabularyDueCount: 0 })).toBe("studying")
    })
  })

  describe("異常系", () => {
    it("復習の枚数が取れなかったときは、終えたと言わず学習中にする", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: true, vocabularyDueCount: null })).toBe("studying")
    })
  })
})

describe("resolveHomePrimaryAction", () => {
  describe("正常系", () => {
    it.each([
      ["first_time", "最初の 1 問から始めましょう", "最初の 1 問を解く"],
      ["studying", "今日の 1 問を解きましょう", "続きから"],
      ["finished_today", "今日の分は終わりました", "もう 1 問解く"],
    ] as const)("挑戦中の問題が無ければ、%s は見出しと文言を状態ごとに変え、行き先はおすすめの 1 問にする", (state, heading, label) => {
      expect(resolveHomePrimaryAction({ resumable: null, state })).toEqual(expect.objectContaining({ heading, href: "/passages/random", label, resumingTitle: null }))
    })

    it.each(["first_time", "studying", "finished_today"] as const)("挑戦中の問題があれば、%s でもその挑戦の解答の画面に戻し、何の続きかを題で示す", (state) => {
      expect(resolveHomePrimaryAction({ resumable: { attemptId: 42, title: "Passage 2" }, state })).toEqual(expect.objectContaining({
        caption: "「Passage 2」の続きに戻ります",
        heading: "挑戦中の問題を仕上げましょう",
        href: "/attempts/42",
        label: "挑戦を続ける",
        resumingTitle: "Passage 2",
      }))
    })
  })

  describe("異常系", () => {
    it("期限の切れた挑戦は一覧の in_progress_attempt_id が null なので、戻さずにおすすめの 1 問にする", () => {
      const resumable = findResumableAttempt([buildPassage(1, null)])

      expect(resolveHomePrimaryAction({ resumable, state: "studying" })).toEqual(expect.objectContaining({ href: "/passages/random", label: "続きから" }))
    })
  })
})

describe("summarizeWeeklyGoal", () => {
  describe("正常系", () => {
    it("問題数の目標は単位を問にする", () => {
      expect(summarizeWeeklyGoal(buildGoal({ weekly_metric: "passages", weekly_progress: 2, weekly_target: 5 }))).toEqual({ progress: 2, target: 5, unit: "問" })
    })

    it("学習時間の目標は単位を分にする", () => {
      expect(summarizeWeeklyGoal(buildGoal({ weekly_metric: "minutes", weekly_progress: 30, weekly_target: 60 }))).toEqual({ progress: 30, target: 60, unit: "分" })
    })
  })

  describe("異常系", () => {
    it("目標が無いときは null", () => {
      expect(summarizeWeeklyGoal(null)).toBeNull()
    })

    it("目標の文や日付はあっても、週の目標が空欄なら null", () => {
      expect(summarizeWeeklyGoal(buildGoal({
        days_left: 10,
        goal_text: "README を辞書なしで読む",
        target_date: "2027-03-31",
        weekly_metric: null,
        weekly_progress: null,
        weekly_target: null,
      }))).toBeNull()
    })
  })
})

describe("findResumableAttempt", () => {
  describe("正常系", () => {
    it("挑戦中の問題が 1 つなら、その挑戦を返す", () => {
      expect(findResumableAttempt([buildPassage(1, null), buildPassage(2, 42)])).toEqual({ attemptId: 42, title: "Passage 2" })
    })

    it("挑戦中の問題が 2 つ以上なら、一覧の並びにかかわらず先に期限が切れる（先に始めた・id が一番小さい）挑戦を返す", () => {
      expect(findResumableAttempt([buildPassage(1, 42), buildPassage(2, null), buildPassage(3, 43)])).toEqual({ attemptId: 42, title: "Passage 1" })
      expect(findResumableAttempt([buildPassage(1, 43), buildPassage(2, 42)])).toEqual({ attemptId: 42, title: "Passage 2" })
    })

    it("先に始めた挑戦の期限が切れる（一覧の in_progress_attempt_id が null になる）と、次に始めた挑戦に移る", () => {
      expect(findResumableAttempt([buildPassage(1, 43), buildPassage(2, null)])).toEqual({ attemptId: 43, title: "Passage 1" })
    })
  })

  describe("異常系", () => {
    it("挑戦中が無い・一覧が空なら null", () => {
      expect(findResumableAttempt([buildPassage(1, null)])).toBeNull()
      expect(findResumableAttempt([])).toBeNull()
    })
  })
})
