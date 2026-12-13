import { render } from "@testing-library/react"
import { useRef } from "react"

import { BOTTOM_NAV_ID } from "@/libs/bottom-nav"
import { useViewImpression } from "@/libs/use-view-impression"

import { findObserverRootMargins, stubIntersectionObserver } from "../helpers/fake-intersection-observer"

/**
 * 要素を 1 つ描き、useViewImpression で見張る
 */
function ViewImpressionTarget() {
  const targetRef = useRef<HTMLDivElement>(null)
  useViewImpression(targetRef, vi.fn())
  return <div ref={targetRef} />
}

/**
 * 下のタブの要素を body に足す。height は下のタブが画面の下を覆っている高さ（640px 以上で出ていなければ 0）
 */
const appendBottomNav = (height: number): void => {
  const bottomNav = document.createElement("nav")
  bottomNav.id = BOTTOM_NAV_ID
  vi.spyOn(bottomNav, "getBoundingClientRect").mockReturnValue({ height } as DOMRect)
  document.body.append(bottomNav)
}

beforeEach(() => {
  stubIntersectionObserver()
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
})

afterEach(() => {
  document.getElementById(BOTTOM_NAV_ID)?.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("useViewImpression", () => {
  describe("正常系", () => {
    it("640px 未満で下のタブがあるときは、画面から下のタブの高さを下端で除いた範囲を見張る", () => {
      appendBottomNav(57)

      render(<ViewImpressionTarget />)

      expect(findObserverRootMargins()).toEqual(["0px 0px -57px 0px"])
    })

    it("下のタブが出ていない（640px 以上）ときは、画面の下端まで見張る", () => {
      appendBottomNav(0)

      render(<ViewImpressionTarget />)

      expect(findObserverRootMargins()).toEqual(["0px 0px 0px 0px"])
    })

    it("下のタブの無い画面では、画面の下端まで見張る", () => {
      render(<ViewImpressionTarget />)

      expect(findObserverRootMargins()).toEqual(["0px 0px 0px 0px"])
    })
  })
})
