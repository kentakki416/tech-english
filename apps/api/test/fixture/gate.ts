/**
 * 同時のトランザクションのテストで、後のトランザクションがロックで待つ間に、先のトランザクションをコミットさせるまでの時間
 */
export const WAIT_BEFORE_COMMIT_MS = 200

/**
 * テストの中で処理を待ち合わせる門を作る。opened は open を呼ぶまで解決しない
 */
export const createGate = () => {
  let resolveOpened: () => void = () => undefined
  const opened = new Promise<void>((resolve) => {
    resolveOpened = resolve
  })
  return { open: () => resolveOpened(), opened }
}
