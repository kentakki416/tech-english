import { act, fireEvent, render, screen } from "@testing-library/react"

import { DetailedAnalytics } from "@/components/features/learning-record/DetailedAnalytics"
import type { DetailedAnalytics as DetailedAnalyticsData } from "@/features/learning-record/detailed-analytics"

import { findObservedElements, notifyVisibleRatios, stubIntersectionObserver } from "../../../helpers/fake-intersection-observer"

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }))

vi.mock("@/libs/event-tracker", () => ({ trackEvent }))

// Next.js の Link は App Router の中でしか移らないので、押しても移らない a に置き換える
vi.mock("next/link", () => ({
  default: ({ children, onClick, ...props }: React.ComponentProps<"a">) => (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event)
        event.preventDefault()
      }}
    >
      {children}
    </a>
  ),
}))

const TYPE_ACCURACY = [
  { accuracy_percent: 80, correct_count: 4, question_count: 5, type: "main_idea" as const },
  { accuracy_percent: 50, correct_count: 1, question_count: 2, type: "inference" as const },
]

/**
 * 詳しい分析の値を作る。canSee で見られるか（false なら見本として扱われる）を決める
 */
const buildAnalytics = (canSee: boolean): DetailedAnalyticsData => ({
  can_see_detailed_analytics: canSee,
  missed_question_count: 1,
  missed_questions: [{
    attempt_id: 31,
    is_passage_published: true,
    passage_id: 4,
    passage_title: "Synchronizing with Effects",
    prompt: "What is the main purpose of this passage?",
    question_id: 12,
    question_type: "main_idea",
    study_date: "2026-12-10",
  }],
  reading_speed_weeks: [{ end: "2026-12-13", start: "2026-12-07", words_per_minute: 110 }],
  tag_accuracy: [
    { accuracy_percent: 80, correct_count: 4, question_count: 5, tag_id: 1, tag_name: "React" },
    { accuracy_percent: 50, correct_count: 2, question_count: 4, tag_id: 2, tag_name: "Kubernetes" },
  ],
  weakest_tag_id: 2,
})

const UPSELL_PROPERTIES = { feature: "can_see_detailed_analytics", surface: "analytics_teaser" }

beforeEach(() => {
  stubIntersectionObserver()
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  trackEvent.mockReset()
})

