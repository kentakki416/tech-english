import { render, screen, within } from "@testing-library/react"

import { CharacterProposalGallery } from "@/components/features/design-gallery/CharacterProposalGallery"
import { DesignGalleryToc } from "@/components/features/design-gallery/DesignGalleryToc"
import { EFFECT_SAMPLES } from "@/components/features/design-gallery/effect-samples"
import { EffectGallery } from "@/components/features/design-gallery/EffectGallery"
import { LumiPoseGallery } from "@/components/features/design-gallery/LumiPoseGallery"
import { LUMI_POSES } from "@/components/ui/lumi-poses"

/**
 * jsdom は matchMedia を持たない。演出の数え上げは動きを減らす設定を読むので、減らさない設定として置く
 */
beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => undefined,
    matches: false,
    media: query,
    removeEventListener: () => undefined,
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

/**
 * デザインの頁と同じ順に、目次と 3 つの区画を描く
 */
const renderDesignGallery = () => render(
  <>
    <DesignGalleryToc />
    <LumiPoseGallery />
    <CharacterProposalGallery />
    <EffectGallery />
  </>,
)

describe("DesignGalleryToc", () => {
  describe("正常系", () => {
    it("区画と育つ相棒の案の組と、ルミのポーズ・演出の部品の見本 1 つずつへのリンクを並べる", () => {
      renderDesignGallery()

      const toc = within(screen.getByRole("navigation", { name: "目次" }))
      for (const title of ["ルミのポーズ", "キャラクターの案", "育つ相棒の案", "演出の部品"]) {
        expect(toc.getByRole("link", { name: title })).toBeTruthy()
      }
      for (const pose of LUMI_POSES) {
        expect(toc.getByRole("link", { name: pose })).toBeTruthy()
      }
      for (const sample of EFFECT_SAMPLES) {
        expect(toc.getByRole("link", { name: sample.title })).toBeTruthy()
      }
    })

    it("目次のリンクの行き先がすべてページにあり、区画のリンクはその区画の見出しを持つ要素へ移る", () => {
      renderDesignGallery()

      const links = within(screen.getByRole("navigation", { name: "目次" })).getAllByRole("link")
      for (const link of links) {
        const targetId = link.getAttribute("href")?.replace(/^#/, "") ?? ""
        expect(document.getElementById(targetId), `${link.textContent} の行き先 #${targetId}`).not.toBeNull()
      }
      const effectSectionId = screen.getByRole("link", { name: "演出の部品" }).getAttribute("href")?.replace(/^#/, "") ?? ""
      expect(within(document.getElementById(effectSectionId) as HTMLElement).getByRole("heading", { level: 2, name: "演出の部品" })).toBeTruthy()
    })
  })
})
