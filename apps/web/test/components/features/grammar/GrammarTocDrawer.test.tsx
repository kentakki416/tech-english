import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { GrammarTocDrawer } from "@/components/features/grammar/GrammarTocDrawer"

type MediaChangeListener = (event: Pick<MediaQueryListEvent, "matches">) => void

/**
 * jsdom の dialog には showModal と close が無いので、open の属性を付け外しするだけのものを置く
 */
const stubDialogMethods = () => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.setAttribute("open", "")
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute("open")
    },
  })
}

/**
 * window.matchMedia を、change の listener を覚えるだけの偽物に差し替える。登録された listener を matches で呼び、幅の変化を起こす関数を返す
 */
const stubMatchMedia = (): { fireChange: (matches: boolean) => void } => {
  const listeners = new Set<MediaChangeListener>()
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: (_type: string, listener: MediaChangeListener) => listeners.add(listener),
    matches: false,
    media: query,
    removeEventListener: (_type: string, listener: MediaChangeListener) => listeners.delete(listener),
  }))
  return { fireChange: matches => listeners.forEach(listener => listener({ matches })) }
}

describe("GrammarTocDrawer", () => {
  beforeEach(() => {
    stubDialogMethods()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal")
    Reflect.deleteProperty(HTMLDialogElement.prototype, "close")
  })

  describe("正常系", () => {
    it("開いたまま目次が左に出る幅に広げると、引き出しを閉じる", async () => {
      const { fireChange } = stubMatchMedia()
      const user = userEvent.setup()
      render(<GrammarTocDrawer label="1 / 4 受動態"><p>1-1 受動態の基本</p></GrammarTocDrawer>)

      await user.click(screen.getByRole("button", { name: /目次/ }))
      const dialog = screen.getByRole("dialog", { name: "目次" })
      expect(dialog.hasAttribute("open")).toBe(true)

      act(() => fireChange(true))
      expect(dialog.hasAttribute("open")).toBe(false)
    })
  })

  describe("異常系", () => {
    it("狭くなる向きの変化では閉じない", async () => {
      const { fireChange } = stubMatchMedia()
      const user = userEvent.setup()
      render(<GrammarTocDrawer label="1 / 4 受動態"><p>1-1 受動態の基本</p></GrammarTocDrawer>)

      await user.click(screen.getByRole("button", { name: /目次/ }))
      act(() => fireChange(false))
      expect(screen.getByRole("dialog", { name: "目次" }).hasAttribute("open")).toBe(true)
    })
  })
})
