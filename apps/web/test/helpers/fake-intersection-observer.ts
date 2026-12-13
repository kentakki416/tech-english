import { act } from "@testing-library/react"

/**
 * jsdom は IntersectionObserver を持たないので、見張っている要素が画面に入った割合をテストから知らせる偽物
 */
class FakeIntersectionObserver {
  public static instances: FakeIntersectionObserver[] = []

  private readonly _callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback) {
    this._callback = callback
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
   * 要素の見張りを始める。偽物なので何もしない
   */
  public observe(): void {
    /**
     * 見張る要素は 1 つなので、どの要素かは覚えずに notify で知らせる
     */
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
 * 見張っている要素が画面に入った割合を、今ある見張りすべてに知らせる。2 つ以上渡すと、溜まった知らせとして時刻の順に 1 回の呼び出しでまとめて渡す
 */
export const notifyVisibleRatios = (...visibleRatios: number[]): void => act(() => {
  for (const observer of FakeIntersectionObserver.instances) observer.notify(visibleRatios)
})
