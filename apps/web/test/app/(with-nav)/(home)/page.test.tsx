import { render, screen, within } from "@testing-library/react"
import { redirect } from "next/navigation"

import type { GetLearningPathResponse, GetUserPlanResponse, GetUserResponse, GetUserStatsResponse, GetVocabularySummaryResponse } from "@repo/api-schema"

import HomePage from "@/app/(with-nav)/(home)/page"
import type { HomePrimaryAction } from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { pathApi } from "@/features/path/path.api"
import { getUserPlan } from "@/features/plan/get-user-plan"
import { getUser } from "@/features/user/get-user"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { ApiClientError } from "@/libs/api-client"

vi.mock("@/components/features/ad/AdSlot", () => ({ AdSlot: ({ placement }: { placement: string }) => <div data-placement={placement} data-testid="ad-slot" /> }))
vi.mock("@/components/features/home/TodayPanel", () => ({ TodayPanel: () => null }))
vi.mock("@/components/features/path/PathBoard", () => ({
  PathBoard: ({ lumiPose, primaryAction }: { lumiPose: string, primaryAction: HomePrimaryAction }) => (
    <div data-caption={primaryAction.caption} data-heading={primaryAction.heading} data-label={primaryAction.label} data-lumi-pose={lumiPose} data-testid="path-board" />
  ),
}))
vi.mock("@/features/attempt/attempt.api", () => ({
  attemptApi: { getInProgressList: vi.fn(async () => ({ attempts: [], server_now: "2026-12-06T13:00:00.000Z" })) },
}))
vi.mock("@/features/learning-record/get-user-stats", () => ({ getUserStats: vi.fn() }))
vi.mock("@/features/path/path.api", () => ({ pathApi: { get: vi.fn() } }))
vi.mock("@/features/plan/get-user-plan", () => ({ getUserPlan: vi.fn() }))
vi.mock("@/features/user/get-user", () => ({ getUser: vi.fn() }))
vi.mock("@/features/vocabulary/vocabulary.api", () => ({ vocabularyApi: { getSummary: vi.fn() } }))

/**
 * 東京の 22 時。今日まだ学習していなければ、タイムゾーンが分かるときはルミが眠そうにする時刻
 */
const TOKYO_NIGHT = new Date("2026-12-06T13:00:00.000Z")

/**
 * 東京の 2026-12-06 01:00。UTC ではまだ 2026-12-05
 */
const TOKYO_AFTER_MIDNIGHT = new Date("2026-12-05T16:00:00.000Z")

const STATS = {
  goal: null,
  has_study_record: false,
  no_assist: { accuracy_percent: null, correct_count: 0, question_count: 0 },
  recent_attempts: [],
  streak: {
    current: 0,
    longest: 0,
    milestones: [],
    recent_days: [{ date: "2026-12-06", has_studied: false, is_rescued: false }],
    rescue_earn_interval_days: 7,
    rescues_available: 0,
    rescues_max: 2,
  },
  today: "2026-12-06",
  totals: { accuracy_percent: null, attempt_count: 0, correct_count: 0, passage_count: 0, question_count: 0, study_seconds: 0 },
  type_accuracy: [],
  weakest_question_type: null,
  weekly_mission: null,
  weekly_plan: null,
  xp: { level: { current: 1, progress_xp: 0, remaining_xp: 20 }, this_week: 0, total: 0 },
} satisfies GetUserStatsResponse

const PATH = {
  current_tile_key: "passive-voice.basics",
  is_completed: false,
  pending_celebration_tile_keys: [],
  units: [{
    chapter_key: "passive-voice",
    completed_tile_count: 0,
    description: "される側を主語にする文",
    is_completed: false,
    key: "passive-voice",
    order: 1,
    tiles: [{
      completed_at: null,
      key: "passive-voice.basics",
      kind: "grammar_section",
      minutes: 9,
      state: "current",
      target: { section_key: "passive-voice.basics", section_type: "read", type: "grammar_section" },
      title: "受動態の基本",
    }],
    title: "受動態",
  }],
} satisfies GetLearningPathResponse

/**
 * 1 つ目のマスを東京の 2026-12-06 00:30（UTC ではまだ 2026-12-05）に埋め、2 つ目が現在地のパス
 */
