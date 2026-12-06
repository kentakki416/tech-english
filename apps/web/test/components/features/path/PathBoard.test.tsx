import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ComponentProps } from "react"

import { PathBoard } from "@/components/features/path/PathBoard"
import type { LearningPathTile, LearningPathUnit } from "@/features/path/path-labels"

const buildTile = (key: string, state: LearningPathTile["state"], title: string): LearningPathTile => ({
  completed_at: state === "completed" ? "2026-12-04T03:00:00.000Z" : null,
  key: `passive-voice.${key}`,
  kind: key === "test" ? "grammar_test" : "grammar_section",
  minutes: 9,
  state,
  target: key === "test"
    ? { chapter_key: "passive-voice", type: "grammar_test" }
    : { section_key: `passive-voice.${key}`, section_type: key === "practice" ? "practice" : "read", type: "grammar_section" },
  title,
})

const buildUnit = (states: LearningPathTile["state"][]): LearningPathUnit => {
  const tiles = [
    buildTile("basics", states[0], "受動態の基本"),
    buildTile("tenses-and-modals", states[1], "時制と助動詞"),
    buildTile("by-and-phrases", states[2], "by と決まった言い回し"),
    buildTile("practice", states[3], "練習"),
    buildTile("test", states[4], "章末テスト：受動態"),
  ]
  return {
    chapter_key: "passive-voice",
    completed_tile_count: tiles.filter(tile => tile.state === "completed").length,
    description: "`is called` のように、される側を主語にする文",
    is_completed: tiles.every(tile => tile.state === "completed"),
    key: "passive-voice",
    order: 1,
    tiles,
    title: "受動態",
  }
}

const ACTION = { caption: "by と決まった言い回し（約 9 分）", heading: "今日の 1 マスを進めましょう", href: "/grammar/passive-voice/by-and-phrases", label: "続きから" }

const renderBoard = (overrides: Partial<ComponentProps<typeof PathBoard>> = {}) => render(
  <PathBoard
    currentTileKey="passive-voice.by-and-phrases"
    isCompleted={false}
    lumiPose="idle"
    pendingCelebrationTileKeys={[]}
    primaryAction={ACTION}
    units={[buildUnit(["completed", "completed", "current", "upcoming", "upcoming"])]}
    acknowledgeAction={vi.fn()}
    {...overrides}
  />,
)

