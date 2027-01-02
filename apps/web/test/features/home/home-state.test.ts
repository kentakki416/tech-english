import type { GetInProgressAttemptsResponse, GetLearningPathResponse, GetUserStatsResponse } from "@repo/api-schema"

import {
  describeResumableAttempt,
  describeTodayDetailsLabel,
  determineHomeState,
  findResumableAttempt,
  getHourInTimeZone,
  resolveHomePathStatus,
  resolveHomePrimaryAction,
  shouldLumiSleep,
  shouldRecommendPassage,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"
import type { LearningPathTile } from "@/features/path/path-labels"

const SERVER_NOW = "2026-12-04T03:00:00.000Z"

/**
 * 期限（expiresAt）が切れる、挑戦中の一覧の 1 件を作る（始めたのは期限の 24 時間前）
 */
const buildInProgressAttempt = (id: number, expiresAt: string): GetInProgressAttemptsResponse["attempts"][number] => ({
  id,
  expires_at: expiresAt,
  passage: { id: id + 100, title: `Passage ${id}` },
  question_count: 4,
  started_at: new Date(Date.parse(expiresAt) - 24 * 60 * 60 * 1000).toISOString(),
})

/**
 * 目標（既定は週に 5 問の目標で、2 問進んだ）を作る。overrides で項目を上書きする
 */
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

const SECTION_TILE: LearningPathTile = {
  completed_at: null,
  key: "passive-voice.basics",
  kind: "grammar_section",
  minutes: 9,
  state: "current",
  target: { section_key: "passive-voice.basics", section_type: "read", type: "grammar_section" },
  title: "受動態の基本",
}

const RETAKE_TEST = { bestScore: "最高 3 / 9", chapterLabel: "第 1 章 受動態", chapterNumber: 1, href: "/grammar/passive-voice/test", minutes: 10 }

/**
 * 受動態のユニット 1 つ（今のマスは受動態の基本）の学習パスを作る。overrides で項目を上書きする
 */
const buildPath = (overrides: Partial<GetLearningPathResponse> = {}): GetLearningPathResponse => ({
  current_tile_key: SECTION_TILE.key,
  is_completed: false,
  pending_celebration_tile_keys: [],
  units: [{
    chapter_key: "passive-voice",
    completed_tile_count: 0,
    description: "",
    is_completed: false,
    key: "passive-voice",
    order: 1,
    tiles: [SECTION_TILE],
    title: "受動態",
  }],
  ...overrides,
})

describe("determineHomeState", () => {
  describe("正常系", () => {
    it("ボードのマスが埋まっていなければ、読解を解いて今日学んでいても初めての人", () => {
      expect(determineHomeState({ hasAdvancedTileToday: false, hasStarted: false, hasStudiedToday: false, vocabularyDueCount: 0 })).toBe("first_time")
      expect(determineHomeState({ hasAdvancedTileToday: false, hasStarted: false, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("first_time")
    })

    it("今日学習し、今日の復習が 0 枚なら今日の分を終えた人", () => {
      expect(determineHomeState({ hasAdvancedTileToday: false, hasStarted: true, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("finished_today")
    })

    it("今日学習していても、復習が残っていれば学習中", () => {
      expect(determineHomeState({ hasAdvancedTileToday: false, hasStarted: true, hasStudiedToday: true, vocabularyDueCount: 2 })).toBe("studying")
    })

    it("今日まだ学習していなければ、復習が 0 枚でも学習中", () => {
      expect(determineHomeState({ hasAdvancedTileToday: false, hasStarted: true, hasStudiedToday: false, vocabularyDueCount: 0 })).toBe("studying")
    })

    it("今日ボードのマスを進めていれば、単語の復習が残っていても今日の分を終えた人", () => {
      expect(determineHomeState({ hasAdvancedTileToday: true, hasStarted: true, hasStudiedToday: true, vocabularyDueCount: 2 })).toBe("finished_today")
    })
  })

  describe("異常系", () => {
    it("復習の枚数が取れなかったときは、終えたと言わず学習中にする", () => {
      expect(determineHomeState({ hasAdvancedTileToday: false, hasStarted: true, hasStudiedToday: true, vocabularyDueCount: null })).toBe("studying")
    })

    it("復習の枚数が取れなくても、今日ボードのマスを進めていれば今日の分を終えた人", () => {
      expect(determineHomeState({ hasAdvancedTileToday: true, hasStarted: true, hasStudiedToday: true, vocabularyDueCount: null })).toBe("finished_today")
    })
  })
})

describe("resolveHomePathStatus", () => {
  describe("正常系", () => {
    it("進めるマスがあれば available、全部終えていれば completed", () => {
      expect(resolveHomePathStatus(buildPath())).toBe("available")
      expect(resolveHomePathStatus(buildPath({ current_tile_key: null, is_completed: true }))).toBe("completed")
    })
  })

  describe("異常系", () => {
    it("ユニットが無ければ empty（全部完了と言わない）、パスを読み込めなければ unavailable", () => {
      expect(resolveHomePathStatus(buildPath({ current_tile_key: null, units: [] }))).toBe("empty")
      expect(resolveHomePathStatus(null)).toBe("unavailable")
    })
  })
})

describe("resolveHomePrimaryAction", () => {
  describe("正常系", () => {
    it("現在地の文法のマスへ向け、補足はマスの名前と時間にする", () => {
      expect(resolveHomePrimaryAction({ currentTile: SECTION_TILE, pathStatus: "available", state: "first_time" })).toEqual({
        caption: "受動態の基本（約\u00a09\u00a0分）",
        heading: "最初のマスから始めましょう",
        href: "/grammar/passive-voice/basics",
        label: "始める",
      })
    })

    it.each([
      ["studying", "今日の 1 マスを進めましょう", "続きから"],
      ["finished_today", "今日の分は終わりました", "もう 1 マス進める"],
    ] as const)("%s は見出しと文言だけを変え、行き先は現在地のマスのまま", (state, heading, label) => {
      expect(resolveHomePrimaryAction({ currentTile: SECTION_TILE, pathStatus: "available", state })).toEqual(expect.objectContaining({
        heading,
        href: "/grammar/passive-voice/basics",
        label,
      }))
    })

    it.each([
      ["進めた", 2, "今日のマスは終わりました", "単語の復習が 2\u00a0枚残っています", "もう 1 マス進める", true],
      ["進めた", 0, "今日の分は終わりました", "受動態の基本（約\u00a09\u00a0分）", "もう 1 マス進める", true],
      ["進めていない", 2, "今日の 1 マスを進めましょう", "受動態の基本（約\u00a09\u00a0分）", "続きから", false],
      ["進めていない", 0, "今日の 1 マスを進めましょう", "受動態の基本（約\u00a09\u00a0分）", "続きから", false],
    ] as const)("今日マスを%s・単語の復習が %i 枚なら、カードの見出しは「%s」・説明は「%s」・ボタンは「%s」で、行き先は現在地のマスのまま", (_advancedLabel, vocabularyDueCount, heading, caption, label, hasAdvancedTileToday) => {
      // マスを進めた日は学習した日でもあり、進めていない日はほかの学習もしていない日にする
      const state = determineHomeState({ hasAdvancedTileToday, hasStarted: true, hasStudiedToday: hasAdvancedTileToday, vocabularyDueCount })
      expect(resolveHomePrimaryAction({ currentTile: SECTION_TILE, pathStatus: "available", state, vocabularyDueCount })).toEqual({
        caption,
        heading,
        href: "/grammar/passive-voice/basics",
        label,
      })
    })

    it("全部の章を終えたとき・見える章が無いときは読解の一覧へ", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, pathStatus: "completed", state: "studying" })).toEqual({
        caption: "次の章ができたら、この先に道が続きます。それまでは読みたい記事を選んで読みましょう",
        heading: "見える章をすべて終えました",
        href: "/passages",
        label: "読みたい記事を選ぶ",
      })
      expect(resolveHomePrimaryAction({ currentTile: null, pathStatus: "empty", state: "first_time" })).toEqual({
        caption: "それまでは、読みたい記事を選んで読みましょう",
        heading: "文法の章を準備しています",
        href: "/passages",
        label: "読みたい記事を選ぶ",
      })
    })

    it("全部の章を終えて合格の印がまだの章があれば、見出しはそのままで、その章末テストを受け直す", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, pathStatus: "completed", retakeTest: RETAKE_TEST, state: "studying" })).toEqual({
        caption: "第 1 章の章末テストは、合格の印がまだです（最高 3 / 9）",
        heading: "見える章をすべて終えました",
        href: "/grammar/passive-voice/test",
        label: "章末テストを受け直す",
      })
    })

    it("全部の章を終えてもボードに鍵のマスが残れば（Free で次の章が Pro）、次の章を準備しているとは言わず、文法の目次と同じく Pro で解けることを伝える", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, hasLockedTile: true, pathStatus: "completed", state: "studying" })).toEqual({
        caption: "解説はどの章も読めます。読解の記事も選んで読めます",
        heading: "残りの章の問題は Pro で解けます",
        href: "/passages",
        label: "読みたい記事を選ぶ",
      })
    })

    it("鍵のマスが残っても、合格の印がまだの章があれば、その章末テストの受け直しを先に出す", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, hasLockedTile: true, pathStatus: "completed", retakeTest: RETAKE_TEST, state: "studying" })).toEqual(expect.objectContaining({
        href: "/grammar/passive-voice/test",
        label: "章末テストを受け直す",
      }))
    })

    it("鍵のマスが残っても、進めるマスがあれば（Pro で次の章へ進める・まだ途中）現在地のマスへ向ける", () => {
      expect(resolveHomePrimaryAction({ currentTile: SECTION_TILE, hasLockedTile: true, pathStatus: "available", state: "studying" })).toEqual(expect.objectContaining({
        heading: "今日の 1 マスを進めましょう",
        href: "/grammar/passive-voice/basics",
        label: "続きから",
      }))
    })

    it("合格の印がまだの章があっても、進めるマスがあれば現在地のマスへ向ける", () => {
      expect(resolveHomePrimaryAction({ currentTile: SECTION_TILE, pathStatus: "available", retakeTest: RETAKE_TEST, state: "studying" })).toEqual(expect.objectContaining({
        href: "/grammar/passive-voice/basics",
        label: "続きから",
      }))
    })
  })

  describe("異常系", () => {
    it.each([
      ["first_time", "最初の 1 問から始めましょう", "最初の 1 問を解く"],
      ["studying", "今日の 1 問を解きましょう", "続きから"],
      ["finished_today", "今日の分は終わりました", "もう 1 問解く"],
    ] as const)("パスを読み込めなかったときは、%s の文言でおすすめの 1 問にする", (state, heading, label) => {
      expect(resolveHomePrimaryAction({ currentTile: null, pathStatus: "unavailable", recommendedPassageId: 42, state }))
        .toEqual(expect.objectContaining({ heading, href: "/passages/42", label }))
    })

    it("単語の復習の枚数が取れなければ、マスを進めた日も見出しは「今日の分は終わりました」で、説明は現在地のマスのまま", () => {
      const state = determineHomeState({ hasAdvancedTileToday: true, hasStarted: true, hasStudiedToday: true, vocabularyDueCount: null })
      expect(resolveHomePrimaryAction({ currentTile: SECTION_TILE, pathStatus: "available", state, vocabularyDueCount: null })).toEqual({
        caption: "受動態の基本（約\u00a09\u00a0分）",
        heading: "今日の分は終わりました",
        href: "/grammar/passive-voice/basics",
        label: "もう 1 マス進める",
      })
    })

    it("現在地のマスが見つからないときも、おすすめの 1 問にし、選べなかったら読解の一覧へ向ける", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, pathStatus: "available", state: "studying" })).toEqual(expect.objectContaining({ href: "/passages" }))
    })
  })
})

