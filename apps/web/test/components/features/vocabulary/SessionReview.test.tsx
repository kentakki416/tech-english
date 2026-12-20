import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"

import type { GetVocabularySummaryResponse } from "@repo/api-schema"

import { type CardAnswer, SessionReview } from "@/components/features/vocabulary/SessionReview"

import { stubHangingFetch } from "../../../helpers/hanging-fetch"

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

/**
 * 完了の区画の動き・効果音は、今日の残りの数え直しと関わらない
 */
vi.mock("@/components/features/learning-reward/CompletionHero", () => ({ CompletionHero: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock("@/components/features/learning-reward/CompletionStats", () => ({
  CompletionStatCard: () => null,
  CompletionStats: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

/**
 * Free でカードが上限の日に、復習のカードを覚えて 1 枚空いた後の summary（今日の復習は答え終え、新しい単語が 1 語出せる）
 */
const SUMMARY_AFTER_MASTERED: GetVocabularySummaryResponse = {
  blocking_limits: { vocabulary_cards: null, vocabulary_daily_reviews: null },
  due_count: 0,
  learning_count: 199,
  mastered_count: 31,
  new_count: 40,
  new_words_resume_tomorrow: false,
  next_due_date: "2026-12-23",
  today_new_count: 1,
  today_review_count: 0,
  usage: { vocabulary_cards: { limit: 200, remaining: 1, used: 199 }, vocabulary_daily_reviews: { limit: 20, remaining: 19, used: 1 } },
}

/**
 * 見出し語 lemma の、覚えたと答えた答えを、保存の状態 saveStatus で作る
 */
const buildAnswer = (lemma: string, saveStatus: CardAnswer["saveStatus"]): CardAnswer => ({
  activeSeconds: 4,
  clientReviewId: `review-${lemma}`,
  grade: "remembered",
  lemma,
  rewards: null,
  saveStatus,
})

/**
 * fetch を、Route Handler の応答 body と status を返す偽物に差し替え、その fetch のモックを返す
 */
const stubSummaryFetch = (body: unknown, status = 200) => {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

/**
 * 答え answers のふりかえりを、1 回分を始めた時点の今日の残り todayRemainingCount で描く
 */
const renderReview = ({ answers, todayRemainingCount }: { answers: CardAnswer[], todayRemainingCount: number }) => render(
  <SessionReview
    answers={answers}
    cards={[]}
    initialXpTotal={null}
    limitNotice={null}
    todayRemainingCount={todayRemainingCount}
    onRetrySave={vi.fn()}
  />,
)

describe("SessionReview", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("保存が終わると summary で今日の残りを数え直し、覚えて空いた新しい単語があれば、始めた時点の残りが 0 枚でも次の 1 回分へ進むボタンを出す", async () => {
      const fetchMock = stubSummaryFetch(SUMMARY_AFTER_MASTERED)

      renderReview({ answers: [buildAnswer("abort", "saved")], todayRemainingCount: 0 })

      expect(await screen.findAllByRole("button", { name: "次の 1 枚へ" })).toHaveLength(2)
      expect(screen.getByText("今日の残り 1 枚")).toBeTruthy()
      expect(screen.queryByRole("link", { name: "ホームへ" })).toBeNull()
      expect(fetchMock).toHaveBeenCalledWith("/api/vocabulary/summary", expect.anything())
    })

    it("数え直しても今日の残りが 0 枚なら、ホームへのリンクと今日の分の終わりを出す", async () => {
      stubSummaryFetch({ ...SUMMARY_AFTER_MASTERED, today_new_count: 0 })

      renderReview({ answers: [buildAnswer("abort", "saved")], todayRemainingCount: 0 })

      expect(await screen.findAllByRole("link", { name: "ホームへ" })).toHaveLength(2)
      expect(screen.getByText("今日の単語はこれで終わりです")).toBeTruthy()
    })

    it("数え直す間は、ホームへのリンクを出さず、次の 1 回分へ進むボタンを読み込み中にする", () => {
      stubHangingFetch()

      renderReview({ answers: [buildAnswer("abort", "saved")], todayRemainingCount: 0 })

      expect(screen.getAllByRole("button", { name: "読み込んでいます…" })).toHaveLength(2)
      expect(screen.queryByRole("link", { name: "ホームへ" })).toBeNull()
    })

    it("保存中は数え直さず、保存が終わってから数え直す", async () => {
      const fetchMock = stubSummaryFetch(SUMMARY_AFTER_MASTERED)
      const { rerender } = renderReview({ answers: [buildAnswer("abort", "saving")], todayRemainingCount: 0 })

      expect(screen.getAllByRole("button", { name: "保存しています…" })).toHaveLength(2)
      expect(fetchMock).not.toHaveBeenCalled()

      rerender(
        <SessionReview
          answers={[buildAnswer("abort", "saved")]}
          cards={[]}
          initialXpTotal={null}
          limitNotice={null}
          todayRemainingCount={0}
          onRetrySave={vi.fn()}
        />,
      )

      expect(await screen.findAllByRole("button", { name: "次の 1 枚へ" })).toHaveLength(2)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("数え直せなければ、1 回分を始めた時点の今日の残りで出す", async () => {
      stubSummaryFetch({ error: "Failed to fetch vocabulary summary" }, 500)

      renderReview({ answers: [buildAnswer("abort", "saved")], todayRemainingCount: 3 })

      expect(await screen.findAllByRole("button", { name: "次の 3 枚へ" })).toHaveLength(2)
      expect(screen.getByText("今日の残り 3 枚")).toBeTruthy()
    })
  })
})
