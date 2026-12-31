import { render, screen } from "@testing-library/react"

import type { GetGrammarProgressResponse, GetGrammarSectionProgressResponse } from "@repo/api-schema"

import { GrammarSectionAdSlot } from "@/components/features/grammar/GrammarSectionAdSlot"
import { GrammarSolvingScope, useReportGrammarSolving } from "@/components/features/grammar/GrammarSolvingScope"
import { loadSectionLearnerState, type SectionLearnerState } from "@/features/grammar/load-section-learner"

vi.mock("@/components/features/ad/AdSlot", () => ({ AdSlot: ({ placement }: { placement: string }) => <div data-placement={placement} data-testid="ad-slot" /> }))
vi.mock("@/features/grammar/load-section-learner", () => ({ loadSectionLearnerState: vi.fn() }))

/**
 * locked_chapter_keys（今のプランで問題に鍵がかかる章）と、節を完了した日時（completedAt）だけを決めた、ログインしている人の節の画面の状態を作る
 */
const buildSignedInLearner = ({ completedAt = "2026-12-01T00:00:00.000Z", lockedChapterKeys }: {
  completedAt?: string | null
  lockedChapterKeys: string[]
}): SectionLearnerState => ({
  learnerId: 1,
  progress: { locked_chapter_keys: lockedChapterKeys } as GetGrammarProgressResponse,
  sectionProgress: { completed_at: completedAt } as GetGrammarSectionProgressResponse,
  status: "signed_in",
  timeZone: "Asia/Tokyo",
  xpTotal: null,
})

/**
 * 確認問題の区画の代わりに、解いている最中か（isSolving）を画面に知らせる
 */
function SolvingReporter({ isSolving }: { isSolving: boolean }) {
  useReportGrammarSolving(isSolving)
  return null
}

describe("GrammarSectionAdSlot", () => {
  describe("正常系", () => {
    it("鍵の無い章の完了した節では、節の頁の末尾の広告の枠を置く", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue(buildSignedInLearner({ lockedChapterKeys: ["relative-clauses"] }))

      render(await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" }))

      expect(screen.getByTestId("ad-slot").dataset.placement).toBe("grammar_chapter_end")
    })

    it("進みを読めなかったときも枠を置く（出すかは AdSlot がプランで決める）", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue({ status: "unavailable" })

      render(await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" }))

      expect(screen.getByTestId("ad-slot")).toBeTruthy()
    })

    it("確認問題を解き終えたと知らされたら枠を出し、もう一度解き始めたら消す", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue(buildSignedInLearner({ completedAt: null, lockedChapterKeys: [] }))
      const adSlot = await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" })

      const { rerender } = render(<GrammarSolvingScope><SolvingReporter isSolving={false} />{adSlot}</GrammarSolvingScope>)
      expect(screen.getByTestId("ad-slot")).toBeTruthy()

      rerender(<GrammarSolvingScope><SolvingReporter isSolving />{adSlot}</GrammarSolvingScope>)
      expect(screen.queryByTestId("ad-slot")).toBeNull()
    })
  })

  describe("異常系", () => {
    it("ログインしていなければ、何も描かない", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue({ status: "signed_out" })

      const { container } = render(await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" }))

      expect(container.innerHTML).toBe("")
    })

    it("api が鍵をかけると返した章では、何も描かない", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue(buildSignedInLearner({ lockedChapterKeys: ["passive-voice"] }))

      const { container } = render(await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" }))

      expect(container.innerHTML).toBe("")
    })

    it("まだ完了していない節は、確認問題の区画が知らせる前から解いている最中として何も描かない", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue(buildSignedInLearner({ completedAt: null, lockedChapterKeys: [] }))

      const { container } = render(await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" }))

      expect(container.innerHTML).toBe("")
    })
  })
})