describe("shouldRecommendPassage", () => {
  describe("正常系", () => {
    it.each([
      ["unavailable", null, true],
      ["available", null, true],
      ["available", SECTION_TILE, false],
      ["completed", null, false],
      ["empty", null, false],
    ] as const)("pathStatus=%s・現在地 %o なら %s", (pathStatus, currentTile, expected) => {
      expect(shouldRecommendPassage({ currentTile, pathStatus })).toBe(expected)
    })
  })
})

describe("describeResumableAttempt", () => {
  describe("正常系", () => {
    it("題を鍵括弧で囲み、期限までの残りを切り上げた時間で出し、挑戦の解答の URL へ向ける", () => {
      expect(describeResumableAttempt({ attemptId: 159, questionCount: 4, remainingMs: 2.5 * 60 * 60 * 1000, title: "Responding to events" })).toEqual({
        attemptId: 159,
        deadline: "期限まであと 3 時間",
        href: "/attempts/159",
        isUrgent: false,
        questionCount: 4,
        title: "「Responding to events」",
      })
    })
  })

  describe("境界値", () => {
    it("1 時間未満は時間を出さず、期限が近いことを文字でも伝える", () => {
      expect(describeResumableAttempt({ attemptId: 159, questionCount: 4, remainingMs: 60 * 60 * 1000 - 1, title: "Responding to events" })).toEqual(expect.objectContaining({
        deadline: "期限まで 1 時間以内",
        isUrgent: true,
      }))
      expect(describeResumableAttempt({ attemptId: 159, questionCount: 4, remainingMs: 60 * 60 * 1000, title: "Responding to events" })).toEqual(expect.objectContaining({
        deadline: "期限まであと 1 時間",
        isUrgent: false,
      }))
    })
  })
})

