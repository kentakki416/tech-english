import { renderHook } from "@testing-library/react"

import { useIsFirstViewAfterSubmit } from "@/components/features/attempt/use-first-view-after-submit"

beforeEach(() => {
  window.history.replaceState(null, "", "/attempts/1/result?from=submit")
})

describe("useIsFirstViewAfterSubmit", () => {
  describe("正常系", () => {
    it("提出の直後に初めて開いた結果は true で、URL の印を消す", () => {
      const { result } = renderHook(() => useIsFirstViewAfterSubmit(101, true))

      expect(result.current).toBe(true)
      expect(window.location.search).toBe("")
    })
  })

  describe("異常系", () => {
    it("同じ挑戦を印付きのまま開き直す（戻るでキャッシュから出し直す）と false", () => {
      renderHook(() => useIsFirstViewAfterSubmit(102, true))

      const { result } = renderHook(() => useIsFirstViewAfterSubmit(102, true))

      expect(result.current).toBe(false)
    })

    it("印が無ければ（学習履歴から開いた・再読み込み）false で、URL を変えない", () => {
      const { result } = renderHook(() => useIsFirstViewAfterSubmit(103, false))

      expect(result.current).toBe(false)
      expect(window.location.search).toBe("?from=submit")
    })

    it("描いた後に印が消えても（取り直し）、最初の値を使い続ける", () => {
      const { rerender, result } = renderHook(({ isJustSubmitted }) => useIsFirstViewAfterSubmit(104, isJustSubmitted), {
        initialProps: { isJustSubmitted: true },
      })

      rerender({ isJustSubmitted: false })

      expect(result.current).toBe(true)
    })
  })
})
