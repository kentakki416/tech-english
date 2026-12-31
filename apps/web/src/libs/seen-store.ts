export type SeenStore = {
  readSeen: () => string | null
  recordSeen: (value: string) => void
  subscribe: (onChange: () => void) => () => void
}

/**
 * 「もう見せた」値を localStorage の 1 つの鍵（storageKey）に覚える store を作る。値を読む・書く関数と、書いたことを知らせる購読の関数を返す。
 * localStorage が使えない環境では、読みは null（まだ見せていない）、書きは何もしない
 */
export const createSeenStore = (storageKey: string): SeenStore => {
  const listeners = new Set<() => void>()
  return {
    readSeen: () => {
      try {
        return window.localStorage.getItem(storageKey)
      } catch {
        return null
      }
    },
    recordSeen: (value) => {
      try {
        window.localStorage.setItem(storageKey, value)
      } catch {
        return
      }
      for (const listener of listeners) listener()
    },
    subscribe: (onChange) => {
      listeners.add(onChange)
      return () => {
        listeners.delete(onChange)
      }
    },
  }
}
