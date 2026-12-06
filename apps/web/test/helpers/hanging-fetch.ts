/**
 * signal が中断されるまで応答しない api（止まった・応答しない api の代わり）
 */
export const stubHangingFetch = () => {
  const fetchMock = vi.fn(async (_input: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason))
  }))
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

export const PENDING = Symbol("pending")

/**
 * 決着していなければ PENDING を返す（待ち続けるかどうかを、テストを止めずに確かめる）
 */
export const peek = async <T>(promise: Promise<T>): Promise<T | typeof PENDING> => Promise.race([promise, Promise.resolve(PENDING)])
