import { render } from "@testing-library/react"

import { PathConnectorGroove, PathConnectors } from "@/components/features/path/PathConnectors"
import type { LearningPathTile } from "@/features/path/path-labels"

/**
 * 受動態の章の読む節のマスを、key と状態から作る
 */
const buildTile = (key: string, state: LearningPathTile["state"]): LearningPathTile => ({
  completed_at: state === "completed" ? "2026-12-04T03:00:00.000Z" : null,
  key: `passive-voice.${key}`,
  kind: "grammar_section",
  minutes: 9,
  state,
  target: { section_key: `passive-voice.${key}`, section_type: "read", type: "grammar_section" },
  title: key,
})

const D = "M0 34 Q26 62 0 89"

describe("PathConnectorGroove", () => {
  describe("正常系", () => {
    it("溝の 3 本の線（下の縁の光・溝・上の壁の陰）を点線より下に描き、縁の光は下へ・壁の陰は上へずらす", () => {
      const { container } = render(<svg><PathConnectorGroove d={D} isLit={false} /></svg>)

      const paths = Array.from(container.querySelectorAll("path"))
      expect(paths.map(path => path.getAttribute("d"))).toEqual([D, D, D, D])
      expect(paths.map(path => path.getAttribute("transform"))).toEqual(["translate(0 1.5)", null, "translate(0 -2)", null])
    })

    it("isLit なら、済んだ区間の光（溝に満ちた光と光る点線）を 1 つのまとまりにして点線の上に重ね、litMask のマスクで見せる範囲を決める", () => {
      const { container } = render(<svg><PathConnectorGroove isLit d={D} litMask="url(#path-reveal-a)" /></svg>)

      const litGroup = container.querySelector("svg > g")
      expect(Array.from(container.querySelectorAll("svg > path"))).toHaveLength(4)
      expect(litGroup?.getAttribute("mask")).toBe("url(#path-reveal-a)")
      expect(litGroup?.querySelectorAll("path")).toHaveLength(2)
      expect(container.querySelector("svg > :last-child")).toBe(litGroup)
    })

    it("litMask を渡さなければ、済んだ区間の光を全部見せる", () => {
      const { container } = render(<svg><PathConnectorGroove isLit d={D} /></svg>)

      expect(container.querySelectorAll("path")).toHaveLength(6)
      expect(container.querySelector("[mask]")).toBeNull()
    })
  })
})

describe("PathConnectors", () => {
  describe("正常系", () => {
    it("隣り合うマスのつなぎごとに溝と点線を描き、済んだ区間の光は前のマスが完了なら見せ、まだなら隠す", () => {
      const { container } = render(
        <PathConnectors
          boardWidth={360}
          completedTileKeys={new Set(["passive-voice.basics"])}
          tiles={[buildTile("basics", "completed"), buildTile("tenses", "current"), buildTile("phrases", "upcoming")]}
          unitIndex={0}
        />,
      )

      const connectors = Array.from(container.querySelectorAll("svg > g"))
      expect(connectors).toHaveLength(2)
      for (const connector of connectors) {
        const maskId = connector.querySelector("mask")?.id
        const litGroup = connector.querySelector(":scope > g")
        expect(connector.querySelectorAll(":scope > path")).toHaveLength(4)
        expect(litGroup?.getAttribute("mask")).toBe(`url(#${maskId})`)
        expect(litGroup?.querySelectorAll("path")).toHaveLength(2)
      }
      expect(Array.from(container.querySelectorAll("[data-connector-reveal]"), reveal => reveal.getAttribute("stroke-dashoffset"))).toEqual(["0", "1"])
    })
  })
})
