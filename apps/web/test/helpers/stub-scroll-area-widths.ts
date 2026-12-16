/**
 * jsdom は ResizeObserver を持たないので、本物と同じく observe した直後に 1 回知らせる偽物
 */
class ImmediateResizeObserver {
  private readonly _callback: () => void

  public constructor(callback: () => void) {
    this._callback = callback
  }

  public disconnect = vi.fn()

  /**
   * 見張りを始めた知らせとして、callback を 1 回呼ぶ
   */
  public observe() {
    this._callback()
  }
}

/**
 * jsdom は大きさを計算しないので、要素の幅（clientWidth）と中身の幅（scrollWidth）を決めた値にし、ResizeObserver を偽物に差し替える。
 * 元に戻すのは vi.restoreAllMocks と vi.unstubAllGlobals
 */
export const stubScrollAreaWidths = ({ clientWidth, scrollWidth }: { clientWidth: number, scrollWidth: number }): void => {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(clientWidth)
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth)
  vi.stubGlobal("ResizeObserver", ImmediateResizeObserver)
}
