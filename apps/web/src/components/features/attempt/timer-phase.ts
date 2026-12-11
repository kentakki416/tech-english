/**
 * 残り時間の状態。残りが制限時間の 20% 以下で warning、0 未満で overtime（0 になっても止めずに超過を数える）
 */
export type TimerPhase = "normal" | "overtime" | "warning"

const WARNING_RATIO = 0.2

/**
 * 残り秒数を制限時間の秒数と比べ、タイマーの段階（境目は TimerPhase のとおり）を返す
 */
export const determineTimerPhase = (remainingSeconds: number, timeLimitSeconds: number): TimerPhase =>
  remainingSeconds < 0 ? "overtime" : remainingSeconds <= timeLimitSeconds * WARNING_RATIO ? "warning" : "normal"
