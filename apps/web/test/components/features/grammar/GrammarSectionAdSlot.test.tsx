import { render, screen } from "@testing-library/react"

import type { GetGrammarProgressResponse } from "@repo/api-schema"

import { GrammarSectionAdSlot } from "@/components/features/grammar/GrammarSectionAdSlot"
import { loadSectionLearnerState, type SectionLearnerState } from "@/features/grammar/load-section-learner"

vi.mock("@/components/features/ad/AdSlot", () => ({ AdSlot: ({ placement }: { placement: string }) => <div data-placement={placement} data-testid="ad-slot" /> }))
vi.mock("@/features/grammar/load-section-learner", () => ({ loadSectionLearnerState: vi.fn() }))

/**
 * locked_chapter_keys（今のプランで問題に鍵がかかる章）だけを決めた、ログインしている人の節の頁の状態を作る
 */
const buildSignedInLearner = (lockedChapterKeys: string[]): SectionLearnerState => ({
  learnerId: 1,
  progress: { locked_chapter_keys: lockedChapterKeys } as GetGrammarProgressResponse,
  sectionProgress: {} as Extract<SectionLearnerState, { status: "signed_in" }>["sectionProgress"],
  status: "signed_in",
  timeZone: "Asia/Tokyo",
  xpTotal: null,
})

describe("GrammarSectionAdSlot", () => {
  describe("正常系", () => {
    it("鍵の無い章では、節の頁の末尾の広告の枠を置く", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue(buildSignedInLearner(["relative-clauses"]))

      render(await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" }))

      expect(screen.getByTestId("ad-slot").dataset.placement).toBe("grammar_chapter_end")
    })

    it("進みを読めなかったときも枠を置く（出すかは AdSlot がプランで決める）", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue({ status: "unavailable" })

      render(await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" }))

      expect(screen.getByTestId("ad-slot")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("api が鍵をかけると返した章では、何も描かない", async () => {
      vi.mocked(loadSectionLearnerState).mockResolvedValue(buildSignedInLearner(["passive-voice"]))

      const { container } = render(await GrammarSectionAdSlot({ chapterKey: "passive-voice", sectionKey: "passive-voice.basics" }))

      expect(container.innerHTML).toBe("")
    })
  })
})