const PATH_ADVANCED_AFTER_TOKYO_MIDNIGHT = {
  ...PATH,
  current_tile_key: "passive-voice.by-phrase",
  units: [{
    ...PATH.units[0],
    completed_tile_count: 1,
    tiles: [
      { ...PATH.units[0].tiles[0], completed_at: "2026-12-05T15:30:00.000Z", state: "completed" },
      {
        completed_at: null,
        key: "passive-voice.by-phrase",
        kind: "grammar_section",
        minutes: 8,
        state: "current",
        target: { section_key: "passive-voice.by-phrase", section_type: "read", type: "grammar_section" },
        title: "by で動作主を示す",
      },
    ],
  }],
} satisfies GetLearningPathResponse

/**
 * PATH_ADVANCED_AFTER_TOKYO_MIDNIGHT のマスを埋めた日（東京の 2026-12-06）に学習した記録
 */
const STATS_STUDIED_TODAY = {
  ...STATS,
  streak: { ...STATS.streak, current: 1, recent_days: [{ date: "2026-12-06", has_studied: true, is_rescued: false }] },
} satisfies GetUserStatsResponse

const VOCABULARY_SUMMARY = {
  blocking_limits: { vocabulary_cards: null, vocabulary_daily_reviews: null },
  due_count: 0,
  learning_count: 0,
  mastered_count: 0,
  new_count: 0,
  new_words_resume_tomorrow: false,
  next_due_date: null,
  today_new_count: 0,
  today_review_count: 0,
  usage: { vocabulary_cards: { limit: 200, remaining: 200, used: 0 }, vocabulary_daily_reviews: { limit: 20, remaining: 20, used: 0 } },
} satisfies GetVocabularySummaryResponse

const USER = {
  id: 1,
  avatar_url: null,
  email: "alice@example.com",
  name: "alice",
  timezone: "Asia/Tokyo",
  created_at: "2026-12-01T00:00:00.000Z",
} satisfies GetUserResponse

/**
 * 全員 Pro の期間（東京の 2027-02-01 00:00 まで）だけで Pro の人のプラン。終わりの知らせはまだ出さない
 */
const PROMO_ONLY_PRO_PLAN = {
  checkout: { block_reason: "promo_period", can_start: false, is_yearly_trial_available: true, promo_ends_at: "2027-01-31T15:00:00.000Z" },
  ends_at: "2027-01-31T15:00:00.000Z",
  entitlements: {
    can_change_playback_rate: true,
    can_follow_highlight: true,
    can_play_by_paragraph: true,
    can_practice_all_grammar_chapters: true,
    can_see_detailed_analytics: true,
    daily_new_passage_limit: null,
    should_show_ads: false,
    vocabulary_card_limit: null,
    vocabulary_daily_review_limit: null,
  },
  is_promo_pro: true,
  plan: "pro",
  plans: [],
  should_show_promo_ending_notice: false,
  should_show_trial_ending_notice: false,
  subscription: null,
  usage: { daily_new_passages: { limit: null, used: 0 } },
} satisfies GetUserPlanResponse

const PROMO_ENDING_MESSAGE = "公開記念で全員が Pro を使える期間は、2027年2月1日 00:00 までです。過ぎると自動で Free に戻ります"

/**
 * 年額の無料体験中（東京の 2027-01-08 14:32 に終わる）で、api が体験の終わりの知らせを出すとした人のプラン
 */
const TRIAL_ENDING_PLAN = {
  ...PROMO_ONLY_PRO_PLAN,
  checkout: { block_reason: "subscription_ongoing", can_start: false, is_yearly_trial_available: false, promo_ends_at: null },
  ends_at: "2027-01-09T05:32:00.000Z",
  is_promo_pro: false,
  should_show_trial_ending_notice: true,
  subscription: { cancel_at_period_end: false, current_period_ends_at: "2027-01-08T05:32:00.000Z", interval: "year", status: "trialing", trial_ends_at: "2027-01-08T05:32:00.000Z" },
} satisfies GetUserPlanResponse

const TRIAL_ENDING_MESSAGE = "無料体験は 2027年1月8日 14:32 に終わり、年額 7,800\u00a0円（税込）を請求します。続けない場合は、それまでに解約してください"

