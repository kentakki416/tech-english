import { render, screen, within } from "@testing-library/react"

import { CharacterProposalGallery } from "@/components/features/design-gallery/CharacterProposalGallery"
import { CharacterMotionProvider } from "@/components/ui/character-motion"

const PROPOSAL_IDS = ["hex", "rook", "ping"]

/**
 * 描いた絵（飾りの img）の src のうち、動く版のものを描いた順に返す
 */
const listMotionImageSources = (): string[] => screen.getAllByRole("presentation")
  .map(image => image.getAttribute("src") ?? "")
  .filter(src => src.endsWith("-motion.svg"))

describe("CharacterProposalGallery", () => {
  describe("正常系", () => {
    it("動きを止める設定がオフなら、ルミと案の絵に動く版を出す", () => {
      render(
        <CharacterMotionProvider isStopped={false}>
          <CharacterProposalGallery />
        </CharacterMotionProvider>,
      )

      const motionSources = listMotionImageSources()
      expect(motionSources).toContain("/characters/lumi/lumi-idle-motion.svg")
      for (const id of PROPOSAL_IDS) {
        expect(motionSources).toContain(`/characters/proposals/${id}/${id}-celebrate-motion.svg`)
      }
    })

    it("ルミと並べる札に、以前の案と育つ相棒の案の段階 1 を並べる", () => {
      render(
        <CharacterMotionProvider isStopped={false}>
          <CharacterProposalGallery />
        </CharacterMotionProvider>,
      )

      const lineup = screen.getByRole("heading", { level: 3, name: "ルミと並べる" }).parentElement as HTMLElement
      const lineupSources = within(lineup).getAllByRole("presentation").map(image => image.getAttribute("src"))
      for (const src of [
        "/characters/lumi/lumi-idle-motion.svg",
        ...PROPOSAL_IDS.map(id => `/characters/proposals/${id}/${id}-idle-motion.svg`),
        ...["bit", "bash", "brace"].map(id => `/characters/proposals/${id}/${id}-s1-idle-motion.svg`),
      ]) {
        expect(lineupSources).toContain(src)
      }
    })

    it("動きを止める設定がオンなら、ルミも案も picture を使わず静止画だけを出す", () => {
      const { container } = render(
        <CharacterMotionProvider isStopped>
          <CharacterProposalGallery />
        </CharacterMotionProvider>,
      )

      expect(container.querySelector("picture")).toBeNull()
      expect(listMotionImageSources()).toEqual([])
      expect(screen.getAllByRole("presentation").map(image => image.getAttribute("src"))).toContain("/characters/proposals/hex/hex-celebrate.svg")
    })
  })
})
