/**
 * jsdom は大きさを計算しないので、要素の幅（clientWidth）と中身の幅（scrollWidth）を決めた値にし、ResizeObserver を偽物に差し替える。
 * 偽物は本物と同じく observe した直後に 1 回知らせ、返す notifyResize で、見張っている要素の大きさが変わったことを知らせる。
 * 元に戻すのは vi.restoreAllMocks と vi.unstubAllGlobals
 */
export const stubScrollAreaWidths = ({ clientWidth, scrollWidth }: { clientWidth: number, scrollWidth: number }): { notifyResize: () => void } => {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(clientWidth)
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth)
  const resizeCallbacks: Array<() => void> = []
  // jsdom は ResizeObserver を持たない
  vi.stubGlobal("ResizeObserver", class {
    private readonly _callback: () => void

    public constructor(callback: () => void) {
      this._callback = callback
    }

    public disconnect = vi.fn()

    /**
     * 見張りを始めた知らせとして callback を 1 回呼び、notifyResize で呼ぶ callback に足す
     */
    public observe() {
      resizeCallbacks.push(this._callback)
      this._callback()
    }
  })
  return { notifyResize: () => resizeCallbacks.forEach(callback => callback()) }
}
