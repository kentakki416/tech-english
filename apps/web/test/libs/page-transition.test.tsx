import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import {
  isPageTransitionMarked,
  markPageTransition,
  PAGE_TRANSITION_NAV_NAMES,
  PAGE_TRANSITION_TYPES,
  TILE_ENTER_MORPH_PROPS,
  waitForPageTransitionEnd,
} from "@/libs/page-transition"

const GLOBALS_CSS_PATH = resolve(import.meta.dirname, "../../src/app/globals.css")

/**
 * 頁の切り替えの疑似要素（pseudoElement）の animation に見える値を作る。finished は渡した Promise
 */
const buildTransitionAnimation = (pseudoElement: string, finished: Promise<unknown>) => ({ effect: { pseudoElement }, finished }) as unknown as Animation

/**
 * html の getAnimations を、animations を返すものに差し替える
 */
const stubRootAnimations = (animations: Animation[]) => {
  Object.defineProperty(document.documentElement, "getAnimations", { configurable: true, value: () => animations })
}

/**
 * 終わらせるまで終わらない finished と、それを終わらせる関数を作る
 */
const createPendingFinished = () => {
  let resolveFinished: (() => void) | null = null
  const finished = new Promise<void>((resolve) => {
    resolveFinished = resolve
  })
  return { finish: () => resolveFinished?.(), finished }
}

/**
 * 待っている Promise の続きを、すべて進める（setTimeout は偽物にしていない）
 */
const flushPromises = async () => new Promise(resolve => setTimeout(resolve, 0))

const readMark = () => document.documentElement.dataset.pageTransition

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["performance", "requestAnimationFrame", "cancelAnimationFrame"] })
})

afterEach(() => {
  Reflect.deleteProperty(document, "startViewTransition")
  Reflect.deleteProperty(document.documentElement, "getAnimations")
  delete document.documentElement.dataset.pageTransition
  vi.useRealTimers()
})

describe("markPageTransition", () => {
  // jsdom に View Transitions が無いので、ある振りをする（呼ばれはしない）
  beforeEach(() => {
    Object.defineProperty(document, "startViewTransition", { configurable: true, value: vi.fn() })
  })

  describe("正常系", () => {
    it("種類を html の data-page-transition に付け、頁の切り替えの動きが終わったら外す", async () => {
      const transition = createPendingFinished()
      stubRootAnimations([buildTransitionAnimation("::view-transition-old(root)", transition.finished)])

      markPageTransition("board-return")
      expect(readMark()).toBe("board-return")
      vi.advanceTimersToNextFrame()
      await flushPromises()
      expect(readMark()).toBe("board-return")

      transition.finish()
      await flushPromises()
      expect(readMark()).toBeUndefined()
    })

    it("React が切り替えの animation を取り消したとき（finished が reject）も外す", async () => {
      const cancelled = Promise.reject(new Error("AbortError"))
      cancelled.catch(() => undefined)
      stubRootAnimations([buildTransitionAnimation("::view-transition-new(root)", cancelled)])

      markPageTransition("tile-enter")
      vi.advanceTimersToNextFrame()
      await flushPromises()

      expect(readMark()).toBeUndefined()
    })

    it("後から別の種類を付けたら、前の種類の切り替えが終わっても後の種類は外さない", async () => {
      const transition = createPendingFinished()
      stubRootAnimations([buildTransitionAnimation("::view-transition-old(root)", transition.finished)])
      markPageTransition("tile-enter")
      vi.advanceTimersToNextFrame()
      await flushPromises()

      markPageTransition("board-return")
      transition.finish()
      await flushPromises()

      expect(readMark()).toBe("board-return")
    })
  })

  describe("異常系", () => {
    it("切り替えが始まらないまま 10 秒経ったら外す（ほかの行き来に動きを付けない）", async () => {
      stubRootAnimations([buildTransitionAnimation("::before", Promise.resolve())])

      markPageTransition("tile-enter")
      await vi.advanceTimersByTimeAsync(9900)
      expect(readMark()).toBe("tile-enter")
      await vi.advanceTimersByTimeAsync(200)

      expect(readMark()).toBeUndefined()
    })

    it("View Transitions の無いブラウザでは種類を付けず、animation も調べない", () => {
      Reflect.deleteProperty(document, "startViewTransition")
      const getAnimations = vi.fn(() => [])
      Object.defineProperty(document.documentElement, "getAnimations", { configurable: true, value: getAnimations })

      markPageTransition("tile-enter")
      vi.advanceTimersToNextFrame()

      expect(readMark()).toBeUndefined()
      expect(getAnimations).not.toHaveBeenCalled()
    })
  })
})

describe("isPageTransitionMarked", () => {
  describe("正常系", () => {
    it("html に付いている種類と同じ種類のときだけ true を返す", () => {
      document.documentElement.dataset.pageTransition = PAGE_TRANSITION_TYPES.boardReturn

      expect([isPageTransitionMarked(PAGE_TRANSITION_TYPES.boardReturn), isPageTransitionMarked(PAGE_TRANSITION_TYPES.tileEnter)]).toEqual([true, false])
    })

    it("種類が付いていなければ false を返す", () => {
      expect(isPageTransitionMarked(PAGE_TRANSITION_TYPES.boardReturn)).toBe(false)
    })
  })
})

describe("waitForPageTransitionEnd", () => {
  describe("正常系", () => {
    it("頁の切り替えの animation が動いていれば、終わるまで待つ", async () => {
      const transition = createPendingFinished()
      stubRootAnimations([buildTransitionAnimation("::view-transition-group(root)", transition.finished)])
      const onEnd = vi.fn()

      const waiting = waitForPageTransitionEnd().then(onEnd)
      await flushPromises()
      expect(onEnd).not.toHaveBeenCalled()
      transition.finish()
      await waiting

      expect(onEnd).toHaveBeenCalledOnce()
    })
  })

  describe("異常系", () => {
    it("Web Animations の無い環境では待たずに戻る", async () => {
      await expect(waitForPageTransitionEnd()).resolves.toBeUndefined()
    })
  })
})

describe("globals.css の頁をまたぐ動き", () => {
  const globalsCss = readFileSync(GLOBALS_CSS_PATH, "utf8")

  describe("正常系", () => {
    it("種類ごとに、html の data-page-transition で動きを選ぶ規則がある", () => {
      for (const type of Object.values(PAGE_TRANSITION_TYPES)) expect(globalsCss).toContain(`:root[data-page-transition="${type}"]`)
    })

    it("ナビの写しの名前ごとに、動きを止めて古い写しを隠す規則がある", () => {
      for (const name of Object.values(PAGE_TRANSITION_NAV_NAMES)) {
        expect(globalsCss).toContain(`::view-transition-group(${name})`)
        expect(globalsCss).toContain(`::view-transition-new(${name})`)
        expect(globalsCss).toContain(`::view-transition-old(${name})`)
      }
    })

    it("カードと節の見出しの区画を結ぶ印に、写しの名前を付ける規則がある", () => {
      for (const attribute of Object.keys(TILE_ENTER_MORPH_PROPS)) expect(globalsCss).toContain(`[data-page-transition="tile-enter"] [${attribute}]`)
    })
  })
})
