/**
 * api を呼ぶ前に待つミリ秒を決める。development のときだけ delayMs を返し、ほかの環境では 0 を返す
 */
export const resolveDevApiDelayMs = (nodeEnv: string, delayMs: number): number => (nodeEnv === "development" ? delayMs : 0)

/**
 * delayMs ミリ秒待ってから解決する。0 以下ならすぐに解決する
 */
export const waitForDevApiDelay = async (delayMs: number): Promise<void> => {
  if (delayMs <= 0) return
  await new Promise(resolve => setTimeout(resolve, delayMs))
}