describe("HomePage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: TOKYO_NIGHT, toFake: ["Date"] })
    vi.mocked(getUserStats).mockResolvedValue(STATS)
    vi.mocked(pathApi.get).mockResolvedValue(PATH)
    vi.mocked(getUserPlan).mockResolvedValue(PROMO_ONLY_PRO_PLAN)
    vi.mocked(vocabularyApi.getSummary).mockResolvedValue(VOCABULARY_SUMMARY)
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe("正常系", () => {
    it("今日まだ学習していない夜は、ユーザーのタイムゾーンで夜と分かればルミを眠そうにする", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)

      render(await HomePage())

      expect(screen.getByTestId("path-board").dataset.lumiPose).toBe("sleepy")
    })

    // マスを埋めた時刻は UTC では前の日。開いた時刻を、UTC でも同じ日の夜と、UTC ではまだ前の日の深夜の 2 つにし、
    // 今日の日付かマスの日付を UTC で求めると、どちらかで落ちるようにする
    it.each([
      ["夜", TOKYO_NIGHT],
      ["深夜 0 時過ぎ", TOKYO_AFTER_MIDNIGHT],
    ] as const)("ユーザーのタイムゾーン（東京）で今日埋めたマスがあれば、東京の%sに開いても、単語の復習が残るボードのカードは今日のマスを終えたことと残りの復習の枚数を出す", async (_timeLabel, now) => {
      vi.setSystemTime(now)
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(getUserStats).mockResolvedValue(STATS_STUDIED_TODAY)
      vi.mocked(pathApi.get).mockResolvedValue(PATH_ADVANCED_AFTER_TOKYO_MIDNIGHT)
      vi.mocked(vocabularyApi.getSummary).mockResolvedValue({ ...VOCABULARY_SUMMARY, due_count: 5, today_review_count: 5 })

      render(await HomePage())

      const board = screen.getByTestId("path-board")
      expect(board.dataset.heading).toBe("今日のマスは終わりました")
      expect(board.dataset.caption).toBe("単語の復習が 5\u00a0枚残っています")
      expect(board.dataset.label).toBe("もう 1 マス進める")
    })

    it("広告の枠を、読み上げと Tab の順でボードより後に置く", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)

      render(await HomePage())

      const adSlot = screen.getByTestId("ad-slot")
      expect(adSlot.dataset.placement).toBe("home_aside")
      expect(screen.getByTestId("path-board").compareDocumentPosition(adSlot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it("ボードでジャンプの演出を見せるときは、広告の枠を置かない", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(pathApi.get).mockResolvedValue({ ...PATH, pending_celebration_tile_keys: ["passive-voice.basics"] })

      render(await HomePage())

      expect(screen.queryByTestId("ad-slot")).toBeNull()
    })

    it("api が全員 Pro の期間の終わりの知らせを出すとしたら、画面の下の知らせに、終わる日時（ユーザーのタイムゾーン）とプランの画面へのリンクを出す", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(getUserPlan).mockResolvedValue({ ...PROMO_ONLY_PRO_PLAN, should_show_promo_ending_notice: true })

      render(await HomePage())

      const notice = screen.getByRole("status")
      expect(notice.textContent).toContain(PROMO_ENDING_MESSAGE)
      expect(within(notice).getByRole("link", { name: "プランを見る" }).getAttribute("href")).toBe("/settings/plan?from=promo_ending_notice")
      expect(screen.getByTestId("path-board").compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it("同じ期間の終わりを知らせた後なら、終わりの知らせを出さない", async () => {
      window.localStorage.setItem("tech-english:promo-ending-notice", PROMO_ONLY_PRO_PLAN.ends_at)
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(getUserPlan).mockResolvedValue({ ...PROMO_ONLY_PRO_PLAN, should_show_promo_ending_notice: true })

      render(await HomePage())

      expect(screen.queryByRole("status")).toBeNull()
    })

    it("救済が効いた後なら、終わりの知らせを出すとされても、救済の知らせだけを出す", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(getUserStats).mockResolvedValue({
        ...STATS,
        streak: {
          ...STATS.streak,
          current: 2,
          recent_days: [
            { date: "2026-12-05", has_studied: false, is_rescued: true },
            { date: "2026-12-06", has_studied: true, is_rescued: false },
          ],
        },
      })
      vi.mocked(getUserPlan).mockResolvedValue({ ...PROMO_ONLY_PRO_PLAN, should_show_promo_ending_notice: true })

      render(await HomePage())

      const notice = screen.getByRole("status")
      expect(notice.textContent).toContain("連続日数をつなぎました")
      expect(notice.textContent).not.toContain(PROMO_ENDING_MESSAGE)
      expect(screen.queryByRole("link", { name: "プランを見る" })).toBeNull()
    })

    it("api が無料体験の終わりの知らせを出すとしたら、画面の下の知らせに、体験の終わる日時（ユーザーのタイムゾーン）・請求する金額とプランの画面へのリンクを出す", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(getUserPlan).mockResolvedValue(TRIAL_ENDING_PLAN)

      render(await HomePage())

      const notice = screen.getByRole("status")
      expect(notice.textContent).toContain(TRIAL_ENDING_MESSAGE)
      expect(within(notice).getByRole("link", { name: "プランを見る" }).getAttribute("href")).toBe("/settings/plan?from=trial_ending_notice")
    })

    it("同じ体験の終わりを知らせた後なら、無料体験の終わりの知らせを出さない", async () => {
      window.localStorage.setItem("tech-english:trial-ending-notice", TRIAL_ENDING_PLAN.subscription.trial_ends_at)
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(getUserPlan).mockResolvedValue(TRIAL_ENDING_PLAN)

      render(await HomePage())

      expect(screen.queryByRole("status")).toBeNull()
    })

    it("救済が効いた後なら、無料体験の終わりの知らせを出すとされても、救済の知らせだけを出す", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(getUserStats).mockResolvedValue({
        ...STATS,
        streak: {
          ...STATS.streak,
          current: 2,
          recent_days: [
            { date: "2026-12-05", has_studied: false, is_rescued: true },
            { date: "2026-12-06", has_studied: true, is_rescued: false },
          ],
        },
      })
      vi.mocked(getUserPlan).mockResolvedValue(TRIAL_ENDING_PLAN)

      render(await HomePage())

      const notice = screen.getByRole("status")
      expect(notice.textContent).toContain("連続日数をつなぎました")
      expect(notice.textContent).not.toContain(TRIAL_ENDING_MESSAGE)
    })

    it("api が終わりの知らせを出さないとしたら、全員 Pro の期間だけで Pro でも知らせを出さない", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)

      render(await HomePage())

      expect(screen.queryByRole("status")).toBeNull()
    })
  })

  describe("異常系", () => {
    it("ユーザーを取れない（api が 5xx）ときもボードを出し、ルミは idle にする", async () => {
      vi.mocked(getUser).mockRejectedValue(new ApiClientError(503))

      render(await HomePage())

      expect(screen.getByTestId("path-board").dataset.lumiPose).toBe("idle")
    })

    it("ユーザーを取れない（api が 5xx）ときは、今日埋めたマスがあっても日付のタイムゾーンが分からないので、今日マスを進めていないとして、ボードのカードで今日の 1 マスを勧める", async () => {
      vi.mocked(getUser).mockRejectedValue(new ApiClientError(503))
      vi.mocked(getUserStats).mockResolvedValue(STATS_STUDIED_TODAY)
      vi.mocked(pathApi.get).mockResolvedValue(PATH_ADVANCED_AFTER_TOKYO_MIDNIGHT)
      vi.mocked(vocabularyApi.getSummary).mockResolvedValue({ ...VOCABULARY_SUMMARY, due_count: 5, today_review_count: 5 })

      render(await HomePage())

      const board = screen.getByTestId("path-board")
      expect(board.dataset.heading).toBe("今日の 1 マスを進めましょう")
      expect(board.dataset.label).toBe("続きから")
    })

    it("プランを取れない（api が 5xx）ときは、終わりの知らせを出さずにボードを出す", async () => {
      vi.mocked(getUser).mockResolvedValue(USER)
      vi.mocked(getUserPlan).mockRejectedValue(new ApiClientError(503))

      render(await HomePage())

      expect(screen.queryByRole("status")).toBeNull()
      expect(screen.getByTestId("path-board")).toBeTruthy()
    })

    it("ユーザーを取れない（api が 5xx）ときは、知らせを出すとされても、日時のタイムゾーンが分からないので出さない", async () => {
      vi.mocked(getUser).mockRejectedValue(new ApiClientError(503))
      vi.mocked(getUserPlan).mockResolvedValue({ ...PROMO_ONLY_PRO_PLAN, should_show_promo_ending_notice: true })

      render(await HomePage())

      expect(screen.queryByRole("status")).toBeNull()
    })

    it("ユーザーの取得がセッション切れでログイン画面へ移そうとしたときは、その移動を止めない", async () => {
      const redirectError = (() => {
        try {
          redirect("/api/auth/session-expired")
        }
        catch (error) {
          return error
        }
      })()
      vi.mocked(getUser).mockRejectedValue(redirectError)

      await expect(HomePage()).rejects.toBe(redirectError)
    })
  })
})
