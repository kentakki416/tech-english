import { render, screen } from "@testing-library/react"
import type { ComponentProps } from "react"

import { PathTile } from "@/components/features/path/PathTile"

/**
 * 完了した章末テストの報酬のマス（籠は左）を描く。overrides で props を差し替える
 */
const renderRewardTile = (overrides: Partial<ComponentProps<typeof PathTile>> = {}) => render(
  <PathTile
    ariaLabel="ユニット 1 マス 5 章末テスト 受動態 完了 約 9 分"
    hasLumi={false}
    href="/grammar/passive-voice/test"
    icon="reward"
    isLighting={false}
    isReward
    offset={-70}
    state="completed"
    tileKey="passive-voice.test"
    top={600}
    onUnavailablePress={vi.fn()}
    {...overrides}
  />,
)

/**
 * 報酬のマスのリンクの中から、完了の ✓ の要素を探す。無ければ undefined
 */
const findDoneBadge = (): HTMLElement | undefined =>
  /**
   * ✓ は飾り（aria-hidden）で、完了はリンクの読み上げのラベルで伝えているので、役割と名前でなく文字で探す
   */
  Array.from(screen.getByRole("link").querySelectorAll<HTMLElement>("span")).find(span => span.textContent === "✓")

describe("PathTile", () => {
  describe("正常系", () => {
    it("完了した報酬のマスの ✓ は、籠が左なら上面の左下の角に置く（ルミと籠に隠れない）", () => {
      renderRewardTile({ offset: -70 })

      const badge = findDoneBadge()
      expect(badge?.className).toContain("bottom-2.5")
      expect(badge?.className).toContain("left-2.5")
      expect(badge?.className).not.toContain("-top-1.5")
    })

    it("籠が右なら、✓ は上面の右下の角に置く", () => {
      renderRewardTile({ offset: 70 })

      const badge = findDoneBadge()
      expect(badge?.className).toContain("bottom-2.5")
      expect(badge?.className).toContain("right-2.5")
    })
  })

  describe("角の印", () => {
    it("取り残しのマスには、未到達と形でも見分けられるよう角の印を出す", () => {
      const { container } = render(
        <PathTile ariaLabel="ユニット 1 マス 4 解く節 練習 未完了 約 8 分" hasLumi={false} href="/grammar/passive-voice/practice" icon="practice" isLighting={false} isReward={false} offset={10} state="stranded" tileKey="passive-voice.practice" top={400} onUnavailablePress={vi.fn()} />,
      )

      expect(container.querySelector("[data-tile-badge=\"stranded\"]")).not.toBeNull()
    })

    it("未到達のマスには角の印を出さない", () => {
      const { container } = render(
        <PathTile ariaLabel="ユニット 1 マス 4 解く節 練習 未到達 約 8 分" hasLumi={false} href={null} icon="practice" isLighting={false} isReward={false} offset={10} state="upcoming" tileKey="passive-voice.practice" top={400} onUnavailablePress={vi.fn()} />,
      )

      expect(container.querySelector("[data-tile-badge]")).toBeNull()
    })
  })

  describe("異常系", () => {
    it("まだ終えていない報酬のマスには ✓ を出さない", () => {
      renderRewardTile({ state: "current" })

      expect(findDoneBadge()).toBeUndefined()
    })
  })
})
