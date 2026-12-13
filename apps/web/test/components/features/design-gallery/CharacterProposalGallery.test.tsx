import { render, screen } from "@testing-library/react"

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
