import { render, screen } from "@testing-library/react"
import { redirect } from "next/navigation"

import type { GetLearningPathResponse, GetUserResponse, GetUserStatsResponse } from "@repo/api-schema"

import HomePage from "@/app/(with-nav)/(home)/page"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { pathApi } from "@/features/path/path.api"
import { getUser } from "@/features/user/get-user"
import { ApiClientError } from "@/libs/api-client"

vi.mock("@/components/features/ad/AdSlot", () => ({ AdSlot: ({ placement }: { placement: string }) => <div data-placement={placement} data-testid="ad-slot" /> }))
vi.mock("@/components/features/home/TodayPanel", () => ({ TodayPanel: () => null }))
vi.mock("@/components/features/path/PathBoard", () => ({
  PathBoard: ({ lumiPose }: { lumiPose: string }) => <div data-lumi-pose={lumiPose} data-testid="path-board" />,
}))
vi.mock("@/features/attempt/attempt.api", () => ({
  attemptApi: { getInProgressList: vi.fn(async () => ({ attempts: [], server_now: "2026-12-06T13:00:00.000Z" })) },
}))
vi.mock("@/features/learning-record/get-user-stats", () => ({ getUserStats: vi.fn() }))
vi.mock("@/features/path/path.api", () => ({ pathApi: { get: vi.fn() } }))
vi.mock("@/features/user/get-user", () => ({ getUser: vi.fn() }))
vi.mock("@/features/vocabulary/vocabulary.api", () => ({
  vocabularyApi: {
    getSummary: vi.fn(async () => ({
      due_count: 0,
      learning_count: 0,
      mastered_count: 0,
      new_count: 0,
      next_due_date: null,
      today_new_count: 0,
      today_review_count: 0,
      usage: { vocabulary_cards: { limit: 200, used: 0 }, vocabulary_daily_reviews: { limit: 20, used: 0 } },
    })),
  },
}))

/**
 * 東京の 22 時。今日まだ学習していなければ、タイムゾーンが分かるときはルミが眠そうにする時刻
 */
const TOKYO_NIGHT = new Date("2026-12-06T13:00:00.000Z")

const STATS = {
  goal: null,
  no_assist: { accuracy_percent: null, correct_count: 0, question_count: 0 },
  recent_attempts: [],
  streak: {
    current: 0,
    longest: 0,
    recent_days: [{ date: "2026-12-06", has_studied: false, is_rescued: false }],
    rescue_earn_interval_days: 7,
    rescues_available: 0,
    rescues_max: 2,
  },
  today: "2026-12-06",
  totals: { accuracy_percent: null, attempt_count: 0, correct_count: 0, passage_count: 0, question_count: 0, study_seconds: 0 },
  type_accuracy: [],
  weakest_question_type: null,
  weekly_plan: null,
  xp: { this_week: 0, total: 0 },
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

const USER = {
  id: 1,
  avatar_url: null,
  email: "alice@example.com",
  name: "alice",
  timezone: "Asia/Tokyo",
  created_at: "2026-12-01T00:00:00.000Z",
} satisfies GetUserResponse

describe("HomePage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: TOKYO_NIGHT, toFake: ["Date"] })
    vi.mocked(getUserStats).mockResolvedValue(STATS)
    vi.mocked(pathApi.get).mockResolvedValue(PATH)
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
  })

  describe("異常系", () => {
    it("ユーザーを取れない（api が 5xx）ときもボードを出し、ルミは idle にする", async () => {
      vi.mocked(getUser).mockRejectedValue(new ApiClientError(503))

      render(await HomePage())

      expect(screen.getByTestId("path-board").dataset.lumiPose).toBe("idle")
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
