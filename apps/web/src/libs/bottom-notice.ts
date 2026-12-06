/**
 * 画面の下に張り付けて重ねる知らせの要素と、知らせが開いたことの購読。知らせは 1 つしか出さない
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
