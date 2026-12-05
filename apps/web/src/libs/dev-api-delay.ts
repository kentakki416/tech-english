export const resolveDevApiDelayMs = (nodeEnv: string, delayMs: number): number => (nodeEnv === "development" ? delayMs : 0)

export const waitForDevApiDelay = async (delayMs: number): Promise<void> => {
  if (delayMs <= 0) return
  await new Promise(resolve => setTimeout(resolve, delayMs))
}