describe("getHourInTimeZone", () => {
  describe("正常系", () => {
    it("ユーザーのタイムゾーンの時（0〜23）を返す", () => {
      const now = new Date("2026-12-04T09:30:00Z")
      expect(getHourInTimeZone(now, "Asia/Tokyo")).toBe(18)
      expect(getHourInTimeZone(now, "UTC")).toBe(9)
    })
  })

  describe("境界値", () => {
    it("日付の境目は 24 ではなく 0", () => {
      expect(getHourInTimeZone(new Date("2026-12-04T15:00:00Z"), "Asia/Tokyo")).toBe(0)
    })
  })
})

describe("shouldLumiSleep", () => {
  describe("正常系", () => {
    it("今日まだ学んでいなければ、18 時ちょうどから眠る", () => {
      expect(shouldLumiSleep({ hasStudiedToday: false, hour: 18 })).toBe(true)
      expect(shouldLumiSleep({ hasStudiedToday: false, hour: 23 })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("17 時までと、今日学んだ後は眠らない", () => {
      expect(shouldLumiSleep({ hasStudiedToday: false, hour: 17 })).toBe(false)
      expect(shouldLumiSleep({ hasStudiedToday: true, hour: 22 })).toBe(false)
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

describe("describeTodayDetailsLabel", () => {
  describe("正常系", () => {
    it("予定と今週のミッションがあれば、両方と単語の復習を見出しにする", () => {
      expect(describeTodayDetailsLabel({ hasMission: true, hasPlan: true })).toBe("今週の予定・ミッション・単語の復習")
    })

    it("今週のミッションが無ければ、予定と単語の復習を見出しにする", () => {
      expect(describeTodayDetailsLabel({ hasMission: false, hasPlan: true })).toBe("今週の予定と単語の復習")
    })
  })

  describe("異常系", () => {
    it("予定を外した週でも今週の課題が決まっていれば、ミッションと単語の復習を見出しにする", () => {
      expect(describeTodayDetailsLabel({ hasMission: true, hasPlan: false })).toBe("今週のミッションと単語の復習")
    })

    it("予定も今週のミッションも無ければ、単語の復習だけを見出しにする", () => {
      expect(describeTodayDetailsLabel({ hasMission: false, hasPlan: false })).toBe("単語の復習")
    })
  })
})

describe("findResumableAttempt", () => {
  describe("正常系", () => {
    it("API が先に期限が切れる順に返す先頭の挑戦を、server_now から測った期限までの残りと一緒に返す", () => {
      expect(findResumableAttempt({
        attempts: [buildInProgressAttempt(42, "2026-12-04T05:30:00.000Z"), buildInProgressAttempt(43, "2026-12-04T20:00:00.000Z")],
        server_now: SERVER_NOW,
      })).toEqual({ attemptId: 42, questionCount: 4, remainingMs: 2.5 * 60 * 60 * 1000, title: "Passage 42" })
    })
  })

  describe("異常系", () => {
    it("挑戦中が無ければ null", () => {
      expect(findResumableAttempt({ attempts: [], server_now: SERVER_NOW })).toBeNull()
    })
  })
})
