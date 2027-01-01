import { render, screen, within } from "@testing-library/react"

import type { CompletedPathTile } from "@repo/api-schema"

import { SectionCompletePanel } from "@/components/features/grammar/SectionCompletePanel"
import type { CompletedResult } from "@/components/features/grammar/use-exercise-session"

vi.mock("@/libs/sound-effects", () => ({
  useSoundEffects: () => ({ isEnabled: true, playChime: vi.fn(), playChoice: vi.fn(), playFlip: vi.fn(), toggleSoundEnabled: vi.fn() }),
}))

const TILE: CompletedPathTile = { is_unit_completed: false, key: "passive-voice.basics", title: "受動態の基本", unit_title: "受動態", was_stranded: false }

const NEXT_SECTION = { href: "/grammar/passive-voice/tenses-and-modals", label: "次の節へ" }

/**
 * SectionCompletePanel を、設問 1 問の節を初めて完了した（5 XP・300 秒）結果で描く。completedTiles は埋めたマスで、次が採点済みの章末テストか・次へ進むリンク・次の節の名前は引数で変える
 */
const renderPanel = (completedTiles: CompletedPathTile[], { isNextGradedTest = false, next = NEXT_SECTION, nextUpLabel = "1-2 時制と助動詞の付いた受動態" } = {}) => {
  const result: CompletedResult = {
    activeSeconds: 300,
    isFirstCompletion: true,
    rewards: {
      level_up: null,
      path: { completed_tiles: completedTiles },
      streak: { current: 1, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] },
      weekly_mission: null,
      xp: { breakdown: [{ amount: 5, count: 1, kind: "grammar_section_completed" }], earned: 5 },
    },
    status: "completed",
  }
  return render(
    <SectionCompletePanel
      exerciseKeys={["q1"]}
      isNextGradedTest={isNextGradedTest}
      next={next}
      nextUp={{ label: nextUpLabel, minutes: 9 }}
      records={[]}
      result={result}
      sectionLabel="1-1"
      sectionMinutes={9}
      xpTotalAfterCompletion={null}
    />,
  )
}

/**
 * リンクが 640px 未満で張り付く区画（max-sm:sticky のクラスを持つ要素）の中にあればその区画を、外なら null を返す。
 * jsdom はメディアクエリを効かせず、640px 以上で出すボタンも同時に描くので、同じ名前のリンクをこれで見分ける
 */
const findStickyBar = (link: HTMLElement): HTMLElement | null => link.closest("[class*='max-sm:sticky']")

beforeEach(() => {
  // jsdom は matchMedia と scrollIntoView を持たない
  vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: () => undefined, matches: true, media: query, removeEventListener: () => undefined }))
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("SectionCompletePanel", () => {
  describe("正常系", () => {
    it("マスを埋めた完了は、640px 未満で、カードの中のボタンの行を隠し、次の節（左）とボードに戻る（右）を下のタブの上に張り付く区画に並べる", () => {
      renderPanel([TILE])

      const links = screen.getAllByRole("link", { name: "ボードに戻る" })
      const bar = links.map(findStickyBar).find(element => element !== null)
      if (!bar) throw new Error("ボードに戻るが張り付く区画の中に無い")
      expect(bar.classList.contains("max-sm:bottom-[calc(var(--nav-bar-h)+1px+env(safe-area-inset-bottom))]")).toBe(true)
      expect(bar.classList.contains("sm:hidden")).toBe(true)
      expect(within(bar).getAllByRole("link").map(link => link.textContent)).toEqual(["次の節へ", "ボードに戻る"])
      const rowInCard = links.find(link => findStickyBar(link) === null)?.parentElement
      expect(rowInCard?.classList.contains("max-sm:hidden")).toBe(true)
    })

    it("マスが埋まらない完了は、張り付く区画を出さず、次の節へを区画の中に 1 つだけ出す", () => {
      renderPanel([])

      const links = screen.getAllByRole("link", { name: "次の節へ" })
      expect(links).toHaveLength(1)
      expect(findStickyBar(links[0])).toBeNull()
      expect(links[0].parentElement?.classList.contains("max-sm:hidden")).toBe(false)
      expect(screen.queryByRole("link", { name: "ボードに戻る" })).toBeNull()
    })

    it("マスを埋めた完了で次が採点済みの章末テストなら、張り付く区画にもカードの中にもボードに戻るだけを出し、次の一言も出さない", () => {
      renderPanel([{ ...TILE, is_unit_completed: true }], { isNextGradedTest: true, next: { href: "/grammar/passive-voice/test", label: "章末テストへ" } })

      expect(screen.queryByRole("link", { name: "章末テストへ" })).toBeNull()
      const bar = screen.getAllByRole("link", { name: "ボードに戻る" }).map(findStickyBar).find(element => element !== null)
      if (!bar) throw new Error("ボードに戻るが張り付く区画の中に無い")
      expect(within(bar).getAllByRole("link").map(link => link.textContent)).toEqual(["ボードに戻る"])
      expect(screen.queryByText(/^次は/)).toBeNull()
    })

    it("次の節の案内の語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      renderPanel([], { nextUpLabel: "13-2 前置詞 + -ing ── before -ing・by -ing・without -ing" })

      const words = screen.getAllByText("-ing")
      expect(words.map(word => [word.closest("strong") !== null, word.classList.contains("whitespace-nowrap")])).toEqual([
        [true, true],
        [true, true],
        [true, true],
        [true, true],
      ])
      expect(words[0].closest("p")?.textContent).toBe("次は 13-2 前置詞 + -ing ── before -ing・by -ing・without -ing（約\u00a09\u00a0分）")
    })
  })
})
