/**
 * jsdom は大きさを計算しないので、要素の幅（clientWidth）と中身の幅（scrollWidth）を決めた値にし、ResizeObserver を偽物に差し替える。
 * 偽物は本物と同じく observe した直後に 1 回知らせ、返す notifyResize で、その要素を見張っている callback に大きさが変わったことを知らせる。
 * 元に戻すのは vi.restoreAllMocks と vi.unstubAllGlobals。jsdom の Range が持たない getClientRects は、字の箱を返さない関数にして足したままにする
 * （字の位置を決めるテストは、足した後に vi.spyOn で差し替える）
 */
export const stubScrollAreaWidths = ({ clientWidth, scrollWidth }: { clientWidth: number, scrollWidth: number }): { notifyResize: (target: Element) => void } => {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(clientWidth)
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth)
  if (!("getClientRects" in Range.prototype)) Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: () => [], writable: true })
  const observedTargetsByCallback = new Map<() => void, Set<Element>>()
  // jsdom は ResizeObserver を持たない
  vi.stubGlobal("ResizeObserver", class {
    private readonly _callback: () => void

    public constructor(callback: () => void) {
      this._callback = callback
      observedTargetsByCallback.set(callback, new Set())
    }

    /**
     * 見張っている要素をすべて外す
     */
    public disconnect() {
      observedTargetsByCallback.get(this._callback)?.clear()
    }

    /**
     * target を見張る要素に足し、見張りを始めた知らせとして callback を 1 回呼ぶ
     */
    public observe(target: Element) {
      observedTargetsByCallback.get(this._callback)?.add(target)
      this._callback()
    }
  })
  return {
    notifyResize: (target: Element) => observedTargetsByCallback.forEach((observedTargets, callback) => {
      if (observedTargets.has(target)) callback()
    }),
  }
}
