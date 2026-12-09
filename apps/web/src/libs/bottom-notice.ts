/**
 * 画面の下に重ねる知らせは 1 つしか出さないので、要素を 1 つだけ持つ
 */
let notice: HTMLElement | null = null

const openListeners = new Set<() => void>()

export const bottomNoticeStore = {
  read: (): HTMLElement | null => notice,
  register: (element: HTMLElement | null) => {
    notice = element
    if (element === null) return
    for (const listener of openListeners) listener()
  },
  subscribeOpen: (onOpen: () => void): (() => void) => {
    openListeners.add(onOpen)
    return () => {
      openListeners.delete(onOpen)
    }
  },
}
