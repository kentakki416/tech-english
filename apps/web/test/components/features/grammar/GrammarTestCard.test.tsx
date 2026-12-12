import { fireEvent, render, screen } from "@testing-library/react"

import type { GrammarChapter } from "@repo/api-schema"

import { GrammarTestCard } from "@/components/features/grammar/GrammarTestCard"
import { findGrammarChapter } from "@/features/grammar/grammar-toc"

import { buildGrammarCatalog } from "../../../features/grammar/catalog-fixture"

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }))

vi.mock("@/libs/event-tracker", () => ({ trackEvent }))

/**
 * Next.js の Link は App Router の中でしか移らないので、押しても移らない a に置き換える
 */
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

/**
 * fixture の目次の受動態の章を返す。無ければ throw する
 */
const findPassiveVoiceChapter = (): GrammarChapter => {
  const found = findGrammarChapter(buildGrammarCatalog(), "passive-voice")
  if (!found) throw new Error("目次に passive-voice が無い")
  return found.chapter
}

afterEach(() => {
  trackEvent.mockReset()
})

describe("GrammarTestCard", () => {
  describe("正常系", () => {
    it("鍵の無い章は、章末テストへのボタンを出す", () => {
      render(<GrammarTestCard chapter={findPassiveVoiceChapter()} test={null} />)

      expect(screen.getByRole("link").getAttribute("href")).toBe("/grammar/passive-voice/test")
      expect(screen.queryByText("章末テストは Pro で受けられます")).toBeNull()
    })

    it("鍵の章は、章末テストへのボタンの代わりに Pro で受けられることと「Pro プランを見る」を出し、押すと upsell_click を送る（upsell_impression は送らない）", () => {
      render(<GrammarTestCard isLocked chapter={findPassiveVoiceChapter()} test={null} />)

      expect(screen.getByText("章末テストは Pro で受けられます")).toBeTruthy()
      expect(screen.getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])).toEqual([["Pro プランを見る", "/settings/plan?from=locked_chapter"]])

      fireEvent.click(screen.getByRole("link", { name: "Pro プランを見る" }))

      expect(trackEvent.mock.calls).toEqual([[{ name: "upsell_click", properties: { cta: "plan_page", feature: "grammar_chapter_locked", surface: "locked_chapter" } }]])
    })
  })
})
