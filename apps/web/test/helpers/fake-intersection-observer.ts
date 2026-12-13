import { act } from "@testing-library/react"

/**
 * jsdom は IntersectionObserver を持たないので、見張っている要素が画面に入った割合をテストから知らせる偽物
 */
class FakeIntersectionObserver {
  public static instances: FakeIntersectionObserver[] = []

  public readonly observedElements: Element[] = []

  public readonly rootMargin: string | undefined

  private readonly _callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this._callback = callback
    this.rootMargin = options?.rootMargin
    FakeIntersectionObserver.instances.push(this)
  }

  /**
   * 見張りをやめ、notifyVisibleRatios が知らせる先から外す
   */
  public disconnect(): void {
    FakeIntersectionObserver.instances = FakeIntersectionObserver.instances.filter(instance => instance !== this)
  }

  /**
   * 渡した割合ごとの知らせを、callback に 1 回の呼び出しで渡す
   */
  public notify(visibleRatios: readonly number[]): void {
    this._callback(visibleRatios.map(visibleRatio => ({ intersectionRatio: visibleRatio }) as IntersectionObserverEntry), this as unknown as IntersectionObserver)
  }

  /**
   * 見張る要素を observedElements に足す。画面に入った割合は notify で知らせる
   */
  public observe(target: Element): void {
    this.observedElements.push(target)
  }
}

/**
 * IntersectionObserver を偽物に差し替え、前のテストで作った見張りを捨てる。元に戻すのは vi.unstubAllGlobals
 */
export const stubIntersectionObserver = (): void => {
  FakeIntersectionObserver.instances = []
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
}

/**
 * 今ある見張りが見張っている要素を返す
 */
export const findObservedElements = (): Element[] => FakeIntersectionObserver.instances.flatMap(observer => observer.observedElements)

/**
 * 今ある見張りに渡した rootMargin（画面の端から見張る範囲を広げ・狭める幅）を返す
 */
export const findObserverRootMargins = (): (string | undefined)[] => FakeIntersectionObserver.instances.map(observer => observer.rootMargin)

/**
 * 見張っている要素が画面に入った割合を、今ある見張りすべてに知らせる。2 つ以上渡すと、溜まった知らせとして時刻の順に 1 回の呼び出しでまとめて渡す
 */
export const notifyVisibleRatios = (...visibleRatios: number[]): void => act(() => {
  for (const observer of FakeIntersectionObserver.instances) observer.notify(visibleRatios)
})
