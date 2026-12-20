import { render, screen } from "@testing-library/react"

import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("BottomActionBar", () => {
  describe("正常系", () => {
    it("mount の後に、張り付いているかの最初の判定（data-resting）と、動きを付ける印（data-ready）を付ける", () => {
      render(
        <BottomActionBar>
          <button type="button">もう 1 回</button>
        </BottomActionBar>,
      )

      const bar = screen.getByRole("button", { name: "もう 1 回" }).parentElement
      expect(bar?.hasAttribute("data-resting")).toBe(true)
      expect(bar?.hasAttribute("data-ready")).toBe(true)
    })

    it("page-bottom は下のタブの高さを読まずに画面の下端に止め、既定（card-above-tab）は下のタブの上に止める", () => {
      render(
        <>
          <BottomActionBar placement="page-bottom">
            <button type="button">もう 1 回</button>
          </BottomActionBar>
          <BottomActionBar>
            <button type="button">開始する</button>
          </BottomActionBar>
        </>,
      )

      /**
       * jsdom はスタイルを計算しないので、止まる位置を決めるクラスで確かめる（色のクラスは見ない）
       */
      const pageBottomBar = screen.getByRole("button", { name: "もう 1 回" }).parentElement
      const cardBar = screen.getByRole("button", { name: "開始する" }).parentElement
      expect(pageBottomBar?.className).toContain("max-sm:bottom-0")
      expect(pageBottomBar?.className).not.toContain("--nav-bar-h")
      expect(cardBar?.className).toContain("max-sm:bottom-[calc(var(--nav-bar-h)+1px+env(safe-area-inset-bottom))]")
    })

    it("stickyBelow=\"lg\" の page-bottom は、1024px 未満で張り付いて画面の下端に止まり、淡い地も 1024px 以上で消す", () => {
      render(
        <BottomActionBar placement="page-bottom" stickyBelow="lg">
          <button type="button">次の問題を解く</button>
        </BottomActionBar>,
      )

      /**
       * jsdom はスタイルを計算しないので、張り付く幅と止まる位置を決めるクラスで確かめる
       */
      const bar = screen.getByRole("button", { name: "次の問題を解く" }).parentElement
      expect(bar?.className).toContain("max-lg:sticky")
      expect(bar?.className).toContain("max-lg:bottom-0")
      expect(bar?.className).not.toContain("max-sm:sticky")
      expect(bar?.querySelector("span[aria-hidden]")?.className).toContain("lg:hidden")
    })

    it("isFullBleed の page-bottom は、張り付く幅でだけ、スクロールバーを除いた画面の幅（測った値）で左右の端まで広げる", () => {
      vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(360)

      render(
        <>
          <BottomActionBar isFullBleed placement="page-bottom">
            <button type="button">もう一度受ける</button>
          </BottomActionBar>
          <BottomActionBar isFullBleed placement="page-bottom" stickyBelow="lg">
            <button type="button">次の問題を解く</button>
          </BottomActionBar>
        </>,
      )

      /**
       * jsdom はスタイルを計算しないので、幅を決めるクラスと、そのクラスが読む変数で確かめる
       */
      const smBar = screen.getByRole("button", { name: "もう一度受ける" }).parentElement
      const lgBar = screen.getByRole("button", { name: "次の問題を解く" }).parentElement
      expect(smBar?.style.getPropertyValue("--bottom-action-bar-viewport-w")).toBe("360px")
      expect(smBar?.className).toContain("max-sm:mx-[calc(50%-var(--bottom-action-bar-viewport-w,100vw)/2)]")
      expect(smBar?.className).toContain("max-sm:px-[calc(var(--bottom-action-bar-viewport-w,100vw)/2-50%)]")
      expect(lgBar?.className).toContain("max-lg:mx-[calc(50%-var(--bottom-action-bar-viewport-w,100vw)/2)]")
      expect(lgBar?.className).not.toContain("max-sm:mx-")
    })
  })

  describe("異常系", () => {
    it("ResizeObserver の無い環境（jsdom）でも中身を描き、親の要素に --bottom-action-bar-h を書かない", () => {
      expect(typeof ResizeObserver).toBe("undefined")

      render(
        <form aria-label="目標">
          <BottomActionBar>
            <button type="submit">目標を保存</button>
          </BottomActionBar>
        </form>,
      )

      expect(screen.getByRole("button", { name: "目標を保存" })).toBeTruthy()
      expect(screen.getByRole("form", { name: "目標" }).style.getPropertyValue("--bottom-action-bar-h")).toBe("")
    })

    it("isFullBleed を付けない区画は、親の要素の外に広げない", () => {
      render(
        <>
          <BottomActionBar placement="page-bottom">
            <button type="button">もう 1 回</button>
          </BottomActionBar>
          <BottomActionBar>
            <button type="button">開始する</button>
          </BottomActionBar>
        </>,
      )

      expect(screen.getByRole("button", { name: "もう 1 回" }).parentElement?.className).not.toContain("mx-[calc(")
      expect(screen.getByRole("button", { name: "開始する" }).parentElement?.className).not.toContain("mx-[calc(")
    })
  })
})