describe("PathBoard", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class {
      public disconnect = vi.fn()
      public observe = vi.fn()
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("完了と現在地のマスはリンクで、読み上げのラベルに番号・種類・名前・状態・時間を入れる", () => {
      renderBoard()

      expect(screen.getByRole("link", { name: "ユニット 1 マス 1 読む節 受動態の基本 完了 約 9 分" }).getAttribute("href")).toBe("/grammar/passive-voice/basics")
      expect(screen.getByRole("link", { name: "ユニット 1 マス 3 読む節 by と決まった言い回し 現在地 約 9 分" }).getAttribute("href")).toBe("/grammar/passive-voice/by-and-phrases")
      expect(screen.getByRole("button", { name: "ユニット 1 マス 4 解く節 練習 未到達 約 9 分" })).toBeTruthy()
    })

    it("次の 1 マスのカードは見出しを名前にした区画で、主要ボタンを 1 つだけ持ち、マスのリンクより後に読む", () => {
      renderBoard()

      const card = screen.getByRole("region", { name: "今日の 1 マスを進めましょう" })
      expect(within(card).getByText("3 / 5 マス目")).toBeTruthy()
      expect(within(card).getAllByRole("link")).toHaveLength(1)
      expect(within(card).getByRole("link", { name: "続きから" }).getAttribute("href")).toBe("/grammar/passive-voice/by-and-phrases")
      const links = screen.getAllByRole("link")
      expect(links.indexOf(screen.getByRole("link", { name: "続きから" }))).toBeGreaterThan(links.indexOf(screen.getByRole("link", { name: /現在地/ })))
    })

    it("ユニットの見出しに、進み具合と章のトップへの文法ガイドを出す", () => {
      renderBoard()

      expect(screen.getByRole("heading", { level: 3, name: "受動態" })).toBeTruthy()
      expect(screen.getByRole("progressbar", { name: "ユニット 1 の進み具合" }).getAttribute("aria-valuenow")).toBe("40")
      expect(screen.getByRole("link", { name: "受動態の文法ガイド" }).getAttribute("href")).toBe("/grammar/passive-voice")
    })

    it("未到達のマスを押すと、開く条件を読み上げ、2.5 秒で消す（画面は移らない）", () => {
      vi.useFakeTimers()
      renderBoard()

      fireEvent.click(screen.getByRole("button", { name: /マス 4/ }))
      expect(screen.getByRole("status").textContent).toBe("「練習」は前のマスを終えると開きます")

      act(() => {
        vi.advanceTimersByTime(2500)
      })
      expect(screen.getByRole("status").textContent).toBe("")
    })

    it("キーボードで現在地のマスに移れる（未到達のマスも Tab で選べ、押すと理由を出す）", async () => {
      const user = userEvent.setup()
      renderBoard()

      await user.tab()
      await user.tab()
      await user.tab()
      await user.tab()
      expect(document.activeElement).toBe(screen.getByRole("link", { name: /マス 3 .* 現在地/ }))
      await user.tab()
      await user.keyboard("{Enter}")
      expect(screen.getByRole("status").textContent).toBe("「練習」は前のマスを終えると開きます")
    })

    it("全部の章を終えたときは、最後のマスにカードを付けて完了した章を出し、ボードの下に次の章を準備していることを出す", () => {
      renderBoard({
        currentTileKey: null,
        isCompleted: true,
        primaryAction: { caption: "", heading: "見える章をすべて終えました", href: "/passages", label: "読みたい記事を選ぶ" },
        units: [buildUnit(["completed", "completed", "completed", "completed", "completed"])],
      })

      const card = screen.getByRole("region", { name: "見える章をすべて終えました" })
      expect(within(card).getByText("1 章まで完了")).toBeTruthy()
      expect(within(card).getByRole("link", { name: "読みたい記事を選ぶ" }).getAttribute("href")).toBe("/passages")
      expect(screen.getByText("次の章を準備しています")).toBeTruthy()
    })

    it("演出待ちのマスは「まだ」に巻き戻して描き始め、次の 1 マスのカードは api の現在地に出す", () => {
      vi.useFakeTimers()
      vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: vi.fn(), matches: false, media: query, removeEventListener: vi.fn() }))
      const { unmount } = renderBoard({ pendingCelebrationTileKeys: ["passive-voice.tenses-and-modals"] })

      expect(screen.getByRole("link", { name: "ユニット 1 マス 2 読む節 時制と助動詞 現在地 約 9 分" })).toBeTruthy()
      expect(screen.getByRole("button", { name: "ユニット 1 マス 3 読む節 by と決まった言い回し 未到達 約 9 分" })).toBeTruthy()
      expect(screen.getByRole("progressbar", { name: "ユニット 1 の進み具合" }).getAttribute("aria-valuenow")).toBe("20")
      const card = screen.getByRole("region", { name: "今日の 1 マスを進めましょう" })
      expect(within(card).getByText("3 / 5 マス目")).toBeTruthy()
      unmount()
    })

    it("カードの下の段を渡すと、カードの中に出す", () => {
      renderBoard({ cardFooter: <section aria-label="挑戦中の読解">知らせ</section> })

      expect(within(screen.getByRole("region", { name: "今日の 1 マスを進めましょう" })).getByRole("region", { name: "挑戦中の読解" })).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("全部の章を終えていなければ、次の章を準備していることを出さない", () => {
      renderBoard()

      expect(screen.queryByText("次の章を準備しています")).toBeNull()
    })
  })
})
