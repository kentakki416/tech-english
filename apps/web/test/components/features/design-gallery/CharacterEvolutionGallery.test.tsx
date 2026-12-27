import { render, screen } from "@testing-library/react"

import { CharacterEvolutionGallery } from "@/components/features/design-gallery/CharacterEvolutionGallery"
import { CharacterMotionProvider } from "@/components/ui/character-motion"

const PROPOSAL_IDS = ["bash", "brace", "bit"]

/**
 * 描いた絵（飾りの img）の src を描いた順に返す
 */
const listImageSources = (): string[] => screen.getAllByRole("presentation").map(image => image.getAttribute("src") ?? "")

describe("CharacterEvolutionGallery", () => {
  describe("正常系", () => {
    it("どの案も段階 1 の 3 ポーズの動く版を出し、成長の段階 2・3 は推奨の案（バッシュ）だけに出す", () => {
      render(
        <CharacterMotionProvider isStopped={false}>
          <CharacterEvolutionGallery size={120} />
        </CharacterMotionProvider>,
      )

      const sources = listImageSources()
      for (const id of PROPOSAL_IDS) {
        for (const pose of ["idle", "celebrate", "think"]) {
          expect(sources).toContain(`/characters/proposals/${id}/${id}-s1-${pose}-motion.svg`)
        }
      }
      expect(sources).toContain("/characters/proposals/bash/bash-s2-idle-motion.svg")
      expect(sources).toContain("/characters/proposals/bash/bash-s3-idle-motion.svg")
      expect(sources.filter(src => /-s[23]-/.test(src) && !src.startsWith("/characters/proposals/bash/"))).toEqual([])
      expect(screen.getByRole("list", { name: "バッシュ（Bash）の成長の段階" })).toBeTruthy()
    })

    it("動きを止める設定がオンなら、picture を使わず静止画だけを出す", () => {
      const { container } = render(
        <CharacterMotionProvider isStopped>
          <CharacterEvolutionGallery size={120} />
        </CharacterMotionProvider>,
      )

      expect(container.querySelector("picture")).toBeNull()
      expect(listImageSources().filter(src => src.endsWith("-motion.svg"))).toEqual([])
      expect(listImageSources()).toContain("/characters/proposals/bash/bash-s3-idle.svg")
    })
  })
})