describe("DetailedAnalytics", () => {
  describe("正常系", () => {
    it("見られる人には、設問の種類別の下に技術タグ別・読む速さ・間違えたままの設問を出し、設問から結果の頁のその設問の解説へ、「もう一度解く」から問題の頁へ移れる", () => {
      render(<DetailedAnalytics analytics={buildAnalytics(true)} typeAccuracy={TYPE_ACCURACY} weakestQuestionType="inference" />)

      expect(screen.getAllByRole("heading").map(heading => heading.textContent)).toEqual([
        "詳しい分析",
        "設問の種類別の正答率",
        "技術タグ別の正答率",
        "読む速さの推移",
        "間違えたままの設問",
      ])
      expect(screen.getByText("Kubernetes の英文の正答率が一番低いです。")).toBeTruthy()
      expect(screen.getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(["/attempts/31/result#question-12", "/passages/4"])
      expect(screen.getByRole("link", { name: "Synchronizing with Effects をもう一度解く" }).textContent).toBe("もう一度解く")
      expect(findObservedElements()).toEqual([])
    })

    it("間違えたままの設問の設問文と問題の題のバッククォートで囲んだ英語はコードの見た目にし、「もう一度解く」の読み上げの名前からはバッククォートを外す", () => {
      const analytics = buildAnalytics(true)
      render(
        <DetailedAnalytics
          analytics={{
            ...analytics,
            missed_questions: [{ ...analytics.missed_questions[0], passage_title: "Constraint Checking in `UPDATE` Statements", prompt: "Why does the example `UPDATE` fail?" }],
          }}
          typeAccuracy={TYPE_ACCURACY}
          weakestQuestionType="inference"
        />,
      )

      expect(screen.getAllByText("UPDATE").map(element => element.tagName)).toEqual(["CODE", "CODE"])
      expect(screen.getByRole("link", { name: /^Why does the example UPDATE fail\?/ })).toBeTruthy()
      expect(screen.getByRole("link", { name: "Constraint Checking in UPDATE Statements をもう一度解く" })).toBeTruthy()
    })

    it("見られない人には、設問の種類別だけを読ませ、見本は読み上げにも Tab にも出さずに、見本であることを添えた Pro の案内を重ねる", () => {
      render(<DetailedAnalytics analytics={buildAnalytics(false)} typeAccuracy={TYPE_ACCURACY} weakestQuestionType="inference" />)

      expect(screen.getAllByRole("heading").map(heading => heading.textContent)).toEqual(["詳しい分析", "設問の種類別の正答率"])
      expect(screen.queryByText("Kubernetes の英文の正答率が一番低いです。", { ignore: "[aria-hidden] *" })).toBeNull()
      expect(screen.queryByText("下は見本で、あなたの記録ではありません。")).not.toBeNull()
      expect(screen.getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])).toEqual([
        ["Pro プランを見る", "/settings/plan?from=analytics_teaser"],
      ])
    })

    it("見られない人に、Pro の案内の半分以上が 1 秒以上画面に入ったら、見えたことを 1 回だけ送る", () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      render(<DetailedAnalytics analytics={buildAnalytics(false)} typeAccuracy={TYPE_ACCURACY} weakestQuestionType={null} />)

      expect(findObservedElements().map(element => element.textContent)).toEqual([expect.stringContaining("Pro プランを見る")])
      notifyVisibleRatios(0.4)
      act(() => vi.advanceTimersByTime(5000))
      expect(trackEvent).not.toHaveBeenCalled()

      notifyVisibleRatios(0.5)
      act(() => vi.advanceTimersByTime(1000))
      notifyVisibleRatios(0)
      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(5000))

      expect(trackEvent.mock.calls).toEqual([[{ name: "upsell_impression", properties: UPSELL_PROPERTIES }]])
    })

    it("見られない人が Pro の案内を押すと、押したことを送る", () => {
      render(<DetailedAnalytics analytics={buildAnalytics(false)} typeAccuracy={TYPE_ACCURACY} weakestQuestionType={null} />)

      fireEvent.click(screen.getByRole("link", { name: "Pro プランを見る" }))

      expect(trackEvent).toHaveBeenCalledWith({ name: "upsell_click", properties: { ...UPSELL_PROPERTIES, cta: "plan_page" } })
    })
  })

  describe("異常系", () => {
    it("公開を終えた問題の設問には「もう一度解く」を出さず、解説へのリンクだけを出す", () => {
      const analytics = buildAnalytics(true)
      const unpublished: DetailedAnalyticsData = {
        ...analytics,
        missed_questions: analytics.missed_questions.map(item => ({ ...item, is_passage_published: false })),
      }

      render(<DetailedAnalytics analytics={unpublished} typeAccuracy={TYPE_ACCURACY} weakestQuestionType={null} />)

      expect(screen.getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(["/attempts/31/result#question-12"])
    })

    it("分析を読めなかったら、設問の種類別の下にそのことを出し、Pro の案内は出さない", () => {
      render(<DetailedAnalytics analytics={null} typeAccuracy={TYPE_ACCURACY} weakestQuestionType={null} />)

      expect(screen.getByText(/読み込めませんでした/)).toBeTruthy()
      expect(screen.queryByRole("link")).toBeNull()
      expect(screen.getAllByRole("heading").map(heading => heading.textContent)).toEqual(["詳しい分析", "設問の種類別の正答率"])
    })

    it("見られる人で記録が無ければ、それぞれの区画に記録の付け方を出し、設問のリンクは出さない", () => {
      const analytics: DetailedAnalyticsData = {
        ...buildAnalytics(true),
        missed_question_count: 0,
        missed_questions: [],
        reading_speed_weeks: [{ end: "2026-12-13", start: "2026-12-07", words_per_minute: null }],
        tag_accuracy: [],
        weakest_tag_id: null,
      }

      render(<DetailedAnalytics analytics={analytics} typeAccuracy={TYPE_ACCURACY} weakestQuestionType={null} />)

      expect(screen.getByText(/技術タグの付いた問題を解くと/)).toBeTruthy()
      expect(screen.getByText(/週ごとの読む速さがここに並びます/)).toBeTruthy()
      expect(screen.getByText(/間違えたままの設問はありません/)).toBeTruthy()
      expect(screen.queryByRole("link")).toBeNull()
    })
  })
})
