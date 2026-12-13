import { renderHook } from "@testing-library/react"

import { useScrollToHashQuestion } from "@/components/features/attempt/use-scroll-to-hash-question"

/**
 * 動きを減らす設定かどうか（matches）を返す matchMedia に差し替える
 */
const stubReducedMotion = (matches: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => undefined,
    matches,
    media: query,
    removeEventListener: () => undefined,
  }))
}

/**
 * id の要素を本文に置き、その要素の scrollIntoView を見張る関数を返す
 */
const placeElement = (id: string) => {
  const element = document.createElement("article")
  element.id = id
  element.scrollIntoView = vi.fn()
  document.body.append(element)
  return element.scrollIntoView
}

beforeEach(() => {
  stubReducedMotion(false)
})

afterEach(() => {
  document.body.replaceChildren()
  window.history.replaceState(null, "", "/")
  vi.unstubAllGlobals()
})

describe("useScrollToHashQuestion", () => {
  describe("正常系", () => {
    it("hash が設問を指していれば、その設問を上端へなめらかにスクロールする", () => {
      const scrollIntoView = placeElement("question-12")
      window.history.replaceState(null, "", "/attempts/1/result#question-12")

      renderHook(() => useScrollToHashQuestion())

      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" })
    })

    it("動きを減らす設定なら、一度に移す（behavior: auto）", () => {
      stubReducedMotion(true)
      const scrollIntoView = placeElement("question-12")
      window.history.replaceState(null, "", "/attempts/1/result#question-12")

      renderHook(() => useScrollToHashQuestion())

      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" })
    })
  })

  describe("異常系", () => {
    it("hash が設問を指していなければスクロールしない", () => {
      const scrollIntoView = placeElement("block-0")
      window.history.replaceState(null, "", "/attempts/1/result#block-0")

      renderHook(() => useScrollToHashQuestion())

      expect(scrollIntoView).not.toHaveBeenCalled()
    })

    it("hash の設問が頁に無くても投げない", () => {
      window.history.replaceState(null, "", "/attempts/1/result#question-99")

      expect(() => renderHook(() => useScrollToHashQuestion())).not.toThrow()
    })
  })
})
