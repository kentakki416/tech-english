import { render } from "@testing-library/react"
import { useRef } from "react"

import { BOTTOM_NAV_BAR_ID, TOP_NAV_BAR_ID } from "@/libs/nav-bars"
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
 * ナビのバー（id は TOP_NAV_BAR_ID か BOTTOM_NAV_BAR_ID）の要素を body に足す。height はバーが画面を覆っている高さ（640px 以上で出ていなければ 0）
 */
const appendNavBar = (id: string, height: number): void => {
  const navBar = document.createElement("nav")
  navBar.id = id
  vi.spyOn(navBar, "getBoundingClientRect").mockReturnValue({ height } as DOMRect)
  document.body.append(navBar)
}

beforeEach(() => {
  stubIntersectionObserver()
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
})

afterEach(() => {
  document.getElementById(TOP_NAV_BAR_ID)?.remove()
  document.getElementById(BOTTOM_NAV_BAR_ID)?.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("useViewImpression", () => {
  describe("正常系", () => {
    it("640px 未満で下のタブがあるときは、画面から下のタブの高さを下端で除いた範囲を見張る", () => {
      appendNavBar(BOTTOM_NAV_BAR_ID, 57)

      render(<ViewImpressionTarget />)

      expect(findObserverRootMargins()).toEqual(["0px 0px -57px 0px"])
    })

    it("640px 未満で上のバーもあるときは、画面から上のバーの高さを上端で、下のタブの高さを下端で除いた範囲を見張る", () => {
      appendNavBar(TOP_NAV_BAR_ID, 57)
      appendNavBar(BOTTOM_NAV_BAR_ID, 91)

      render(<ViewImpressionTarget />)

      expect(findObserverRootMargins()).toEqual(["-57px 0px -91px 0px"])
    })

    it("バーが出ていない（640px 以上）ときは、画面の端まで見張る", () => {
      appendNavBar(TOP_NAV_BAR_ID, 0)
      appendNavBar(BOTTOM_NAV_BAR_ID, 0)

      render(<ViewImpressionTarget />)

      expect(findObserverRootMargins()).toEqual(["0px 0px 0px 0px"])
    })

    it("バーの無い画面では、画面の端まで見張る", () => {
      render(<ViewImpressionTarget />)

      expect(findObserverRootMargins()).toEqual(["0px 0px 0px 0px"])
    })
  })
})
